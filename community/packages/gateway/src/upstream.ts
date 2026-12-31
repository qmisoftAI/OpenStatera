// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Client side of the proxy: talks to one real MCP server, either as a stdio subprocess (newline-delimited
 * JSON-RPC) or over Streamable HTTP. No SDK dependency. Requests initiated by the server (sampling, roots,
 * elicitation) are refused: a governed server must not reach the agent's model or files through the hub.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import { launch } from "./launch.js";

/** stdio: command (+args, env, cwd). HTTP: url (+headers). Values may reference environment variables as ${NAME}. */
export interface UpstreamDef {
  command?: string; args?: string[]; env?: Record<string, string>; cwd?: string;
  url?: string; headers?: Record<string, string>; timeoutMs?: number;
  /** Do not pass on what the server writes to stderr. */
  quiet?: boolean;
}
/** What the proxy needs from any real MCP server. */
export interface McpUpstream { readonly id: string; tools(): Promise<UpstreamTool[]>; callTool(name: string, args: unknown): Promise<Record<string, unknown>>; stop(): void; }

/** Replace ${NAME} with the environment variable, so secrets stay out of config files. */
export const expandEnv = (v: string) => v.replace(/\$\{([A-Z0-9_]+)\}/g, (_, k) => {
  const x = process.env[k]; if (x === undefined) throw new Error(`environment variable ${k} is not set`); return x; });

export function createUpstream(id: string, d: UpstreamDef): McpUpstream {
  if (d.url && d.command) throw new Error(`server ${id}: give either url or command, not both`);
  if (d.url) return new HttpUpstream(id, d);
  if (d.command) return new Upstream(id, d);
  throw new Error(`server ${id}: url or command required`);
}
export interface UpstreamTool { name: string; description?: string; inputSchema?: unknown; annotations?: { readOnlyHint?: boolean; [k: string]: unknown }; }
type Json = Record<string, unknown>;

/** stdio upstream. */
export class Upstream implements McpUpstream {
  private child?: ChildProcessWithoutNullStreams;
  private ready?: Promise<void>;
  private next = 1;
  private readonly pending = new Map<number, { ok: (v: unknown) => void; fail: (e: Error) => void; timer: NodeJS.Timeout }>();

  constructor(readonly id: string, private readonly def: UpstreamDef) {}

  start(): Promise<void> {
    if (this.ready) return this.ready;
    const env = Object.fromEntries(Object.entries(this.def.env ?? {}).map(([k, v]) => [k, expandEnv(v)]));
    const run = launch(this.def.command!, this.def.args ?? []);
    this.child = spawn(run.file, run.args, { cwd: this.def.cwd, windowsHide: true, windowsVerbatimArguments: run.verbatim,
      env: { ...process.env, ...env }, stdio: ["pipe", "pipe", "pipe"] });
    this.child.stderr.on("data", d => { if (!this.def.quiet) process.stderr.write(`[${this.id}] ${d}`); });
    this.child.stdin.on("error", () => { /* reported by exit */ });
    this.child.on("exit", code => this.failAll(new Error(`server ${this.id} exited (${code})`)));
    this.child.on("error", e => this.failAll(new Error(`server ${this.id}: ${e.message}`)));
    createInterface({ input: this.child.stdout }).on("line", l => this.onLine(l));
    this.ready = (async () => {
      await this.call("initialize", { protocolVersion: "2025-06-18", capabilities: {},
        clientInfo: { name: "openstatera-hub-proxy", version: "0.5.0" } });
      this.send({ jsonrpc: "2.0", method: "notifications/initialized" });
    })();
    this.ready.catch(() => { this.ready = undefined; });
    return this.ready;
  }

  async tools(): Promise<UpstreamTool[]> { await this.start(); return ((await this.call("tools/list", {})) as { tools: UpstreamTool[] }).tools ?? []; }
  async callTool(name: string, args: unknown): Promise<Json> { await this.start(); return await this.call("tools/call", { name, arguments: args }) as Json; }
  stop() { this.child?.stdin.end(); this.child?.kill(); this.ready = undefined; }

