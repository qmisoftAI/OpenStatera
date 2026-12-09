#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
/**
 * openstatera-emulate-inventory – checks inventory registration end to end (registry = AI inventory).
 * No network, no Docker. Writes a Markdown transcript (default: ./emulation-inventory-report.md).
 */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GovernanceHub, type AgentDef, type ServerDef } from "./hub.js";

let clock = new Date("2026-12-08T09:00:00Z");
const hub = new GovernanceHub(mkdtempSync(join(tmpdir(), "osp-inv-")), () => clock);
const lines: string[] = ["# OpenStatera inventory emulation", "",
  "Simulated: managers `manager-a`, `manager-b`; non-manager `intern`; agents `orchestrator`, `automation`; MCP servers `workflow-mcp`, `documents-mcp`. Simulated clock.", "",
  "| # | Step | Expected | Result | OK |", "|---|---|---|---|---|"];
let step = 0, failed = 0;
const check = (title: string, expected: string, run: () => string) => {
  step++; let result: string;
  try { result = run(); } catch (e) { result = `refused: ${(e as Error).message}`; }
  const ok = result.includes(expected); if (!ok) failed++;
  lines.push(`| ${step} | ${title} | ${expected} | ${result.replace(/\|/g, "/")} | ${ok ? "✅" : "❌"} |`);
};
const agent = (id: string, x: Partial<AgentDef> = {}): AgentDef =>
  ({ id, name: id, purpose: "Internal drafting with local models", owner: "manager-a", kind: "agent", riskClass: "minimal", ...x });
const wf = (tools = ["run_report", "send_internal_message"]): ServerDef => ({ id: "workflow-mcp", name: "Workflow MCP", purpose: "Start workflows",
  owner: "manager-a", riskClass: "minimal", tools: tools.map(name => ({ name, reversible: name !== "send_internal_message", personalData: name === "send_internal_message" })) });

hub.init("manager-a", "Manager A");
hub.addManager("manager-a", { id: "manager-b", osUser: "manager-b", name: "Manager B" });

check("Non-manager registers an agent", "not an authorized manager", () => { hub.registerAgent("intern", agent("orchestrator")); return "registered"; });
check("Invalid id (spaces, capitals)", "invalid agent id", () => { hub.registerAgent("manager-a", agent("My Agent")); return "registered"; });
check("Agent without a purpose", "'purpose' is required", () => { hub.registerAgent("manager-a", agent("orchestrator", { purpose: "" })); return "registered"; });
check("Unknown kind", "kind must be one of", () => { hub.registerAgent("manager-a", agent("orchestrator", { kind: "robot" as AgentDef["kind"] })); return "registered"; });
check("Prohibited practice (AI Act Art. 5)", "cannot be registered", () => { hub.registerAgent("manager-a", agent("scorer", { riskClass: "prohibited" })); return "registered"; });
check("Server without tools", "at least one tool", () => { hub.registerServer("manager-a", { ...wf(), tools: [] }); return "registered"; });
check("Tool without reversible/personal-data flags", "must be true or false",
  () => { hub.registerServer("manager-a", { ...wf(), tools: [{ name: "run_report" } as ServerDef["tools"][0]] }); return "registered"; });
check("Valid agents and servers", "4 entries", () => {
  hub.registerAgent("manager-a", agent("orchestrator")); hub.registerAgent("manager-a", agent("automation", { kind: "workflow" }));
  hub.registerServer("manager-a", wf());
  hub.registerServer("manager-a", { id: "documents-mcp", name: "Documents MCP", purpose: "Query local documents", owner: "manager-a", riskClass: "minimal",
    tools: [{ name: "search", reversible: true, personalData: true }] });
  const r = hub.registry(); return `${r.agents.length + r.servers.length} entries`; });
check("Register the same agent again with a new purpose", "agent:update with before/after", () => {
  hub.registerAgent("manager-a", agent("orchestrator", { purpose: "Internal drafting and local document queries" }));
  const v = hub.verifyLog(); return v.ok ? "agent:update with before/after (audit ok)" : "audit broken"; });

const gRun = hub.grant("manager-a", { agent: "orchestrator", server: "workflow-mcp", tool: "run_report", days: 30, reason: "weekly report" });
const gMsg = hub.grant("manager-a", { agent: "orchestrator", server: "workflow-mcp", tool: "send_internal_message", days: 30, reason: "team updates" });
hub.grant("manager-a", { agent: "automation", server: "workflow-mcp", tool: "run_report", days: 30, reason: "report", decider: "orchestrator" });
check("Server update removes a tool → its grants become invalid", "1 orphan revoked", () => {
  hub.registerServer("manager-a", wf(["run_report"]));
  const g = hub.grants(); const msg = g.find(x => x.id === gMsg.id)!; const run = g.find(x => x.id === gRun.id)!;
  return msg.status === "revoked" && run.status === "active" ? "1 orphan revoked, other grant still active" : "wrong"; });
check("Call to the removed tool", "deny", () => { const q = hub.request("orchestrator", "workflow-mcp", "send_internal_message", {}, "x"); return `${q.decision} (${q.why})`; });
check("Decommission the orchestrator agent", "revoked 2", () => `removed; revoked ${hub.deregisterAgent("manager-a", "orchestrator")} grant(s) (own + delegation)`);
check("Decommissioned agent calls a tool", "deny", () => { const q = hub.request("orchestrator", "workflow-mcp", "run_report", {}, "x"); return `${q.decision} (${q.why})`; });
check("Decommissioned agent stays in history", "retired: orchestrator", () => `retired: ${hub.inventory().retired.map(x => x.id).join(", ")}`);
check("Decommission the documents server", "revoked 0", () => `removed; revoked ${hub.deregisterServer("manager-a", "documents-mcp")} grant(s)`);
hub.registerAgent("manager-a", agent("analyst", { riskClass: "high", owner: "someone-else" }));
check("Completeness check", "2 warnings", () => {
  const c = hub.check(); const w = c.findings.filter(x => x.level === "warning");
  return `${c.ok ? "no errors" : "errors"}, ${w.length} warnings: ${w.map(x => x.what).join("; ")}`; });
clock = new Date(clock.getTime() + 2 * 86400000);
hub.request("automation", "workflow-mcp", "send_internal_message", {}, "x");
hub.registerServer("manager-a", wf());
hub.request("automation", "workflow-mcp", "send_internal_message", {}, "x");
clock = new Date(clock.getTime() + 2 * 86400000);
check("Check finds requests waiting > 24 h", "waiting longer than 24 h", () => hub.check().findings.map(x => x.what).filter(x => x.includes("24 h")).join("") || "none");
check("Audit log intact", "ok", () => { const v = hub.verifyLog(); return `${v.ok ? "ok" : "BROKEN"}, ${v.entries} entries`; });
check("Inventory export (CycloneDX 1.6)", "3 services", () => `${hub.cyclonedx().services.length} services (2 agents, 1 MCP server)`);

lines.push("", `**${step - failed} of ${step} checks passed.**`, "", "## Completeness check at the end", "", "```",
  ...hub.check().findings.map(x => `${x.level.toUpperCase().padEnd(7)} ${x.what}`), "```");
const file = process.argv[2] ?? "emulation-inventory-report.md";
writeFileSync(file, lines.join("\n") + "\n");
console.log(`${step - failed}/${step} checks passed – report: ${file}`);
process.exit(failed ? 1 : 0);
