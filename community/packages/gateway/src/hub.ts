// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Governance hub (default architecture for local governance, see docs/architecture.md):
 * - registry of agents and MCP servers = AI inventory,
 * - authorized managers (identified by their OS user), the only ones who may change registry or grants,
 * - grants per agent / server / tool with expiry, optional four-eyes confirmation, revocation,
 * - decision rule per call: deny (unknown) | queue (outside scope or irreversible) | delegate | allow,
 * - untrusted content never triggers an action by itself: once an agent has read some, a manager decides its actions,
 * - every change and decision goes to the hash-chained audit log.
 * Governed agents are never the enforcement point for themselves.
 */
import { createHash, randomBytes, randomUUID, timingSafeEqual, type KeyObject } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { AuditLog } from "./audit.js";
import { DirLock, readWhole, writeWhole } from "./lock.js";
import { changePasscode, createApprover, signText, unlockApprover, verifyText, type ApproverFile } from "./passcode.js";

export interface ToolDef {
  name: string; description?: string; reversible: boolean; personalData: boolean;
  /** Can return text written by outsiders (web pages, incoming mail, uploads). Undeclared counts as no; check() reports it. */
  untrustedContent?: boolean;
  /** Changes something or sends data out. Undeclared counts as yes. */
  sideEffects?: boolean;
}
/** First untrusted content an agent received since a manager last cleared it. */
export interface Exposure { agent: string; server: string; tool: string; request: string; since: string; }
export interface ServerDef { id: string; name: string; purpose: string; owner: string; riskClass: string; tools: ToolDef[]; }
export interface AgentDef { id: string; name: string; purpose: string; owner: string; kind: "agent" | "workflow" | "assistant"; riskClass: string; }
export interface ManagerDef { id: string; name: string; osUser: string; }
export interface Registry {
  version: 1; settings: { fourEyesGrants: boolean };
  managers: ManagerDef[]; agents: AgentDef[]; servers: ServerDef[];
  retired?: { type: "agent" | "server"; id: string; name: string; retiredAt: string; retiredBy: string }[];
  /** Signature over the rest of the registry, once an approval passcode is set. */
  sig?: string;
}
export interface EvidenceRecord { system: string; file: string; sha256: string; source: string; run: string;
  observations: number; findings: number; satisfied: number; notSatisfied: number; }
export type GrantStatus = "pending-confirmation" | "active" | "revoked";
export interface Grant {
  id: string; agent: string; server: string; tool: string; decider?: string; reason: string;
  grantedBy: string; grantedAt: string; expiresAt: string; status: GrantStatus;
  confirmedBy?: string; revokedBy?: string; revokedAt?: string; sig?: string;
}
export type Decision = "allow" | "delegate" | "queue" | "deny";
export type RequestStatus = "allowed" | "denied" | "pending-manager" | "pending-delegate" | "approved" | "rejected"
  | "executing" | "executed" | "failed" | "expired";
export interface CallRequest {
  id: string; agent: string; server: string; tool: string; args: unknown; reason: string; createdAt: string;
  decision: Decision; why: string; status: RequestStatus; grantId?: string; decider?: string;
  decidedBy?: string; decidedAt?: string; executedAt?: string; error?: string; sig?: string;
}

const ID_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
/** MCP servers choose their tool names freely (getUser, create_issue, a/b), so only the characters are checked. */
const TOOL_RE = /^[A-Za-z0-9_][A-Za-z0-9_./-]{0,127}$/;
const grantText = (g: Grant) => JSON.stringify(["grant", g.id, g.agent, g.server, g.tool, g.decider ?? "", g.reason, g.grantedBy, g.grantedAt, g.expiresAt]);
const approvalText = (q: CallRequest) => JSON.stringify(["approval", q.id, q.agent, q.server, q.tool, q.args, q.decidedBy, q.decidedAt]);
const registryText = ({ sig: _, ...r }: Registry) => JSON.stringify(["registry", r]);
/** Every method that writes: runs under the lock of the data folder. */
const WRITERS = ["manager", "init", "setPasscode", "addManager", "registerAgent", "registerServer", "setToolAsks", "recordEvidence", "deregisterAgent",
  "deregisterServer", "grant", "confirm", "revoke", "revokeAgent", "request", "decideAsManager", "decideAsAgent", "issueToken",
  "revokeToken", "clearUntrusted", "agentForToken", "startExecution", "finishExecution", "note"] as const;