  private send(m: Json) { this.child!.stdin.write(JSON.stringify(m) + "\n"); }
  private call(method: string, params: Json): Promise<unknown> {
    const id = this.next++;
    return new Promise((ok, fail) => {
      const timer = setTimeout(() => { this.pending.delete(id); fail(new Error(`server ${this.id}: ${method} timed out`)); }, this.def.timeoutMs ?? 60000);
      this.pending.set(id, { ok, fail, timer });
      this.send({ jsonrpc: "2.0", id, method, params });
    });
  }
  private onLine(line: string) {
    if (!line.trim()) return;
    let m: Json; try { m = JSON.parse(line); } catch { return; }
    if (m.method !== undefined) { // server → client request or notification
      if (m.id !== undefined) this.send({ jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "not available through the OpenStatera hub" } });
      return;
    }
    const p = this.pending.get(m.id as number); if (!p) return;
    clearTimeout(p.timer); this.pending.delete(m.id as number);
    if (m.error) p.fail(new Error(`server ${this.id}: ${(m.error as Json).message}`)); else p.ok(m.result);
  }
  private failAll(e: Error) { for (const [id, p] of this.pending) { clearTimeout(p.timer); p.fail(e); this.pending.delete(id); } this.ready = undefined; }
}

/**
 * Streamable HTTP upstream (MCP 2025-06-18): POST one JSON-RPC message per request; the answer comes as
 * application/json or as a short text/event-stream. Keeps the session id the server hands out.
 */
export class HttpUpstream implements McpUpstream {
  private session?: string;
  private ready?: Promise<void>;
  private next = 1;
  constructor(readonly id: string, private readonly def: UpstreamDef) {}

  async tools(): Promise<UpstreamTool[]> { await this.start(); return ((await this.call("tools/list", {})) as { tools: UpstreamTool[] }).tools ?? []; }
  async callTool(name: string, args: unknown): Promise<Record<string, unknown>> { await this.start(); return await this.call("tools/call", { name, arguments: args }) as Record<string, unknown>; }
  stop() { this.ready = undefined; this.session = undefined; }

  private start(): Promise<void> {
    if (this.ready) return this.ready;
    this.ready = (async () => {
      await this.call("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "openstatera-hub-proxy", version: "0.2.0" } });
      await this.post({ jsonrpc: "2.0", method: "notifications/initialized" });
    })();
    this.ready.catch(() => { this.ready = undefined; });
    return this.ready;
  }
  private headers(): Record<string, string> {
    const h: Record<string, string> = { "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" };
    for (const [k, v] of Object.entries(this.def.headers ?? {})) h[k.toLowerCase()] = expandEnv(v);
    if (this.session) h["mcp-session-id"] = this.session;
    return h;
  }
  private async post(msg: Record<string, unknown>): Promise<Response> {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), this.def.timeoutMs ?? 60000);
    try {
      const res = await fetch(this.def.url!, { method: "POST", headers: this.headers(), body: JSON.stringify(msg), signal: ac.signal });
      const sid = res.headers.get("mcp-session-id"); if (sid) this.session = sid;
      if (!res.ok && res.status !== 202) throw new Error(`server ${this.id}: HTTP ${res.status}`);
      return res;
    } catch (e) { if ((e as Error).name === "AbortError") throw new Error(`server ${this.id}: ${String(msg.method)} timed out`); throw e; }
    finally { clearTimeout(t); }
  }
  private async call(method: string, params: Record<string, unknown>): Promise<unknown> {
    const id = this.next++;
    const res = await this.post({ jsonrpc: "2.0", id, method, params });
    const type = res.headers.get("content-type") ?? "";
    let msg: Record<string, unknown> | undefined;
    if (type.includes("text/event-stream")) {
      for (const block of (await res.text()).split(/\r?\n\r?\n/)) {
        const data = block.split(/\r?\n/).filter(l => l.startsWith("data:")).map(l => l.slice(5).trim()).join("\n");
        if (!data) continue;
        const m = JSON.parse(data) as Record<string, unknown>; if (m.id === id) { msg = m; break; }
      }
    } else msg = await res.json() as Record<string, unknown>;
    if (!msg) throw new Error(`server ${this.id}: no answer to ${method}`);
    if (msg.error) throw new Error(`server ${this.id}: ${(msg.error as Record<string, unknown>).message}`);
    return msg.result;
  }
}
