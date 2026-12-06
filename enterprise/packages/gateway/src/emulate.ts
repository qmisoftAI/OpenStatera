#!/usr/bin/env node
// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
/**
 * openstatera-emulate – runs the governance flow end to end with simulated agents and MCP servers.
 * No network, no Docker. Writes a Markdown transcript (default: ./emulation-report.md).
 */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GovernanceHub, type CallRequest } from "./hub.js";

let clock = new Date("2026-12-07T09:00:00Z");
const hub = new GovernanceHub(mkdtempSync(join(tmpdir(), "osp-emu-")), () => clock);
const lines: string[] = ["# OpenStatera governance emulation", "",
  "Simulated: managers `manager-a`, `manager-b`; non-manager `intern`; agents `orchestrator` (personal orchestrator agent), `automation` (workflow automation);",
  "MCP servers `ciso-assistant-mcp`, `workflow-mcp`, `documents-mcp`. Simulated clock.", "",
  "| # | Step | Expected | Result | OK |", "|---|---|---|---|---|"];
let step = 0, failed = 0;
const check = (title: string, expected: string, run: () => string) => {
  step++; let result: string;
  try { result = run(); } catch (e) { result = `error: ${(e as Error).message}`; }
  const ok = result.includes(expected); if (!ok) failed++;
  lines.push(`| ${step} | ${title} | ${expected} | ${result.replace(/\|/g, "/")} | ${ok ? "✅" : "❌"} |`);
};
const show = (q: CallRequest) => `${q.decision} → ${q.status} (${q.why})`;
// simulated MCP servers: they only answer when the hub allowed or approved the call
const simulate = (q: CallRequest) => (q.status === "allowed" || q.status === "approved") ? ` · server answered ${q.server}/${q.tool}` : " · not executed";

// --- setup by managers
hub.init("manager-a", "Manager A", true);
hub.addManager("manager-a", { id: "manager-b", osUser: "manager-b", name: "Manager B" });
hub.registerAgent("manager-a", { id: "orchestrator", name: "Orchestrator agent", purpose: "Personal orchestrator agent (local models)", owner: "manager-a", kind: "agent", riskClass: "minimal" });
hub.registerAgent("manager-a", { id: "automation", name: "Workflow automation", purpose: "Workflow automation with AI steps", owner: "manager-a", kind: "workflow", riskClass: "minimal" });
hub.registerServer("manager-a", { id: "ciso-assistant-mcp", name: "CISO Assistant MCP", purpose: "Governance core (read)", owner: "manager-a", riskClass: "minimal",
  tools: [{ name: "list_requirements", reversible: true, personalData: false }] });
hub.registerServer("manager-a", { id: "workflow-mcp", name: "Workflow MCP", purpose: "Start workflows", owner: "manager-a", riskClass: "minimal",
  tools: [{ name: "run_report", reversible: true, personalData: false }, { name: "send_internal_message", reversible: false, personalData: true }] });
hub.registerServer("manager-a", { id: "documents-mcp", name: "Documents MCP", purpose: "Query local documents", owner: "manager-a", riskClass: "minimal",
  tools: [{ name: "search", reversible: true, personalData: true }] });

check("Non-manager tries to register an agent", "not an authorized manager",
  () => { hub.registerAgent("intern", { id: "x", name: "x", purpose: "x", owner: "intern", kind: "agent", riskClass: "minimal" }); return "registered"; });
check("Unknown agent calls a tool", "deny", () => show(hub.request("rogue", "documents-mcp", "search", {}, "test")));
check("Orchestrator calls a tool that does not exist", "deny", () => show(hub.request("orchestrator", "documents-mcp", "delete_all", {}, "test")));
check("Orchestrator searches documents without a grant", "pending-manager", () => show(hub.request("orchestrator", "documents-mcp", "search", { q: "contract" }, "summary")));

let gOrchestrator = "";
check("Manager A grants Orchestrator documents/search (four-eyes on)", "pending-confirmation",
  () => { const g = hub.grant("manager-a", { agent: "orchestrator", server: "documents-mcp", tool: "search", days: 30, reason: "internal research" }); gOrchestrator = g.id; return g.status; });
check("Manager A confirms own grant", "four-eyes", () => hub.confirm("manager-a", gOrchestrator).status);
check("Manager B confirms", "active", () => hub.confirm("manager-b", gOrchestrator).status);
check("Orchestrator searches documents within scope", "allowed", () => { const q = hub.request("orchestrator", "documents-mcp", "search", { q: "contract" }, "summary"); return show(q) + simulate(q); });

// delegation: Orchestrator decides on automation's report runs
for (const [agent, decider] of [["orchestrator", undefined], ["automation", "orchestrator"]] as const) {
  const g = hub.grant("manager-a", { agent, server: "workflow-mcp", tool: "run_report", days: 14, reason: "weekly report", ...(decider ? { decider } : {}) });
  hub.confirm("manager-b", g.id);
}
let rq = "";
check("automation runs a report (decision delegated to the orchestrator)", "pending-delegate", () => { const q = hub.request("automation", "workflow-mcp", "run_report", {}, "weekly"); rq = q.id; return show(q); });
check("Orchestrator approves automation's request", "approved", () => { const q = hub.decideAsAgent("orchestrator", rq, true); return `${q.status} by ${q.decidedBy}${simulate(q)}`; });
const q2 = hub.request("automation", "workflow-mcp", "run_report", {}, "ad hoc");
check("automation tries to approve its own request", "not delegated", () => hub.decideAsAgent("automation", q2.id, true).status);

// irreversible action always needs a manager
const gMsg = hub.grant("manager-a", { agent: "orchestrator", server: "workflow-mcp", tool: "send_internal_message", days: 7, reason: "team updates" });
hub.confirm("manager-b", gMsg.id);
let rm = "";
check("Orchestrator sends an internal message (irreversible) despite grant", "pending-manager", () => { const q = hub.request("orchestrator", "workflow-mcp", "send_internal_message", { to: "team" }, "status"); rm = q.id; return show(q); });
check("Non-manager approves it", "not an authorized manager", () => hub.decideAsManager("intern", rm, true).status);
check("Manager B approves it", "approved", () => { const q = hub.decideAsManager("manager-b", rm, true); return `${q.status} by ${q.decidedBy}${simulate(q)}`; });

// expiry and emergency stop
clock = new Date(clock.getTime() + 31 * 86400000);
check("31 days later: Orchestrator searches again (grant expired)", "pending-manager", () => show(hub.request("orchestrator", "documents-mcp", "search", {}, "summary")));
check("Emergency stop: revoke all grants of the automation agent", "revoked", () => `revoked ${hub.revokeAgent("manager-a", "automation")} grant(s)`);
check("automation runs a report after revocation", "pending-manager", () => show(hub.request("automation", "workflow-mcp", "run_report", {}, "weekly")));

// evidence
check("Audit log intact (hash chain)", "ok", () => { const v = hub.verifyLog(); return `${v.ok ? "ok" : "BROKEN"}, ${v.entries} entries`; });
check("Inventory export (CycloneDX 1.6)", "5 services", () => `${hub.cyclonedx().services.length} services (2 agents, 3 MCP servers)`);

lines.push("", `**${step - failed} of ${step} checks passed.**`, "", "## Inventory (CycloneDX 1.6)", "", "```json", JSON.stringify(hub.cyclonedx().services, null, 2), "```");
const file = process.argv[2] ?? "emulation-report.md";
writeFileSync(file, lines.join("\n") + "\n");
console.log(`${step - failed}/${step} checks passed – report: ${file}`);
process.exit(failed ? 1 : 0);