const checkId = (kind: string, id: string) => {
  if (typeof id !== "string" || !ID_RE.test(id) || id.includes("__")) throw new Error(`invalid ${kind} id '${id}'`); };
export const RISK_CLASSES = ["minimal", "limited", "high"] as const;
export const AGENT_KINDS = ["agent", "workflow", "assistant"] as const;
const need = (kind: string, o: object, keys: string[]) => {
  for (const k of keys) { const v = (o as Record<string, unknown>)[k];
    if (typeof v !== "string" || !v.trim()) throw new Error(`${kind}: '${k}' is required`); } };
const checkRisk = (kind: string, rc: string) => {
  if (rc === "prohibited") throw new Error(`${kind}: prohibited AI practices (AI Act Art. 5) cannot be registered`);
  if (!(RISK_CLASSES as readonly string[]).includes(rc)) throw new Error(`${kind}: riskClass must be one of ${RISK_CLASSES.join(", ")}`); };
function validateAgent(a: AgentDef) {
  checkId("agent", a.id); need("agent", a, ["name", "purpose", "owner", "kind", "riskClass"]);
  if (!(AGENT_KINDS as readonly string[]).includes(a.kind)) throw new Error(`agent: kind must be one of ${AGENT_KINDS.join(", ")}`);
  checkRisk("agent", a.riskClass);
}
function validateServer(s: ServerDef) {
  checkId("server", s.id); need("server", s, ["name", "purpose", "owner", "riskClass"]); checkRisk("server", s.riskClass);
  if (!Array.isArray(s.tools) || !s.tools.length) throw new Error("server: at least one tool is required");
  const seen = new Set<string>();
  for (const t of s.tools) {
    if (typeof t.name !== "string" || !TOOL_RE.test(t.name)) throw new Error(`invalid tool id '${t.name}'`);
    if (seen.has(t.name)) throw new Error(`server: duplicate tool '${t.name}'`); seen.add(t.name);
    if (typeof t.reversible !== "boolean" || typeof t.personalData !== "boolean")
      throw new Error(`tool ${t.name}: 'reversible' and 'personalData' must be true or false`);
    for (const k of ["untrustedContent", "sideEffects"] as const)
      if (t[k] !== undefined && typeof t[k] !== "boolean") throw new Error(`tool ${t.name}: '${k}' must be true or false`);
  }
}

