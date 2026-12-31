// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Agent gateway (MCP, JSON-RPC over stdio). One gateway process per agent identity.
 * - Read tools are forwarded to L0 if policy allows.
 * - Write tools never execute directly: they create proposals for human approval.
 * - Every call is written to the hash-chained audit log (evidence for governance).
 */
import { AuditLog } from "./audit.js";
import { ApprovalQueue, type Proposal } from "./queue.js";
import { type Policy, allowedTool, allowedPath } from "./policy.js";
import type { L0 } from "./l0.js";
export * from "./audit.js"; export * from "./queue.js"; export * from "./policy.js"; export * from "./l0.js"; export * from "./hub.js"; export * from "./proxy.js"; export * from "./upstream.js"; export * from "./http-proxy.js"; export * from "./passcode.js"; export * from "./approval-page.js"; export * from "./launch.js"; export * from "./page-host.js";

type Json = Record<string, unknown>;
interface Rpc { jsonrpc: "2.0"; id?: number | string | null; method: string; params?: Json; }

const TOOLS = [
  { name: "l0_get", description: "Read data from the governance core (GET on an allowed API path).",
    inputSchema: { type: "object", properties: { path: { type: "string" } }, required: ["path"] } },
  { name: "propose_change", description: "Propose a change (POST/PATCH/PUT) to the governance core. It is queued until a human approves it.",
    inputSchema: { type: "object", properties: { method: { enum: ["POST", "PATCH", "PUT"] }, path: { type: "string" }, body: { type: "object" }, reason: { type: "string" } }, required: ["method", "path", "reason"] } },
  { name: "proposal_status", description: "Check the status of one of your proposals.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } }
];

export class AgentGateway {
  constructor(private readonly agent: string, private readonly policy: Policy, private readonly l0: L0,
              private readonly queue: ApprovalQueue, private readonly audit: AuditLog) {}

  private async tool(name: string, a: Json): Promise<unknown> {
    if (!allowedTool(this.policy, this.agent, name)) throw new Error(`tool ${name} not allowed for agent ${this.agent}`);
    if (name === "l0_get") {
      const path = String(a.path ?? "");
      if (!allowedPath(this.policy, this.agent, path, "read")) throw new Error(`read path not allowed: ${path}`);
      return this.l0.request("GET", path);
    }
    if (name === "propose_change") {
      const path = String(a.path ?? "");
      const method = String(a.method) as Proposal["method"];
      if (!["POST", "PATCH", "PUT"].includes(method)) throw new Error("method must be POST, PATCH or PUT");
      if (!allowedPath(this.policy, this.agent, path, "write")) throw new Error(`write path not allowed: ${path}`);
      if (!a.reason) throw new Error("reason required");
      const p = this.queue.add({ agent: this.agent, method, path, body: a.body ?? {}, reason: String(a.reason) });
      return { proposalId: p.id, status: p.status, note: "Queued for human approval. Nothing has been changed yet." };
    }
    if (name === "proposal_status") {
      const p = this.queue.get(String(a.id));
      if (p.agent !== this.agent) throw new Error("not your proposal");
      return { id: p.id, status: p.status, decidedBy: p.decidedBy, decidedAt: p.decidedAt };
    }
    throw new Error(`unknown tool ${name}`);
  }

  async handle(msg: Rpc): Promise<Json | undefined> {
    if (msg.id === undefined) return undefined;
    const reply = (result: unknown) => ({ jsonrpc: "2.0", id: msg.id ?? null, result });
    switch (msg.method) {
      case "initialize": return reply({ protocolVersion: "2025-06-18", capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "openstatera-gateway", version: "0.5.0" },
        instructions: "Changes are proposals and need human approval. All calls are audited." });
      case "ping": return reply({});
      case "tools/list": return reply({ tools: TOOLS.filter(t => allowedTool(this.policy, this.agent, t.name)) });
      case "tools/call": {
        const name = String(msg.params?.name ?? ""); const args = (msg.params?.arguments as Json) ?? {};
        try {
          const data = await this.tool(name, args);
          this.audit.append(this.agent, `tool:${name}`, { args, ok: true });
          return reply({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: { result: data }, isError: false });
        } catch (e) {
          this.audit.append(this.agent, `tool:${name}`, { args, ok: false, error: (e as Error).message });
          return reply({ content: [{ type: "text", text: (e as Error).message }], isError: true });
        }
      }
      default: return { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: `method not found: ${msg.method}` } };
    }
  }
}

/** Human decision: approve executes the change in L0, reject closes it. */
export async function decide(queue: ApprovalQueue, audit: AuditLog, l0: L0, id: string, human: string, approve: boolean): Promise<Proposal> {
  const p = queue.get(id);
  if (p.status !== "pending") throw new Error(`proposal is ${p.status}`);
  p.decidedBy = human; p.decidedAt = new Date().toISOString();
  if (!approve) { p.status = "rejected"; queue.save(p); audit.append(human, "reject", { id }); return p; }
  p.status = "approved"; queue.save(p); audit.append(human, "approve", { id, agent: p.agent, method: p.method, path: p.path });
  try { p.result = await l0.request(p.method, p.path, p.body); p.status = "executed"; }
  catch (e) { p.result = (e as Error).message; p.status = "failed"; }
  queue.save(p); audit.append("gateway", `execute:${p.status}`, { id });
  return p;
}
