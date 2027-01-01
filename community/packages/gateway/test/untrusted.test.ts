// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/** Untrusted content never triggers an action by itself – through the real proxy and a real (fake) MCP server. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { GovernanceHub, type ToolDef } from "../src/hub.js";
import { HubProxy } from "../src/proxy.js";

const fake = fileURLToPath(new URL("./fake-mcp-server.js", import.meta.url));
const READ: ToolDef = { name: "run", reversible: true, personalData: false, untrustedContent: true, sideEffects: false };
const ACT: ToolDef = { name: "send", reversible: true, personalData: false, untrustedContent: false, sideEffects: true };

function setup() {
  const dir = mkdtempSync(join(tmpdir(), "untrusted-")), calls = join(dir, "calls.jsonl");
  const hub = new GovernanceHub(dir); hub.init("boss", "Boss");
  for (const id of ["reader", "helper"]) hub.registerAgent("boss", { id, name: id, purpose: "test", owner: "boss", kind: "agent", riskClass: "minimal" });
  const server = (id: string, tools: ToolDef[]) => hub.registerServer("boss", { id, name: id, purpose: "test", owner: "boss", riskClass: "minimal", tools });
  server("web", [READ]); server("crm", [ACT]);
  const grant = (agent: string, srv: string, decider?: string) => hub.grant("boss", { agent, server: srv, tool: "*", days: 5, reason: "t", decider });
  const def = { command: process.execPath, args: [fake], env: { FAKE_CALL_LOG: calls } };
  const proxy = (agent: string, ...ids: string[]) => new HubProxy(new GovernanceHub(dir), { agent, servers: Object.fromEntries(ids.map(i => [i, def])) });
  const sent = () => existsSync(calls) ? readFileSync(calls, "utf8").trim().split("\n").filter(l => JSON.parse(l).name === "send").length : 0;
  const log = () => readFileSync(join(dir, "audit.jsonl"), "utf8");
  return { dir, hub, server, grant, proxy, sent, log };
}
const txt = (r: any) => r.content[0].text as string;
const idOf = (r: any) => r.structuredContent.id as string;

test("after untrusted content an otherwise allowed action waits for a manager, reading goes on", async () => {
  const { hub, grant, proxy, sent, log } = setup(); grant("reader", "web"); grant("reader", "crm");
  const p = proxy("reader", "web", "crm");
  try {
    assert.equal((await p.callTool("crm__send", { n: 1 })).isError, false, "allowed before");
    assert.equal((await p.callTool("web__run", {})).isError, false);
    const r = await p.callTool("crm__send", { n: 2 });
    assert.match(txt(r), /NOT EXECUTED.*untrusted content \(web\/run\)/); assert.equal(sent(), 1);
    assert.equal((await p.callTool("web__run", {})).isError, false, "tools without side effects keep running");
    hub.decideAsManager("boss", idOf(r), true);
    assert.equal((await p.callTool("governance__execute", { id: idOf(r) })).isError, false); assert.equal(sent(), 2);
    assert.match(txt(await p.callTool("crm__send", { n: 3 })), /NOT EXECUTED/, "one approval does not lift the rule");
    assert.equal(log().match(/"untrusted:read"/g)!.length, 1); assert.ok(hub.verifyLog().ok);
  } finally { p.stop(); }
});

test("a second proxy or a restart does not forget it; only a manager clears it", async () => {
  const { hub, grant, proxy, sent } = setup(); grant("reader", "web"); grant("reader", "crm");
  const a = proxy("reader", "web"), b = proxy("reader", "crm");
  try {
    await a.callTool("web__run", {}); a.stop();
    assert.match(txt(await b.callTool("crm__send", {})), /NOT EXECUTED/); assert.equal(sent(), 0);
    assert.throws(() => hub.clearUntrusted("reader", "reader"), /not an authorized manager/);
    assert.equal(hub.clearUntrusted("boss", "reader"), true);
    assert.equal(hub.clearUntrusted("boss", "reader"), false);
    assert.equal((await b.callTool("crm__send", {})).isError, false);
  } finally { a.stop(); b.stop(); }
});

