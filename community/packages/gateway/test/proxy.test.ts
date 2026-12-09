// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { GovernanceHub } from "../src/hub.js";
import { HubProxy } from "../src/proxy.js";

const fake = fileURLToPath(new URL("./fake-mcp-server.js", import.meta.url));

function setup() {
  const dir = mkdtempSync(join(tmpdir(), "proxy-")); const calls = join(dir, "calls.jsonl");
  let now = new Date("2026-12-08T09:00:00Z");
  const hub = new GovernanceHub(dir, () => now);
  hub.init("boss", "Boss");
  for (const id of ["orchestrator", "automation"]) hub.registerAgent("boss", { id, name: id, purpose: "test", owner: "boss", kind: "agent", riskClass: "minimal" });
  hub.registerServer("boss", { id: "wf", name: "Workflow", purpose: "test", owner: "boss", riskClass: "minimal",
    tools: [{ name: "run", reversible: true, personalData: false }, { name: "send", reversible: false, personalData: true },
            { name: "gone", reversible: true, personalData: false }] });
  const servers = { wf: { command: process.execPath, args: [fake], env: { FAKE_CALL_LOG: calls } } };
  const proxy = (agent: string) => new HubProxy(hub, { agent, servers });
  const forwarded = () => existsSync(calls) ? readFileSync(calls, "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
  return { hub, proxy, forwarded, advance: (h: number) => { now = new Date(now.getTime() + h * 3600000); } };
}
const txt = (r: any) => r.content[0].text as string;

test("tools/list shows registered tools only and logs drift", async () => {
  const { hub, proxy } = setup(); const p = proxy("orchestrator");
  try {
    const names = (await p.listTools()).map(t => t.name);
    assert.ok(names.includes("wf__run") && names.includes("wf__send"));
    assert.ok(!names.includes("wf__extra"), "unregistered tool must not be offered");
    assert.ok(!names.includes("wf__gone"), "tool missing on the real server is not offered");
    const log = readFileSync(join((hub as any).dir, "audit.jsonl"), "utf8");
    assert.match(log, /drift:unregistered-tools/); assert.match(log, /drift:missing-tools/);
  } finally { p.stop(); }
});

test("no grant → not executed; allowed → forwarded once, _reason stripped", async () => {
  const { hub, proxy, forwarded } = setup(); const p = proxy("orchestrator");
  try {
    const r1 = await p.callTool("wf__run", { x: 1 });
    assert.equal(r1.isError, true); assert.match(txt(r1), /NOT EXECUTED/); assert.equal(forwarded().length, 0);
    hub.grant("boss", { agent: "orchestrator", server: "wf", tool: "run", days: 5, reason: "test" });
    const r2 = await p.callTool("wf__run", { x: 2, _reason: "weekly report" });
    assert.equal(r2.isError, false); assert.equal(txt(r2), 'run:{"x":2}');
    assert.deepEqual(forwarded().map(c => c.arguments), [{ x: 2 }]);
    assert.equal(hub.requests().at(-1)!.status, "executed"); assert.equal(hub.requests().at(-1)!.reason, "weekly report");
  } finally { p.stop(); }
});

test("unknown agent, server or tool → denied, nothing forwarded", async () => {
  const { proxy, forwarded } = setup(); const ghost = proxy("ghost"), p = proxy("orchestrator");
  try {
    assert.match(txt(await ghost.callTool("wf__run", {})), /DENIED: unknown agent/);
    assert.match(txt(await p.callTool("nope__run", {})), /DENIED: unknown server/);
    assert.match(txt(await p.callTool("wf__extra", {})), /DENIED: unknown tool/);
    assert.equal(forwarded().length, 0);
  } finally { ghost.stop(); p.stop(); }
});

test("irreversible: queued → manager approves → executes exactly once; approval expires", async () => {
  const { hub, proxy, forwarded, advance } = setup(); const p = proxy("orchestrator");
  try {
    hub.grant("boss", { agent: "orchestrator", server: "wf", tool: "*", days: 5, reason: "test" });
    const r = await p.callTool("wf__send", { to: "team" });
    const id = (r.structuredContent as any).id; assert.match(txt(r), /NOT EXECUTED/);
    assert.match(txt(await p.callTool("governance__execute", { id })), /pending-manager – not executable/);
    hub.decideAsManager("boss", id, true);
    assert.equal((await p.callTool("governance__execute", { id })).isError, false);
    assert.match(txt(await p.callTool("governance__execute", { id })), /executed – not executable/, "no replay");
    assert.equal(forwarded().length, 1);
    const r2 = await p.callTool("wf__send", { to: "all" }); const id2 = (r2.structuredContent as any).id;
    hub.decideAsManager("boss", id2, true); advance(25);
    assert.match(txt(await p.callTool("governance__execute", { id: id2 })), /approval expired/);
    assert.equal(forwarded().length, 1);
  } finally { p.stop(); }
});

test("another agent cannot execute or read someone else's request", async () => {
  const { hub, proxy } = setup(); const p = proxy("orchestrator"), q = proxy("automation");
  try {
    const id = ((await p.callTool("wf__send", {})).structuredContent as any).id as string;
    hub.decideAsManager("boss", id, true);
    assert.match(txt(await q.callTool("governance__execute", { id })), /not found for this agent/);
    assert.match(txt(await q.callTool("governance__request_status", { id })), /not found/);
  } finally { p.stop(); q.stop(); }
});

test("delegation through the proxy: decider approves within its scope, requester executes", async () => {
  const { hub, proxy, forwarded } = setup(); const orch = proxy("orchestrator"), auto = proxy("automation");
  try {
    hub.grant("boss", { agent: "automation", server: "wf", tool: "run", days: 5, reason: "t", decider: "orchestrator" });
    hub.grant("boss", { agent: "orchestrator", server: "wf", tool: "run", days: 5, reason: "t" });
    const id = ((await auto.callTool("wf__run", { r: 1 })).structuredContent as any).id as string;
    const open = (await orch.callTool("governance__my_requests", {})).structuredContent as any;
    assert.equal(open.requests[0].id, id);
    assert.match(txt(await auto.callTool("governance__decide", { id, approve: true })), /not delegated/);
    assert.equal((await orch.callTool("governance__decide", { id, approve: true })).isError, false);
    assert.equal((await auto.callTool("governance__execute", { id })).isError, false);
    assert.equal(forwarded().length, 1); assert.ok(hub.verifyLog().ok);
  } finally { orch.stop(); auto.stop(); }
});

test("JSON-RPC: initialize, tools/list, unknown method", async () => {
  const { proxy } = setup(); const p = proxy("orchestrator");
  try {
    const init = await p.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }) as any;
    assert.equal(init.result.serverInfo.name, "openstatera-hub-proxy");
    const list = await p.handle({ jsonrpc: "2.0", id: 2, method: "tools/list" }) as any;
    assert.ok(list.result.tools.some((t: any) => t.name === "governance__execute"));
    assert.equal((await p.handle({ jsonrpc: "2.0", id: 3, method: "resources/list" }) as any).error.code, -32601);
    assert.equal(await p.handle({ jsonrpc: "2.0", method: "notifications/initialized" }), undefined);
  } finally { p.stop(); }
});
