// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
/**
 * Client side of the proxy: talks to one real MCP server (stdio subprocess, newline-delimited JSON-RPC).
 * No SDK dependency. Requests initiated by the server (sampling, roots, elicitation) are refused:
 * a governed server must not reach the agent's model or files through the hub.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";

export interface UpstreamDef { command: string; args?: string[]; env?: Record<string, string>; cwd?: string; timeoutMs?: number; }
export interface UpstreamTool { name: string; description?: string; inputSchema?: unknown; }
type Json = Record<string, unknown>;

export class Upstream {
  private child?: ChildProcessWithoutNullStreams;
  private ready?: Promise<void>;
  private next = 1;
  private readonly pending = new Map<number, { ok: (v: unknown) => void; fail: (e: Error) => void; timer: NodeJS.Timeout }>();

  constructor(readonly id: string, private readonly def: UpstreamDef) {}

  start(): Promise<void> {
    if (this.ready) return this.ready;
    const win = process.platform === "win32";
    // Node refuses .cmd/.bat without a shell on Windows; the command comes from the manager's config only.
    const shell = win && /\.(cmd|bat)$/i.test(this.def.command);
    this.child = spawn(this.def.command, this.def.args ?? [], { cwd: this.def.cwd, shell, windowsHide: true,
      env: { ...process.env, ...(this.def.env ?? {}) }, stdio: ["pipe", "pipe", "pipe"] });
    this.child.stderr.on("data", d => process.stderr.write(`[${this.id}] ${d}`));
    this.child.on("exit", code => this.failAll(new Error(`server ${this.id} exited (${code})`)));
    this.child.on("error", e => this.failAll(new Error(`server ${this.id}: ${e.message}`)));
    createInterface({ input: this.child.stdout }).on("line", l => this.onLine(l));
    this.ready = (async () => {
      await this.call("initialize", { protocolVersion: "2025-06-18", capabilities: {},
        clientInfo: { name: "openstatera-hub-proxy", version: "0.1.0" } });
      this.send({ jsonrpc: "2.0", method: "notifications/initialized" });
    })();
    this.ready.catch(() => { this.ready = undefined; });
    return this.ready;
  }

  async tools(): Promise<UpstreamTool[]> { await this.start(); return ((await this.call("tools/list", {})) as { tools: UpstreamTool[] }).tools ?? []; }
  async callTool(name: string, args: unknown): Promise<Json> { await this.start(); return await this.call("tools/call", { name, arguments: args }) as Json; }
  stop() { this.child?.kill(); this.ready = undefined; }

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