test("with a passcode only an unlocked manager clears it, and a manager's approval still works", () => {
  const { dir, hub, grant } = setup(); grant("reader", "web"); grant("reader", "crm");
  hub.setPasscode("boss", "correct horse battery");
  const agentSide = new GovernanceHub(dir);
  agentSide.startExecution("reader", agentSide.request("reader", "web", "run", {}, "").id);
  assert.throws(() => agentSide.clearUntrusted("boss", "reader"), /passcode required/);
  const q = agentSide.request("reader", "crm", "send", {}, ""); assert.equal(q.status, "pending-manager");
  hub.decideAsManager("boss", q.id, true);
  assert.equal(agentSide.startExecution("reader", q.id).status, "executing");
});

test("a failing read counts too, because error texts also reach the agent", async () => {
  const { hub, grant, proxy } = setup(); grant("reader", "web"); const p = proxy("reader"); // server not configured: the call fails
  assert.equal((await p.callTool("web__run", {})).isError, true);
  assert.equal(hub.exposure("reader")?.tool, "run");
});

test("undeclared side effects count as an action; a read that was not run does not count", () => {
  const { hub, server, grant } = setup();
  server("crm", [{ name: "send", reversible: true, personalData: false }]); grant("reader", "crm");
  assert.equal(hub.request("reader", "web", "run", {}, "").status, "pending-manager");
  assert.equal(hub.evaluate("reader", "crm", "send").decision, "allow");
  grant("reader", "web"); hub.startExecution("reader", hub.request("reader", "web", "run", {}, "").id);
  assert.equal(hub.evaluate("reader", "crm", "send").decision, "queue");
  assert.equal(hub.evaluate("helper", "crm", "send").why, "outside granted scope – manager decision", "other agents are not affected");
});

test("calls stored before the read cannot be used after it", () => {
  const { hub, grant } = setup(); grant("reader", "web"); grant("reader", "crm");
  const early = hub.request("reader", "crm", "send", {}, ""); assert.equal(early.status, "allowed");
  hub.startExecution("reader", hub.request("reader", "web", "run", {}, "").id);
  assert.throws(() => hub.startExecution("reader", early.id), /untrusted content.*ask again/);
});

test("delegation is no way around: neither a requester nor a decider that read untrusted content", () => {
  const { hub, grant, log } = setup(); grant("reader", "web"); grant("helper", "web"); grant("helper", "crm"); grant("reader", "crm", "helper");
  const read = (agent: string) => hub.startExecution(agent, hub.request(agent, "web", "run", {}, "").id);
  const ok = hub.request("reader", "crm", "send", { n: 1 }, ""), open = hub.request("reader", "crm", "send", { n: 2 }, "");
  assert.equal(hub.decideAsAgent("helper", ok.id, true).status, "approved");
  read("helper");
  assert.throws(() => hub.decideAsAgent("helper", open.id, true), /decider helper has read untrusted content/);
  assert.equal(hub.get(open.id)!.status, "pending-manager", "handed to a person, not stuck");
  hub.decideAsManager("boss", open.id, true);
  read("reader");
  assert.throws(() => hub.startExecution("reader", ok.id), /untrusted content/, "the agent's approval no longer counts");
  assert.equal(hub.startExecution("reader", open.id).status, "executing", "the person's approval does");
  assert.equal(hub.request("reader", "crm", "send", {}, "").status, "pending-manager", "no longer delegated");
  assert.match(log(), /refused:decider-untrusted/);
});

test("flags are validated, and check reports undeclared tools and affected agents", () => {
  const { hub, server, grant } = setup();
  assert.throws(() => server("bad", [{ ...READ, untrustedContent: "yes" as unknown as boolean }]), /'untrustedContent' must be true or false/);
  server("old", [{ name: "x", reversible: true, personalData: false }]);
  grant("reader", "web"); hub.startExecution("reader", hub.request("reader", "web", "run", {}, "").id);
  const f = hub.check().findings.map(x => x.what).join("\n");
  assert.match(f, /server old: 'untrustedContent' not declared/); assert.doesNotMatch(f, /server web: 'untrustedContent'/);
  assert.match(f, /agent reader: has read untrusted content/);
});
