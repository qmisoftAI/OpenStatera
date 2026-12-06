// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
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
