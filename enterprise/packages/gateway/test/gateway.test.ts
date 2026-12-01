// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AgentGateway, ApprovalQueue, AuditLog, decide, type L0, type Policy } from "../src/index.js";

const policy: Policy = { agents: { chen: { tools: ["l0_get", "propose_change", "proposal_status"],
  readPaths: ["/api/frameworks/"], writePaths: ["/api/requirement-assessments/"] } } };
function setup() {
  const dir = mkdtempSync(join(tmpdir(), "gw-"));
  const calls: string[] = [];
  const l0: L0 = { async request(m, p) { calls.push(`${m} ${p}`); return { ok: true }; } };
  const queue = new ApprovalQueue(join(dir, "queue")); const audit = new AuditLog(join(dir, "audit.jsonl"));
  return { dir, calls, l0, queue, audit, gw: new AgentGateway("chen", policy, l0, queue, audit) };
}
const call = (gw: AgentGateway, name: string, args: object) =>
  gw.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args as any } }) as Promise<any>;

test("allowed read is forwarded, forbidden read is refused", async () => {
  const s = setup();
  assert.equal((await call(s.gw, "l0_get", { path: "/api/frameworks/" })).result.isError, false);
  assert.equal((await call(s.gw, "l0_get", { path: "/api/users/" })).result.isError, true);
  assert.deepEqual(s.calls, ["GET /api/frameworks/"]);
});
test("writes are queued, executed only after human approval", async () => {
  const s = setup();
  const r = await call(s.gw, "propose_change", { method: "PATCH", path: "/api/requirement-assessments/42/", body: { status: "compliant" }, reason: "evidence attached" });
  const id = r.result.structuredContent.result.proposalId;
  assert.deepEqual(s.calls, [], "nothing executed before approval");
  const p = await decide(s.queue, s.audit, s.l0, id, "owner", true);
  assert.equal(p.status, "executed");
  assert.deepEqual(s.calls, ["PATCH /api/requirement-assessments/42/"]);
  assert.equal((await call(s.gw, "proposal_status", { id })).result.structuredContent.result.status, "executed");
});
test("unknown agent sees no tools", async () => {
  const s = setup();
  const gw = new AgentGateway("stranger", policy, s.l0, s.queue, s.audit);
  const list: any = await gw.handle({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  assert.deepEqual(list.result.tools, []);
});
test("audit log is hash-chained and detects tampering", async () => {
  const s = setup();
  await call(s.gw, "l0_get", { path: "/api/frameworks/" });
  await call(s.gw, "l0_get", { path: "/api/frameworks/" });
  assert.deepEqual(s.audit.verify(), { ok: true, entries: 2 });
  const f = join(s.dir, "audit.jsonl");
  writeFileSync(f, readFileSync(f, "utf8").replace("frameworks", "users"));
  assert.equal(s.audit.verify().ok, false);
});
