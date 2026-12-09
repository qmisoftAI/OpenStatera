// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { GovernanceHub } from "../src/hub.js";
import { HubProxy } from "../src/proxy.js";
import { startHttpProxy } from "../src/http-proxy.js";

function hubWith() {
  const dir = mkdtempSync(join(tmpdir(), "http-"));
  const hub = new GovernanceHub(dir);
  hub.init("boss", "Boss");
  for (const id of ["chen", "n8n"]) hub.registerAgent("boss", { id, name: id, purpose: "test", owner: "boss", kind: "agent", riskClass: "minimal" });
  hub.registerServer("boss", { id: "wf", name: "Workflow", purpose: "test", owner: "boss", riskClass: "minimal",
    tools: [{ name: "run", reversible: true, personalData: false }, { name: "send", reversible: false, personalData: true }] });
  return { hub, dir };
}

/** A small real MCP server over Streamable HTTP; answers as JSON or as SSE; hands out a session id. */
function fakeHttpMcp(mode: "json" | "sse") {
  const seen: { session?: string; auth?: string; calls: unknown[] } = { calls: [] };
  const srv = createServer(async (req, res) => {
    let b = ""; for await (const c of req) b += c;
    const m = JSON.parse(b);
    seen.auth = req.headers.authorization; if (m.method !== "initialize") seen.session = req.headers["mcp-session-id"] as string;
    if (m.id === undefined) { res.writeHead(202); return res.end(); }
    let result: unknown;
    if (m.method === "initialize") result = { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "fake-http", version: "0" } };
    else if (m.method === "tools/list") result = { tools: [{ name: "run", inputSchema: { type: "object" } }, { name: "send", inputSchema: { type: "object" } }] };
    else { seen.calls.push(m.params); result = { content: [{ type: "text", text: `ok:${m.params.name}` }], isError: false }; }
    const body = JSON.stringify({ jsonrpc: "2.0", id: m.id, result });
    const h: Record<string, string> = m.method === "initialize" ? { "mcp-session-id": "sess-42" } : {};
    if (mode === "sse") { res.writeHead(200, { ...h, "content-type": "text/event-stream" }); res.end(`event: message\ndata: ${body}\n\n`); }
    else { res.writeHead(200, { ...h, "content-type": "application/json" }); res.end(body); }
  });
  return new Promise<{ url: string; seen: typeof seen; srv: Server }>(ok => srv.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${(srv.address() as AddressInfo).port}/mcp`, seen, srv })));
}

test("agent tokens: issued once, only the hash is stored, revocable, refused when unknown", () => {
  const { hub, dir } = hubWith();
  assert.throws(() => hub.issueToken("intern", "chen"), /not an authorized manager/);
  const t = hub.issueToken("boss", "chen");
  assert.match(t, /^ost_chen_/);
  assert.ok(!readFileSync(join(dir, "tokens.json"), "utf8").includes(t), "token itself is never stored");
  assert.equal(hub.agentForToken(t), "chen");
  assert.equal(hub.agentForToken("ost_chen_wrong"), undefined);
  const t2 = hub.issueToken("boss", "chen"); assert.equal(hub.agentForToken(t), undefined, "new token replaces old"); assert.equal(hub.agentForToken(t2), "chen");
  assert.ok(hub.revokeToken("boss", "chen")); assert.equal(hub.agentForToken(t2), undefined);
  const t3 = hub.issueToken("boss", "n8n"); hub.deregisterAgent("boss", "n8n"); assert.equal(hub.agentForToken(t3), undefined, "decommissioned agent loses its token");
  assert.ok(hub.verifyLog().ok);
});

for (const mode of ["json", "sse"] as const) {
  test(`HTTP end to end (${mode} upstream): token, origin, decision, forwarding with session id and env header`, async () => {
    const { hub } = hubWith(); const up = await fakeHttpMcp(mode);
    process.env.OST_TEST_SECRET = "s3cret";
    const proxy = new HubProxy(hub, { agent: "chen", servers: { wf: { url: up.url, headers: { Authorization: "Bearer ${OST_TEST_SECRET}" } } } });
    const server = await startHttpProxy(hub, proxy, "127.0.0.1", 0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/mcp`;
    const token = hub.issueToken("boss", "chen"), other = hub.issueToken("boss", "n8n");
    const rpc = (body: unknown, tk = token, headers: Record<string, string> = {}) =>
      fetch(base, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${tk}`, ...headers }, body: JSON.stringify(body) });
    try {
      assert.equal((await fetch(base, { method: "POST", body: "{}" })).status, 401);
      assert.equal((await rpc({ jsonrpc: "2.0", id: 1, method: "ping" }, other)).status, 403, "token of another agent");
      assert.equal((await rpc({ jsonrpc: "2.0", id: 1, method: "ping" }, token, { origin: "https://evil.example" })).status, 403);
      assert.equal((await rpc({ jsonrpc: "2.0", method: "notifications/initialized" })).status, 202);
      assert.equal((await fetch(base, { headers: { authorization: `Bearer ${token}` } })).status, 405);
      const init = await (await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} })).json() as any;
      assert.equal(init.result.serverInfo.name, "openstatera-hub-proxy");
      const list = await (await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" })).json() as any;
      assert.ok(list.result.tools.some((t: any) => t.name === "wf__run"));
      const queued = await (await rpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "wf__run", arguments: { a: 1 } } })).json() as any;
      assert.match(queued.result.content[0].text, /NOT EXECUTED/); assert.equal(up.seen.calls.length, 0);
      hub.grant("boss", { agent: "chen", server: "wf", tool: "run", days: 5, reason: "test" });
      const ok = await (await rpc({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "wf__run", arguments: { a: 2, _reason: "test" } } })).json() as any;
      assert.equal(ok.result.content[0].text, "ok:run");
      assert.deepEqual(up.seen.calls, [{ name: "run", arguments: { a: 2 } }]);
      assert.equal(up.seen.session, "sess-42", "session id from initialize is sent back");
      assert.equal(up.seen.auth, "Bearer s3cret", "header taken from the environment");
      assert.ok(hub.verifyLog().ok);
    } finally { server.close(); up.srv.close(); proxy.stop(); }
  });
}

test("HTTP proxy refuses non-loopback addresses", () => {
  const { hub } = hubWith();
  assert.throws(() => startHttpProxy(hub, new HubProxy(hub, { agent: "chen", servers: {} }), "0.0.0.0", 0), /local agents only/);
});

test("conformance: the reference client follows the standard end to end (checklist 1–5, 9)", async () => {
  const { hub } = hubWith(); const up = await fakeHttpMcp("json");
  const proxy = new HubProxy(hub, { agent: "chen", servers: { wf: { url: up.url } } });
  const server = await startHttpProxy(hub, proxy, "127.0.0.1", 0);
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/mcp`;
  const { GovernedClient } = await import(new URL("../../examples/reference-agent.mjs", import.meta.url).href);
  const c = new GovernedClient({ url, token: hub.issueToken("boss", "chen"), minPollMs: 0 });
  try {
    await c.connect();
    assert.equal((await c.call("wf__nope", {}, "x")).outcome, "denied", "1: unlisted tool not called");
    const p = await c.call("wf__run", { a: 1 }, "weekly report");
    assert.equal(p.outcome, "pending"); assert.equal(p.waitingFor, "an authorized manager");          // 2
    assert.equal(up.seen.calls.length, 0);
    hub.decideAsManager("boss", p.id, true);
    assert.equal((await c.waitAndExecute(p.id)).outcome, "done", "3: executed once after approval");
    assert.equal(up.seen.calls.length, 1);
    assert.equal((await c.execute(p.id)).outcome, "denied", "4: second execution refused");
    const r = await c.call("wf__send", {}, "status to team");
    hub.decideAsManager("boss", r.id, false);
    assert.equal((await c.waitAndExecute(r.id)).outcome, "not-executed", "5: rejected request not executed");
    assert.equal(up.seen.calls.length, 1);
    assert.equal(hub.requests().find(q => q.id === p.id)!.reason, "weekly report", "_reason recorded");
    assert.ok(hub.verifyLog().ok);                                                                      // 10
  } finally { server.close(); up.srv.close(); proxy.stop(); }
});

test("example manifests in deploy/examples pass registration", () => {
  const { hub } = hubWith();
  const ex = (f: string) => JSON.parse(readFileSync(new URL(`../../../../../deploy/examples/${f}`, import.meta.url), "utf8"));
  hub.registerAgent("boss", { ...ex("agent.example.json"), owner: "boss" });
  hub.registerServer("boss", { ...ex("server.example.json"), owner: "boss" });
  assert.ok(hub.check().ok);
});
