// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Keeps the approval page available while any proxy of a data folder runs: the first one serves it, the others
 * take over when it stops. Opens the page in the browser when a request waits and nobody has the page open.
 */
import { spawn } from "node:child_process";
import type { Server } from "node:http";
import { pageStatus, startApprovalPage } from "./approval-page.js";

export function openBrowser(url: string) {
  const [cmd, args] = process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]] as const
    : process.platform === "darwin" ? ["open", [url]] as const : ["xdg-open", [url]] as const;
  try { const c = spawn(cmd, [...args], { stdio: "ignore", detached: true, windowsHide: true }); c.on("error", () => { /* no browser: the agent shows the address */ }); c.unref(); }
  catch { /* same */ }
}

export class PageHost {
  private server?: Server;
  private timer?: NodeJS.Timeout;
  private opened = 0;
  readonly url: string;
  constructor(private readonly dir: string, private readonly osUser: string, private readonly port: number,
              private readonly open: ((url: string) => void) | undefined = openBrowser) { this.url = `http://127.0.0.1:${port}`; }
  async start() {
    await this.serve();
    this.timer = setInterval(() => { void this.serve(); }, 5000); this.timer.unref();
  }
  private async serve() {
    if (this.server) return;
    try { this.server = await startApprovalPage(this.dir, this.osUser, this.port); }
    catch (e) { if ((e as NodeJS.ErrnoException).code !== "EADDRINUSE") console.error(`approval page: ${(e as Error).message}`); }
  }
  /** Where a person can decide, or undefined if the page is not available. */
  async notify(): Promise<string | undefined> {
    await this.serve();
    const s = await pageStatus(this.dir, this.port); if (!s) return undefined;
    if (!s.watched && this.open && Date.now() - this.opened > 60000) { this.opened = Date.now(); this.open(this.url); }
    return this.url;
  }
  stop() { clearInterval(this.timer); this.server?.closeAllConnections(); this.server?.close(); }
}
