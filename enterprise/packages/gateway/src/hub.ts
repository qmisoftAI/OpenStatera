// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
/**
 * Governance hub (default architecture for local governance, see docs/architecture.md):
 * - registry of agents and MCP servers = AI inventory,
 * - authorized managers (identified by their OS user), the only ones who may change registry or grants,
 * - grants per agent / server / tool with expiry, optional four-eyes confirmation, revocation,
 * - decision rule per call: deny (unknown) | queue (outside scope or irreversible) | delegate | allow,
 * - every change and decision goes to the hash-chained audit log.
 * Governed agents are never the enforcement point for themselves.
 */
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AuditLog } from "./audit.js";

export interface ToolDef { name: string; description?: string; reversible: boolean; personalData: boolean; }
export interface ServerDef { id: string; name: string; purpose: string; owner: string; riskClass: string; tools: ToolDef[]; }
export interface AgentDef { id: string; name: string; purpose: string; owner: string; kind: "agent" | "workflow" | "assistant"; riskClass: string; }
export interface ManagerDef { id: string; name: string; osUser: string; }
export interface Registry {
  version: 1; settings: { fourEyesGrants: boolean };
  managers: ManagerDef[]; agents: AgentDef[]; servers: ServerDef[];
}
export type GrantStatus = "pending-confirmation" | "active" | "revoked";
export interface Grant {
  id: string; agent: string; server: string; tool: string; decider?: string; reason: string;
  grantedBy: string; grantedAt: string; expiresAt: string; status: GrantStatus;
  confirmedBy?: string; revokedBy?: string; revokedAt?: string;
}
export type Decision = "allow" | "delegate" | "queue" | "deny";
export type RequestStatus = "allowed" | "denied" | "pending-manager" | "pending-delegate" | "approved" | "rejected";
export interface CallRequest {
  id: string; agent: string; server: string; tool: string; args: unknown; reason: string; createdAt: string;
  decision: Decision; why: string; status: RequestStatus; grantId?: string; decider?: string;
  decidedBy?: string; decidedAt?: string;
}

const ID_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const checkId = (kind: string, id: string) => { if (!ID_RE.test(id)) throw new Error(`invalid ${kind} id '${id}'`); };