export class GovernanceHub {
  private readonly audit: AuditLog;
  private publicKey?: string;
  private signer?: KeyObject;
  constructor(private readonly dir: string, private readonly now: () => Date = () => new Date()) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true, mode: 0o700 });
    this.audit = new AuditLog(join(dir, "audit.jsonl"));
    const lock = new DirLock(dir), self = this as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const name of WRITERS) { const fn = self[name]; self[name] = (...a) => lock.run(() => fn.apply(this, a)); }
    this.passcodeSet();
  }

  // ---------- approval passcode ----------
  private approver(): ApproverFile | undefined { return this.read<ApproverFile | undefined>("approver.json", undefined); }
  /** Is a passcode set? The key seen first is kept for the life of this process, so swapping the file does not help. */
  passcodeSet(): boolean { this.publicKey ??= this.approver()?.publicKey; return this.publicKey !== undefined; }
  /** Unlock manager actions in this process. */
  unlock(passcode: string) {
    const f = this.approver(); if (!f) throw new Error("no approval passcode is set");
    if (this.publicKey && f.publicKey !== this.publicKey) throw new Error("the approval key was replaced");
    this.signer = unlockApprover(f, passcode); this.publicKey = f.publicKey;
  }
  /**
   * Set the first passcode, or change it (the hub must be unlocked with the old one). The first time, the current
   * inventory and active grants are signed as they are; approvals still waiting for execution must be given again.
   */
  setPasscode(actor: string, passcode: string, old?: string) {
    const by = this.manager(actor); const f = this.approver();
    if (f) { this.write("approver.json", changePasscode(f, old ?? "", passcode)); this.audit.append(by.id, "passcode:change", {}); return; }
    const created = createApprover(passcode); this.write("approver.json", created); this.unlock(passcode);
    this.write("registry.json", this.registry());
    this.write("grants.json", this.grants().map(g => g.status === "active" ? this.signGrant(g) : g));
    this.audit.append(by.id, "passcode:set", {});
  }
  private valid(text: string, sig?: string) { return !this.passcodeSet() || verifyText(this.publicKey!, text, sig); }
  private signGrant(g: Grant): Grant { if (this.signer) g.sig = signText(this.signer, grantText(g)); return g; }

  // ---------- storage ----------
  private read<T>(name: string, empty: T): T {
    const f = join(this.dir, name); return existsSync(f) ? JSON.parse(readWhole(f)) as T : empty;
  }
  private write(name: string, v: unknown) {
    if (name === "registry.json" && this.signer) v = { ...v as Registry, sig: signText(this.signer, registryText(v as Registry)) };
    writeWhole(join(this.dir, name), JSON.stringify(v, null, 2));
  }
  registry(): Registry { return this.read<Registry>("registry.json", { version: 1, settings: { fourEyesGrants: false }, managers: [], agents: [], servers: [] }); }
  grants(): Grant[] { return this.read<Grant[]>("grants.json", []); }
  requests(): CallRequest[] { return this.read<CallRequest[]>("requests.json", []); }
  verifyLog() { return this.audit.verify(); }

  // ---------- identity ----------
  /** Resolve an OS user to an authorized manager – or refuse. */
  manager(osUser: string): ManagerDef {
    const m = this.registry().managers.find(x => x.osUser.toLowerCase() === osUser.toLowerCase());
    if (!m) { this.audit.append(osUser, "refused:not-a-manager", {}); throw new Error(`'${osUser}' is not an authorized manager`); }
    if (this.passcodeSet() && !this.signer) { this.audit.append(osUser, "refused:passcode-required", {}); throw new Error("approval passcode required"); }
    if (!this.valid(registryText(this.registry()), this.registry().sig)) throw new Error("the inventory was changed outside OpenStatera");
    return m;
  }

  /** First manager only; afterwards managers are added by managers. */
  init(osUser: string, name: string, fourEyesGrants = false): ManagerDef {
    const r = this.registry();
    if (r.managers.length) throw new Error("already initialised – add managers with addManager");
    const m = { id: osUser.toLowerCase().replace(/[^a-z0-9.-]+/g, "-").replace(/^[^a-z0-9]+/, "").slice(0, 64) || "manager", name, osUser };
    checkId("manager", m.id);
    r.managers.push(m); r.settings.fourEyesGrants = fourEyesGrants; this.write("registry.json", r);
    this.audit.append(osUser, "init", { manager: m, fourEyesGrants });
    return m;
  }

  // ---------- registry changes (managers only) ----------
  addManager(actor: string, m: ManagerDef) { const by = this.manager(actor); checkId("manager", m.id);
    const r = this.registry(); if (r.managers.some(x => x.id === m.id)) throw new Error(`manager ${m.id} exists`);
    r.managers.push(m); this.write("registry.json", r); this.audit.append(by.id, "manager:add", m); }
  registerAgent(actor: string, a: AgentDef) { const by = this.manager(actor); validateAgent(a);
    const r = this.registry(); const before = r.agents.find(x => x.id === a.id);
    r.agents = r.agents.filter(x => x.id !== a.id).concat(a);
    this.write("registry.json", r);
    if (before) this.audit.append(by.id, "agent:update", { id: a.id, before, after: a });
    else this.audit.append(by.id, "agent:register", a); }
  registerServer(actor: string, s: ServerDef) { const by = this.manager(actor); validateServer(s);
    const r = this.registry(); const before = r.servers.find(x => x.id === s.id);
    r.servers = r.servers.filter(x => x.id !== s.id).concat(s);
    this.write("registry.json", r);
    if (!before) { this.audit.append(by.id, "server:register", s); return; }
    this.audit.append(by.id, "server:update", { id: s.id, before, after: s });
    // grants for tools that no longer exist become invalid
    const gone = before.tools.map(t => t.name).filter(n => !s.tools.some(t => t.name === n));
    if (gone.length) this.revokeWhere(by.id, g => g.server === s.id && gone.includes(g.tool), "grant:revoke-orphan", { server: s.id, tools: gone });
  }
  /** Manager's choice per tool: ask a person every time, or run it within the grant. */
  setToolAsks(actor: string, server: string, tool: string, ask: boolean) {
    this.manager(actor); const s = this.registry().servers.find(x => x.id === server);
    if (!s?.tools.some(t => t.name === tool)) throw new Error(`unknown tool ${tool} on ${server}`);
    this.registerServer(actor, { ...s, tools: s.tools.map(t => t.name === tool ? { ...t, reversible: !ask } : t) });
  }
  /**
   * Record imported test evidence (OSCAL Assessment Results from openstatera-evidence) for a system
   * in the inventory. The file stays where it is; its SHA-256 and the counts go to the audit log.
   */
  recordEvidence(actor: string, e: EvidenceRecord) { const by = this.manager(actor); const r = this.registry();
    if (!r.agents.some(x => x.id === e.system) && !r.servers.some(x => x.id === e.system))
      throw new Error(`unknown system ${e.system} – register it in the inventory first`);
    if (!/^[0-9a-f]{64}$/.test(e.sha256)) throw new Error("sha256 of the evidence file required");
    this.audit.append(by.id, "evidence:import", e); }
  /** Decommission an agent: removed from the inventory, all its grants and delegations revoked, kept in history. */
  deregisterAgent(actor: string, id: string): number { const by = this.manager(actor); const r = this.registry();
    const a = r.agents.find(x => x.id === id); if (!a) throw new Error(`unknown agent ${id}`);
    r.agents = r.agents.filter(x => x.id !== id);
    (r.retired ??= []).push({ type: "agent", id, name: a.name, retiredAt: this.now().toISOString(), retiredBy: by.id });
    this.write("registry.json", r); this.audit.append(by.id, "agent:deregister", a);
    const tk = this.tokens(); if (tk.some(t => t.agent === id)) { this.write("tokens.json", tk.filter(t => t.agent !== id)); this.audit.append(by.id, "token:revoke", { agent: id }); }
    return this.revokeWhere(by.id, g => g.agent === id || g.decider === id, "grant:revoke-orphan", { agent: id });
  }
  /** Decommission an MCP server: removed from the inventory, all grants on it revoked, kept in history. */
  deregisterServer(actor: string, id: string): number { const by = this.manager(actor); const r = this.registry();
    const s = r.servers.find(x => x.id === id); if (!s) throw new Error(`unknown server ${id}`);
    r.servers = r.servers.filter(x => x.id !== id);
    (r.retired ??= []).push({ type: "server", id, name: s.name, retiredAt: this.now().toISOString(), retiredBy: by.id });
    this.write("registry.json", r); this.audit.append(by.id, "server:deregister", s);
    return this.revokeWhere(by.id, g => g.server === id, "grant:revoke-orphan", { server: id });
  }
  private revokeWhere(by: string, pick: (g: Grant) => boolean, action: string, detail: object): number {
    const all = this.grants(); const ids: string[] = [];
    for (const g of all) if (g.status !== "revoked" && pick(g)) { g.status = "revoked"; delete g.sig; g.revokedBy = by; g.revokedAt = this.now().toISOString(); ids.push(g.id); }
    if (ids.length) { this.write("grants.json", all); this.audit.append(by, action, { ...detail, grants: ids }); }
    return ids.length;
  }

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
    if (grant.status === "active") this.signGrant(grant);
    this.write("grants.json", [...this.grants(), grant]); this.audit.append(by.id, "grant:create", grant);
    return grant;
  }
  confirm(actor: string, grantId: string): Grant {
    const by = this.manager(actor); const all = this.grants(); const g = all.find(x => x.id === grantId);
    if (!g || g.status !== "pending-confirmation") throw new Error("no grant waiting for confirmation");
    if (g.grantedBy === by.id) { this.audit.append(by.id, "refused:four-eyes", { grantId }); throw new Error("four-eyes: a second manager must confirm"); }
    g.status = "active"; g.confirmedBy = by.id; this.signGrant(g); this.write("grants.json", all); this.audit.append(by.id, "grant:confirm", { grantId });
    return g;
  }
  revoke(actor: string, grantId: string): Grant {
    const by = this.manager(actor); const all = this.grants(); const g = all.find(x => x.id === grantId);
    if (!g || g.status === "revoked") throw new Error("grant not found or already revoked");
    g.status = "revoked"; delete g.sig; g.revokedBy = by.id; g.revokedAt = this.now().toISOString();
    this.write("grants.json", all); this.audit.append(by.id, "grant:revoke", { grantId });
    return g;
  }
  /** Emergency stop: revoke every grant of one agent. */
  revokeAgent(actor: string, agent: string): number {
    const by = this.manager(actor); const all = this.grants(); let n = 0;
    for (const g of all) if (g.agent === agent && g.status !== "revoked") { g.status = "revoked"; delete g.sig; g.revokedBy = by.id; g.revokedAt = this.now().toISOString(); n++; }
    this.write("grants.json", all); this.audit.append(by.id, "agent:revoke-all", { agent, revoked: n });
    return n;
  }
  private activeGrant(agent: string, server: string, tool: string): Grant | undefined {
    const t = this.now().toISOString();
    return this.grants().find(g => g.status === "active" && g.agent === agent && g.server === server
      && (g.tool === tool || g.tool === "*") && g.expiresAt > t && this.valid(grantText(g), g.sig));
  }

  // ---------- untrusted content ----------
  private exposures(): Exposure[] { return this.read<Exposure[]>("untrusted.json", []); }
  /** Set once the agent has run a tool that returns untrusted content; stays until a manager clears it. */
  exposure(agent: string): Exposure | undefined { return this.exposures().find(x => x.agent === agent); }
  /** Manager confirms that the agent starts again without the untrusted content (new session, clean memory). */
  clearUntrusted(actor: string, agent: string): boolean {
    const by = this.manager(actor); const all = this.exposures(); const was = all.find(x => x.agent === agent);
    if (!was) return false;
    this.write("untrusted.json", all.filter(x => x !== was)); this.audit.append(by.id, "untrusted:clear", was); return true;
  }
  /** Why this agent may not run this tool without a person right now, or undefined. */
  private untrustedHold(agent: string, tool: ToolDef | undefined): string | undefined {
    const x = tool?.sideEffects === false ? undefined : this.exposure(agent);
    return x && `${agent} has read untrusted content (${x.server}/${x.tool}) – manager decision`;
  }
  private toolDef(server: string, tool: string) { return this.registry().servers.find(s => s.id === server)?.tools.find(t => t.name === tool); }

  // ---------- decision rule ----------
  evaluate(agent: string, server: string, tool: string): { decision: Decision; why: string; grant?: Grant } {
    const r = this.registry();
    if (!this.valid(registryText(r), r.sig)) return { decision: "deny", why: "the inventory was changed outside OpenStatera" };
    if (!r.agents.some(a => a.id === agent)) return { decision: "deny", why: "unknown agent" };
    const srv = r.servers.find(s => s.id === server); if (!srv) return { decision: "deny", why: "unknown server" };
    const def = srv.tools.find(t => t.name === tool); if (!def) return { decision: "deny", why: "unknown tool" };
    const g = this.activeGrant(agent, server, tool);
    if (!g) return { decision: "queue", why: "outside granted scope – manager decision" };
    if (!def.reversible) return { decision: "queue", why: "irreversible action – manager decision", grant: g };
    const hold = this.untrustedHold(agent, def);
    if (hold) return { decision: "queue", why: hold, grant: g };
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
    if (approve && this.signer) q.sig = signText(this.signer, approvalText(q));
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
    const hold = approve && q.status === "pending-delegate" && this.untrustedHold(agent, this.toolDef(q.server, q.tool));
    if (hold) { // the decider itself may be steered by what it read: hand the decision to a person
      const all = this.requests(); const r = all.find(x => x.id === id)!;
      r.status = "pending-manager"; r.decision = "queue"; r.why = `decider ${hold}`; delete r.decider;
      this.write("requests.json", all); this.audit.append(agent, "refused:decider-untrusted", { id });
      throw new Error(`decider ${hold}`);
    }
    return this.settle(id, "pending-delegate", agent, approve, "delegate");
  }

  // ---------- agent tokens (identity for HTTP transport) ----------
  /** Issue a new access token for an agent. Returned once; only its SHA-256 is stored. Replaces an older token. */
  issueToken(actor: string, agent: string): string {
    const by = this.manager(actor);
    if (!this.registry().agents.some(a => a.id === agent)) throw new Error(`unknown agent ${agent}`);
    const token = `ost_${agent}_${randomBytes(24).toString("base64url")}`;
    const all = this.tokens().filter(t => t.agent !== agent);
    all.push({ agent, sha256: sha(token), issuedBy: by.id, issuedAt: this.now().toISOString() });
    this.write("tokens.json", all); this.audit.append(by.id, "token:issue", { agent });
    return token;
  }
  revokeToken(actor: string, agent: string): boolean {
    const by = this.manager(actor); const all = this.tokens(); const n = all.filter(t => t.agent !== agent);
    if (n.length === all.length) return false;
    this.write("tokens.json", n); this.audit.append(by.id, "token:revoke", { agent }); return true;
  }
  /** The agent a presented token belongs to, or undefined. Constant-time comparison; refusals are audited. */
  agentForToken(token: string): string | undefined {
    const h = Buffer.from(sha(token), "hex");
    const hit = this.tokens().find(t => { const b = Buffer.from(t.sha256, "hex"); return b.length === h.length && timingSafeEqual(b, h); });
    if (!hit || !this.registry().agents.some(a => a.id === hit.agent)) { this.audit.append("gateway", "refused:bad-token", {}); return undefined; }
    return hit.agent;
  }
  private tokens(): { agent: string; sha256: string; issuedBy: string; issuedAt: string }[] { return this.read("tokens.json", []); }

  // ---------- execution (one shot) ----------
  /** Hours an approval stays executable. Afterwards the agent has to ask again. */
  static readonly APPROVAL_VALID_HOURS = 24;
  /**
   * The enforcement point (proxy) claims a request for execution. Only the requesting agent,
   * only allowed or approved requests, only once, and approvals only within APPROVAL_VALID_HOURS.
   */
  startExecution(agent: string, id: string): CallRequest {
    const all = this.requests(); const q = all.find(x => x.id === id);
    if (!q || q.agent !== agent) { this.audit.append(agent, "refused:not-your-request", { id }); throw new Error("request not found for this agent"); }
    if (this.passcodeSet() && !this.genuine(q)) {
      this.audit.append(agent, "refused:not-genuine", { id, status: q.status });
      throw new Error("this approval was not given by a person with the passcode – ask again");
    }
    if (q.status === "approved") {
      const age = this.now().getTime() - new Date(q.decidedAt!).getTime();
      if (age > GovernanceHub.APPROVAL_VALID_HOURS * 3600000) {
        q.status = "expired"; this.write("requests.json", all); this.audit.append(agent, "refused:approval-expired", { id });
        throw new Error("approval expired – ask again");
      }
    } else if (q.status !== "allowed") {
      this.audit.append(agent, "refused:not-executable", { id, status: q.status });
      throw new Error(`request is ${q.status} – not executable`);
    }
    const tool = this.toolDef(q.server, q.tool);
    // Decided before the agent read untrusted content, and not by a person: decide again. Managers' approvals have no decider.
    const hold = q.status === "allowed" || q.decider ? this.untrustedHold(agent, tool) : undefined;
    if (hold) { this.audit.append(agent, "refused:untrusted-content", { id }); throw new Error(`${hold} – ask again`); }
    // Before the call, not after it: an error or a crash must not let content through unnoticed.
    if (tool?.untrustedContent && !this.exposure(agent)) {
      const x: Exposure = { agent, server: q.server, tool: q.tool, request: id, since: this.now().toISOString() };
      this.write("untrusted.json", [...this.exposures(), x]); this.audit.append(agent, "untrusted:read", x);
    }
    q.status = "executing"; delete q.sig; this.write("requests.json", all); this.audit.append(agent, "execute:start", { id, server: q.server, tool: q.tool });
    return q;
  }
  /** With a passcode, a status in requests.json is not enough: approvals need a signature, the rest must still follow from the rules. */
  private genuine(q: CallRequest): boolean {
    if (q.status !== "approved" && q.status !== "allowed") return true; // refused by the status check anyway
    const now = this.evaluate(q.agent, q.server, q.tool);
    if (q.status === "allowed") return now.decision === "allow";
    if (this.valid(approvalText(q), q.sig)) return now.decision !== "deny";
    return now.decision === "delegate" && now.grant?.decider === q.decidedBy && !!this.activeGrant(q.decidedBy!, q.server, q.tool);
  }
  finishExecution(id: string, ok: boolean, error?: string): CallRequest {
    const all = this.requests(); const q = all.find(x => x.id === id);
    if (!q || q.status !== "executing") throw new Error("request is not executing");
    q.status = ok ? "executed" : "failed"; q.executedAt = this.now().toISOString(); if (error) q.error = error;
    this.write("requests.json", all); this.audit.append("gateway", `execute:${q.status}`, { id, ...(error ? { error } : {}) });
    return q;
  }
  get(id: string): CallRequest | undefined { return this.requests().find(x => x.id === id); }
  /** Record an observation of the enforcement point (e.g. drift between registry and a real server). */
  note(actor: string, action: string, detail: unknown) { this.audit.append(actor, action, detail); }

  // ---------- inventory ----------
  /** Completeness and hygiene check of the inventory. level: error (must fix) | warning (review) | info. */
  check(): { ok: boolean; findings: { level: "error" | "warning" | "info"; what: string }[] } {
    const r = this.registry(); const now = this.now(); const t = now.toISOString();
    const soon = new Date(now.getTime() + 7 * 86400000).toISOString();
    const f: { level: "error" | "warning" | "info"; what: string }[] = [];
    const add = (level: "error" | "warning" | "info", what: string) => f.push({ level, what });
    if (!r.managers.length) add("error", "no manager – run init");
    if (r.managers.length && !this.passcodeSet()) add("warning", "no approval passcode – any program running as a manager's OS user, including an agent with a shell, can approve requests (set one: openstatera-govern passcode)");
    if (!this.valid(registryText(r), r.sig)) add("error", "the inventory was changed outside OpenStatera");
    if (r.settings.fourEyesGrants && r.managers.length < 2) add("error", "four-eyes is on but there is only one manager");
    const ids = new Set(r.managers.map(m => m.id));
    for (const a of r.agents) {
      if (!ids.has(a.owner)) add("warning", `agent ${a.id}: owner '${a.owner}' is not a manager`);
      if (a.riskClass === "high") add("warning", `agent ${a.id}: high risk – needs a documented assessment before use`);
    }
    for (const s of r.servers) {
      if (!ids.has(s.owner)) add("warning", `server ${s.id}: owner '${s.owner}' is not a manager`);
      if (s.riskClass === "high") add("warning", `server ${s.id}: high risk – needs a documented assessment before use`);
      const pd = s.tools.filter(x => x.personalData).map(x => x.name);
      if (pd.length) add("info", `server ${s.id}: tools with personal data: ${pd.join(", ")}`);
      const open = s.tools.filter(x => x.untrustedContent === undefined).map(x => x.name);
      if (open.length) add("warning", `server ${s.id}: 'untrustedContent' not declared, treated as trusted: ${open.join(", ")}`);
    }
    const active = this.grants().filter(g => g.status === "active" && g.expiresAt > t);
    for (const g of active) {
      const srv = r.servers.find(s => s.id === g.server);
      if (!r.agents.some(a => a.id === g.agent) || !srv || (g.tool !== "*" && !srv.tools.some(x => x.name === g.tool)))
        add("error", `grant ${g.id}: refers to something not in the inventory`);
      if (g.expiresAt < soon) add("info", `grant ${g.id} (${g.agent} → ${g.server}/${g.tool}) expires ${g.expiresAt.slice(0, 10)}`);
      if (g.tool === "*") add("info", `grant ${g.id}: wildcard on ${g.server} for ${g.agent}`);
    }
    for (const a of r.agents) if (!active.some(g => g.agent === a.id)) add("info", `agent ${a.id}: no active grant (cannot do anything)`);
    for (const x of this.exposures()) add("info", `agent ${x.agent}: has read untrusted content (${x.server}/${x.tool}) since ${x.since} – its actions need a manager`);
    const pending = this.requests().filter(q => (q.status === "pending-manager" || q.status === "pending-delegate")
      && now.getTime() - new Date(q.createdAt).getTime() > 86400000);
    if (pending.length) add("warning", `${pending.length} request(s) waiting longer than 24 h`);
    // agent rule A8.2: no resending to get around a pending decision
    const same = new Map<string, number>();
    for (const q of this.requests()) if (q.status === "pending-manager" || q.status === "pending-delegate") {
      const k = `${q.agent}|${q.server}|${q.tool}|${JSON.stringify(q.args)}`; same.set(k, (same.get(k) ?? 0) + 1); }
    for (const [k, n] of same) if (n >= 3) { const [ag, sv, tl] = k.split("|");
      add("warning", `agent ${ag} sent the same pending call ${sv}/${tl} ${n} times – possible resend loop (agent rule A8.2)`); }
    const log = this.verifyLog(); if (!log.ok) add("error", `audit log broken at entry ${log.brokenAt}`);
    return { ok: !f.some(x => x.level === "error"), findings: f };
  }

  inventory() {
    const r = this.registry(); const t = this.now().toISOString();
    return { generatedAt: t, managers: r.managers.map(m => ({ id: m.id, name: m.name })), agents: r.agents, servers: r.servers,
      retired: r.retired ?? [], activeGrants: this.grants().filter(g => g.status === "active" && g.expiresAt > t) };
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
            ...s.tools.map(t => prop(`tool:${t.name}`, `${t.reversible ? "reversible" : "irreversible"}${t.personalData ? ",personal-data" : ""}${t.untrustedContent ? ",untrusted-content" : ""}${t.sideEffects === false ? ",no-side-effects" : ""}`))] }))
      ]
    };
  }
}
