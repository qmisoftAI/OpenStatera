#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
/**
 * Reference client for the OpenStatera agent integration standard (docs/agent-integration.md), HTTP transport.
 * Shows the behaviour an agent must implement: discover tools, call with _reason, handle DENIED and
 * NOT EXECUTED, poll politely, execute an approved request exactly once. No dependencies (Node >= 22).
 *
 * Library:  import { GovernedClient } from "./reference-agent.mjs"
 * CLI:      OPENSTATERA_URL=http://127.0.0.1:18700/mcp OPENSTATERA_TOKEN=... node reference-agent.mjs <command>
 *   list                                   tools offered to this agent
 *   call <tool> '<json args>' "<reason>"   governed call; '@file.json' reads the arguments from a file
 *                                          (use that from Windows PowerShell 5.1, which mangles quotes)
 *   status <id> | execute <id> | wait <id> request handling (wait = poll once a minute, then execute once)
 *   mine                                   my open requests and requests delegated to me
 */

export class GovernedClient {
  /** @param {{url: string, token: string, minPollMs?: number}} o */
  constructor({ url, token, minPollMs = 60_000 }) {
    if (!token) throw new Error("agent token missing – ask a manager: openstatera-govern token <agent>"); // A3
    this.url = url; this.token = token; this.minPollMs = minPollMs; this.nextId = 1; this.lastPoll = new Map(); this.executed = new Set();
  }

  async rpc(method, params) {
    const id = this.nextId++;
    const res = await fetch(this.url, { method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", authorization: `Bearer ${this.token}` },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }) });
    if (res.status === 401 || res.status === 403) throw new Error(`hub refused this agent (HTTP ${res.status}) – no fallback to direct server access`); // A1, A3
    const msg = await res.json();
    if (msg.error) throw new Error(msg.error.message);
    return msg.result;
  }

  async connect() {
    await this.rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "reference-agent", version: "0.1.0" } });
    await fetch(this.url, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${this.token}` },
      body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) });
    this.tools = (await this.rpc("tools/list", {})).tools;                       // A5: discover each session
    return this.tools;
  }

  /**
   * Governed tool call. Returns one of:
   *  { outcome: "done", result }       executed
   *  { outcome: "denied", why }        A7: do not retry, tell the user
   *  { outcome: "pending", id, status, waitingFor }  A8: keep the id, tell the user, do not resend
   */
  async call(tool, args = {}, reason = "") {
    if (!this.tools) await this.connect();
    if (!this.tools.some(t => t.name === tool)) return { outcome: "denied", why: `tool ${tool} is not offered to this agent` }; // A5
    const r = await this.rpc("tools/call", { name: tool, arguments: { ...args, ...(reason ? { _reason: reason } : {}) } }); // A6
    return this.#interpret(r);
  }

  #interpret(r) {
    const text = r.content?.[0]?.text ?? "";
    if (!r.isError) return { outcome: "done", result: r };
    if (text.startsWith("DENIED")) return { outcome: "denied", why: text.replace(/^DENIED:\s*/, "") };
    if (text.startsWith("NOT EXECUTED")) {
      const { id, status } = r.structuredContent ?? {};
      return { outcome: "pending", id, status, waitingFor: status === "pending-delegate" ? "a delegated agent" : "an authorized manager", note: text };
    }
    return { outcome: "error", error: text };                                     // A10
  }

  /** A8.3: at most one status request per minimumPollMs per request id. */
  async status(id) {
    const last = this.lastPoll.get(id) ?? 0, wait = last + this.minPollMs - Date.now();
    if (wait > 0) return { id, status: "unchanged", retryInMs: wait };
    this.lastPoll.set(id, Date.now());
    const r = await this.rpc("tools/call", { name: "governance__request_status", arguments: { id } });
    return r.structuredContent ?? { id, status: "unknown", error: r.content?.[0]?.text };
  }

  /** A8.4 / A9: execute an approved request exactly once. */
  async execute(id) {
    if (this.executed.has(id)) return { outcome: "denied", why: "already executed by this client" };
    this.executed.add(id);
    const r = await this.rpc("tools/call", { name: "governance__execute", arguments: { id } });
    return this.#interpret(r);
  }

  /** Polls once a minute until a decision; executes once if approved (A8). */
  async waitAndExecute(id, { maxWaitMs = 24 * 3600_000, onWait = () => {} } = {}) {
    const end = Date.now() + maxWaitMs;
    for (;;) {
      const s = await this.status(id);
      if (s.status === "approved") return this.execute(id);
      if (["rejected", "expired", "denied", "executed", "failed"].includes(s.status)) return { outcome: "not-executed", status: s.status }; // A8.5
      if (Date.now() > end) return { outcome: "timeout", id };
      onWait(s); await new Promise(r => setTimeout(r, s.retryInMs ?? this.minPollMs));
    }
  }

  /** A11: requests delegated to this agent, and its own open requests. */
  async mine() { return (await this.rpc("tools/call", { name: "governance__my_requests", arguments: {} })).structuredContent?.requests ?? []; }
  async decide(id, approve) { return (await this.rpc("tools/call", { name: "governance__decide", arguments: { id, approve } })); }
}

// ---------- CLI ----------
if (import.meta.url === `file://${process.argv[1]}` || import.meta.url.endsWith(process.argv[1]?.replace(/\\/g, "/"))) {
  const c = new GovernedClient({ url: process.env.OPENSTATERA_URL ?? "http://127.0.0.1:18700/mcp", token: process.env.OPENSTATERA_TOKEN });
  const [cmd, a, b, reason] = process.argv.slice(2);
  const show = v => console.log(JSON.stringify(v, null, 2));
  try {
    if (cmd === "list") show((await c.connect()).map(t => `${t.name} – ${t.description ?? ""}`));
    else if (cmd === "call") { await c.connect(); const raw = b?.startsWith("@") ? (await import("node:fs")).readFileSync(b.slice(1), "utf8") : b;
      const r = await c.call(a, raw ? JSON.parse(raw) : {}, reason ?? "");
      show(r); if (r.outcome === "pending") console.error(`Approval needed from ${r.waitingFor}. Request id ${r.id}. Do not resend; use: wait ${r.id}`); }
    else if (cmd === "status") { c.minPollMs = 0; show(await c.status(a)); }
    else if (cmd === "execute") show(await c.execute(a));
    else if (cmd === "wait") show(await c.waitAndExecute(a, { onWait: s => console.error(`waiting… (${s.status})`) }));
    else if (cmd === "mine") show(await c.mine());
    else { console.error("commands: list | call <tool> '<json>' \"<reason>\" | status <id> | execute <id> | wait <id> | mine"); process.exit(2); }
  } catch (e) { console.error(e.message); process.exit(1); }
}