export class GovernanceHub {
  private readonly audit: AuditLog;
  constructor(private readonly dir: string, private readonly now: () => Date = () => new Date()) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    this.audit = new AuditLog(join(dir, "audit.jsonl"));
  }

  // ---------- storage ----------
  private read<T>(name: string, empty: T): T {
    const f = join(this.dir, name); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) as T : empty;
  }
  private write(name: string, v: unknown) { writeFileSync(join(this.dir, name), JSON.stringify(v, null, 2)); }
  registry(): Registry { return this.read<Registry>("registry.json", { version: 1, settings: { fourEyesGrants: false }, managers: [], agents: [], servers: [] }); }
  grants(): Grant[] { return this.read<Grant[]>("grants.json", []); }
  requests(): CallRequest[] { return this.read<CallRequest[]>("requests.json", []); }
  verifyLog() { return this.audit.verify(); }

  // ---------- identity ----------
  /** Resolve an OS user to an authorized manager – or refuse. */
  manager(osUser: string): ManagerDef {
    const m = this.registry().managers.find(x => x.osUser.toLowerCase() === osUser.toLowerCase());
    if (!m) { this.audit.append(osUser, "refused:not-a-manager", {}); throw new Error(`'${osUser}' is not an authorized manager`); }
    return m;
  }

  /** First manager only; afterwards managers are added by managers. */
  init(osUser: string, name: string, fourEyesGrants = false): ManagerDef {
    const r = this.registry();
    if (r.managers.length) throw new Error("already initialised – add managers with addManager");
    const m = { id: osUser.toLowerCase(), name, osUser };
    checkId("manager", m.id);
    r.managers.push(m); r.settings.fourEyesGrants = fourEyesGrants; this.write("registry.json", r);
    this.audit.append(osUser, "init", { manager: m, fourEyesGrants });
    return m;
  }

  // ---------- registry changes (managers only) ----------
  addManager(actor: string, m: ManagerDef) { const by = this.manager(actor); checkId("manager", m.id);
    const r = this.registry(); if (r.managers.some(x => x.id === m.id)) throw new Error(`manager ${m.id} exists`);
    r.managers.push(m); this.write("registry.json", r); this.audit.append(by.id, "manager:add", m); }
  registerAgent(actor: string, a: AgentDef) { const by = this.manager(actor); checkId("agent", a.id);
    const r = this.registry(); r.agents = r.agents.filter(x => x.id !== a.id).concat(a);
    this.write("registry.json", r); this.audit.append(by.id, "agent:register", a); }
  registerServer(actor: string, s: ServerDef) { const by = this.manager(actor); checkId("server", s.id);
    s.tools.forEach(t => checkId("tool", t.name));
    const r = this.registry(); r.servers = r.servers.filter(x => x.id !== s.id).concat(s);
    this.write("registry.json", r); this.audit.append(by.id, "server:register", s); }

  // ---------- grants ----------
  grant(actor: string, g: { agent: string; server: string; tool: string; decider?: string; reason: string; days: number }): Grant {
    const by = this.manager(actor); const r = this.registry();
    if (!r.agents.some(a => a.id === g.agent)) throw new Error(`unknown agent ${g.agent}`);
    const srv = r.servers.find(s => s.id === g.server); if (!srv) throw new Error(`unknown server ${g.server}`);
    if (g.tool !== "*" && !srv.tools.some(t => t.name === g.tool)) throw new Error(`unknown tool ${g.tool} on ${g.server}`);
    if (g.decider && !r.agents.some(a => a.id === g.decider)) throw new Error(`unknown decider ${g.decider}`);
    if (!g.reason) throw new Error("reason required");
    if (!(g.days > 0 && g.days <= 366)) throw new Error("validity must be 1–366 days");
    const t = this.now();
    const grant: Grant = { id: randomUUID(), agent: g.agent, server: g.server, tool: g.tool, ...(g.decider ? { decider: g.decider } : {}),
      reason: g.reason, grantedBy: by.id, grantedAt: t.toISOString(),
      expiresAt: new Date(t.getTime() + g.days * 86400000).toISOString(),
      status: r.settings.fourEyesGrants ? "pending-confirmation" : "active" };
    this.write("grants.json", [...this.grants(), grant]); this.audit.append(by.id, "grant:create", grant);
    return grant;
  }
  confirm(actor: string, grantId: string): Grant {
    const by = this.manager(actor); const all = this.grants(); const g = all.find(x => x.id === grantId);
    if (!g || g.status !== "pending-confirmation") throw new Error("no grant waiting for confirmation");
    if (g.grantedBy === by.id) { this.audit.append(by.id, "refused:four-eyes", { grantId }); throw new Error("four-eyes: a second manager must confirm"); }
    g.status = "active"; g.confirmedBy = by.id; this.write("grants.json", all); this.audit.append(by.id, "grant:confirm", { grantId });
    return g;
  }
  revoke(actor: string, grantId: string): Grant {
    const by = this.manager(actor); const all = this.grants(); const g = all.find(x => x.id === grantId);
    if (!g || g.status === "revoked") throw new Error("grant not found or already revoked");
    g.status = "revoked"; g.revokedBy = by.id; g.revokedAt = this.now().toISOString();
    this.write("grants.json", all); this.audit.append(by.id, "grant:revoke", { grantId });
    return g;
  }
  /** Emergency stop: revoke every grant of one agent. */
  revokeAgent(actor: string, agent: string): number {
    const by = this.manager(actor); const all = this.grants(); let n = 0;
    for (const g of all) if (g.agent === agent && g.status !== "revoked") { g.status = "revoked"; g.revokedBy = by.id; g.revokedAt = this.now().toISOString(); n++; }
    this.write("grants.json", all); this.audit.append(by.id, "agent:revoke-all", { agent, revoked: n });
    return n;
  }
  private activeGrant(agent: string, server: string, tool: string): Grant | undefined {
    const t = this.now().toISOString();
    return this.grants().find(g => g.status === "active" && g.agent === agent && g.server === server
      && (g.tool === tool || g.tool === "*") && g.expiresAt > t);
  }

  // ---------- decision rule ----------
  evaluate(agent: string, server: string, tool: string): { decision: Decision; why: string; grant?: Grant } {
    const r = this.registry();
    if (!r.agents.some(a => a.id === agent)) return { decision: "deny", why: "unknown agent" };
    const srv = r.servers.find(s => s.id === server); if (!srv) return { decision: "deny", why: "unknown server" };
    const def = srv.tools.find(t => t.name === tool); if (!def) return { decision: "deny", why: "unknown tool" };
    const g = this.activeGrant(agent, server, tool);
    if (!g) return { decision: "queue", why: "outside granted scope – manager decision" };
    if (!def.reversible) return { decision: "queue", why: "irreversible action – manager decision", grant: g };
    if (g.decider) return { decision: "delegate", why: `within scope – decision delegated to ${g.decider}`, grant: g };
    return { decision: "allow", why: "within granted scope", grant: g };
  }

  /** An agent asks to call a tool. Returns the logged request with its decision. */
  request(agent: string, server: string, tool: string, args: unknown, reason: string): CallRequest {
    const e = this.evaluate(agent, server, tool);
    const status: RequestStatus = e.decision === "allow" ? "allowed" : e.decision === "deny" ? "denied"
      : e.decision === "delegate" ? "pending-delegate" : "pending-manager";
    const req: CallRequest = { id: randomUUID(), agent, server, tool, args, reason, createdAt: this.now().toISOString(),
      decision: e.decision, why: e.why, status, ...(e.grant ? { grantId: e.grant.id } : {}),
      ...(e.decision === "delegate" ? { decider: e.grant!.decider } : {}) };
    this.write("requests.json", [...this.requests(), req]);
    this.audit.append(agent, `request:${e.decision}`, { id: req.id, server, tool, why: e.why });
    return req;
  }

  private settle(id: string, expect: RequestStatus, by: string, approve: boolean, action: string): CallRequest {
    const all = this.requests(); const q = all.find(x => x.id === id);
    if (!q || q.status !== expect) throw new Error(`request is not ${expect}`);
    q.status = approve ? "approved" : "rejected"; q.decidedBy = by; q.decidedAt = this.now().toISOString();
    this.write("requests.json", all); this.audit.append(by, `${action}:${q.status}`, { id, agent: q.agent, tool: q.tool });
    return q;
  }
  /** Manager decision on a queued request. */
  decideAsManager(actor: string, id: string, approve: boolean): CallRequest {
    return this.settle(id, "pending-manager", this.manager(actor).id, approve, "manager");
  }
  /** Delegated decision by an agent – only for requests delegated to it, and only within its own active scope. */
  decideAsAgent(agent: string, id: string, approve: boolean): CallRequest {
    const q = this.requests().find(x => x.id === id);
    if (!q || q.decider !== agent) { this.audit.append(agent, "refused:not-the-decider", { id }); throw new Error("not delegated to this agent"); }
    if (approve && !this.activeGrant(agent, q.server, q.tool)) {
      this.audit.append(agent, "refused:decider-out-of-scope", { id });
      throw new Error("decider has no active grant for this tool – manager decision required");
    }
    return this.settle(id, "pending-delegate", agent, approve, "delegate");
  }

  // ---------- inventory ----------
  inventory() {
    const r = this.registry(); const t = this.now().toISOString();
    return { generatedAt: t, managers: r.managers.map(m => ({ id: m.id, name: m.name })), agents: r.agents, servers: r.servers,
      activeGrants: this.grants().filter(g => g.status === "active" && g.expiresAt > t) };
  }
  /** CycloneDX 1.6 view of the inventory: agents and MCP servers as services. */
  cyclonedx() {
    const inv = this.inventory();
    const prop = (name: string, value: string) => ({ name: `openstatera:${name}`, value });
    return {
      bomFormat: "CycloneDX", specVersion: "1.6", serialNumber: `urn:uuid:${randomUUID()}`, version: 1,
      metadata: { timestamp: inv.generatedAt, properties: [prop("kind", "ai-inventory")] },
      services: [
        ...inv.agents.map(a => ({ "bom-ref": `agent:${a.id}`, name: a.name, description: a.purpose,
          properties: [prop("kind", a.kind), prop("risk-class", a.riskClass), prop("owner", a.owner)] })),
        ...inv.servers.map(s => ({ "bom-ref": `mcp:${s.id}`, name: s.name, description: s.purpose,
          properties: [prop("kind", "mcp-server"), prop("risk-class", s.riskClass), prop("owner", s.owner),
            ...s.tools.map(t => prop(`tool:${t.name}`, `${t.reversible ? "reversible" : "irreversible"}${t.personalData ? ",personal-data" : ""}`))] }))
      ]
    };
  }
}
