// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GovernanceHub } from "../src/hub.js";

function setup(fourEyes = false) {
  let now = new Date("2026-12-07T09:00:00Z");
  const hub = new GovernanceHub(mkdtempSync(join(tmpdir(), "hub-")), () => now);
  hub.init("boss", "Boss", fourEyes);
  hub.addManager("boss", { id: "deputy", osUser: "deputy", name: "Deputy" });
  for (const id of ["orchestrator", "automation"]) hub.registerAgent("boss", { id, name: id, purpose: "test", owner: "boss", kind: "agent", riskClass: "minimal" });
  hub.registerServer("boss", { id: "wf", name: "wf", purpose: "test", owner: "boss", riskClass: "minimal",
    tools: [{ name: "run", reversible: true, personalData: false }, { name: "send", reversible: false, personalData: true }] });
  return { hub, advance: (days: number) => { now = new Date(now.getTime() + days * 86400000); } };
}

test("only managers change registry and grants; refusals are audited", () => {
  const { hub } = setup();
  assert.throws(() => hub.grant("intern", { agent: "orchestrator", server: "wf", tool: "run", days: 1, reason: "x" }), /not an authorized manager/);
  assert.ok(hub.verifyLog().ok);
});

test("decision rule: unknown → deny, no grant → queue, grant → allow, irreversible → queue", () => {
  const { hub } = setup();
  assert.equal(hub.evaluate("ghost", "wf", "run").decision, "deny");
  assert.equal(hub.evaluate("orchestrator", "wf", "nope").decision, "deny");
  assert.equal(hub.evaluate("orchestrator", "wf", "run").decision, "queue");
  hub.grant("boss", { agent: "orchestrator", server: "wf", tool: "*", days: 5, reason: "test" });
  assert.equal(hub.evaluate("orchestrator", "wf", "run").decision, "allow");
  assert.equal(hub.evaluate("orchestrator", "wf", "send").decision, "queue");
});

test("four-eyes: the granting manager cannot confirm", () => {
  const { hub } = setup(true);
  const g = hub.grant("boss", { agent: "orchestrator", server: "wf", tool: "run", days: 5, reason: "test" });
  assert.equal(g.status, "pending-confirmation");
  assert.throws(() => hub.confirm("boss", g.id), /four-eyes/);
  assert.equal(hub.confirm("deputy", g.id).status, "active");
});

test("delegation: only the named decider, and only within its own scope", () => {
  const { hub } = setup();
  hub.grant("boss", { agent: "automation", server: "wf", tool: "run", days: 5, reason: "t", decider: "orchestrator" });
  const q = hub.request("automation", "wf", "run", {}, "t");
  assert.equal(q.status, "pending-delegate");
  assert.throws(() => hub.decideAsAgent("automation", q.id, true), /not delegated/);
  assert.throws(() => hub.decideAsAgent("orchestrator", q.id, true), /no active grant/);
  hub.grant("boss", { agent: "orchestrator", server: "wf", tool: "run", days: 5, reason: "t" });
  assert.equal(hub.decideAsAgent("orchestrator", q.id, true).status, "approved");
});

test("expiry and emergency stop take effect immediately", () => {
  const { hub, advance } = setup();
  hub.grant("boss", { agent: "orchestrator", server: "wf", tool: "run", days: 2, reason: "t" });
  assert.equal(hub.evaluate("orchestrator", "wf", "run").decision, "allow");
  advance(3);
  assert.equal(hub.evaluate("orchestrator", "wf", "run").decision, "queue");
  hub.grant("boss", { agent: "orchestrator", server: "wf", tool: "run", days: 2, reason: "t" });
  assert.equal(hub.revokeAgent("boss", "orchestrator"), 2);   // expired + active grant
  assert.equal(hub.evaluate("orchestrator", "wf", "run").decision, "queue");
});

test("inventory export lists agents and MCP servers", () => {
  const { hub } = setup();
  const bom = hub.cyclonedx();
  assert.equal(bom.bomFormat, "CycloneDX");
  assert.deepEqual(bom.services.map(s => s["bom-ref"]).sort(), ["agent:automation", "agent:orchestrator", "mcp:wf"]);
});

test("inventory: required fields, prohibited practices, update is logged with before/after", () => {
  const { hub } = setup();
  assert.throws(() => hub.registerAgent("boss", { id: "a1", name: "a1", purpose: " ", owner: "boss", kind: "agent", riskClass: "minimal" }), /'purpose' is required/);
  assert.throws(() => hub.registerAgent("boss", { id: "a1", name: "a1", purpose: "p", owner: "boss", kind: "agent", riskClass: "prohibited" }), /Art\. 5/);
  assert.throws(() => hub.registerServer("boss", { id: "s1", name: "s", purpose: "p", owner: "boss", riskClass: "minimal", tools: [] }), /at least one tool/);
  assert.throws(() => hub.registerServer("boss", { id: "a__b", name: "s", purpose: "p", owner: "boss", riskClass: "minimal", tools: [{ name: "t", reversible: true, personalData: false }] }), /invalid server id/);
  hub.registerAgent("boss", { id: "orchestrator", name: "o", purpose: "new purpose", owner: "boss", kind: "agent", riskClass: "minimal" });
  assert.equal(hub.registry().agents.find(a => a.id === "orchestrator")!.purpose, "new purpose");
  assert.ok(hub.verifyLog().ok);
});

test("inventory: removed tool or decommissioned agent revokes grants; check reports findings", () => {
  const { hub } = setup();
  const send = hub.grant("boss", { agent: "orchestrator", server: "wf", tool: "send", days: 5, reason: "t" });
  hub.grant("boss", { agent: "automation", server: "wf", tool: "run", days: 5, reason: "t", decider: "orchestrator" });
  hub.registerServer("boss", { id: "wf", name: "wf", purpose: "test", owner: "boss", riskClass: "minimal", tools: [{ name: "run", reversible: true, personalData: false }] });
  assert.equal(hub.grants().find(g => g.id === send.id)!.status, "revoked");
  assert.equal(hub.deregisterAgent("boss", "orchestrator"), 1, "delegation of the decommissioned decider is revoked");
  assert.equal(hub.evaluate("orchestrator", "wf", "run").decision, "deny");
  assert.equal(hub.inventory().retired[0].id, "orchestrator");
  hub.registerAgent("boss", { id: "risky", name: "r", purpose: "p", owner: "nobody", kind: "agent", riskClass: "high" });
  const c = hub.check();
  assert.ok(c.ok); assert.ok(c.findings.some(f => f.level === "warning" && /high risk/.test(f.what)));
  assert.ok(c.findings.some(f => /owner 'nobody'/.test(f.what)));
});

test("check warns when an agent resends the same pending call (rule A8.2)", () => {
  const { hub } = setup();
  for (let i = 0; i < 3; i++) hub.request("orchestrator", "wf", "send", { to: "all" }, "x");
  hub.request("orchestrator", "wf", "send", { to: "team" }, "x");
  const w = hub.check().findings.filter(f => /resend loop/.test(f.what));
  assert.equal(w.length, 1); assert.match(w[0].what, /3 times/);
});

test("evidence import is recorded for known systems only, by managers only", () => {
  const { hub } = setup();
  const rec = { system: "orchestrator", file: "ar.json", sha256: "a".repeat(64), source: "aiverify-moonshot", run: "r1",
    observations: 3, findings: 2, satisfied: 1, notSatisfied: 1 };
  hub.recordEvidence("boss", rec);
  assert.throws(() => hub.recordEvidence("boss", { ...rec, system: "ghost" }), /unknown system/);
  assert.throws(() => hub.recordEvidence("intern", rec), /not an authorized manager/);
  assert.throws(() => hub.recordEvidence("boss", { ...rec, sha256: "x" }), /sha256/);
  assert.ok(hub.verifyLog().ok);
});
