// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/** Several proxies, the approval page and the CLI share one data folder: one writer at a time, whole files only. */
import { mkdirSync, readFileSync, renameSync, rmdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BUSY = new Set(["EEXIST", "EPERM", "EACCES", "EBUSY"]);
const nap = (ms: number) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
const code = (e: unknown) => (e as NodeJS.ErrnoException).code ?? "";
/** Windows refuses to open or replace a file for a moment while another process uses it. */
function retry<T>(fn: () => T): T {
  for (let i = 0; ; i++) { try { return fn(); } catch (e) { if (i >= 50 || !["EPERM", "EACCES", "EBUSY"].includes(code(e))) throw e; nap(10); } }
}
export const readWhole = (file: string) => retry(() => readFileSync(file, "utf8"));
export function writeWhole(file: string, text: string) {
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, text, { mode: 0o600 }); retry(() => renameSync(tmp, file));
}

export class DirLock {
  private depth = 0;
  private readonly path: string;
  constructor(dir: string) { this.path = join(dir, ".lock"); }
  run<T>(fn: () => T): T {
    if (this.depth === 0) this.acquire();
    this.depth++;
    try { return fn(); } finally { if (--this.depth === 0) { try { rmdirSync(this.path); } catch { /* already gone */ } } }
  }
  private acquire() {
    for (const until = Date.now() + 15000; ;) {
      try { mkdirSync(this.path); return; } catch (e) {
        if (!BUSY.has(code(e)) || Date.now() > until) throw new Error(`data folder is busy (${this.path}): ${(e as Error).message}`);
        // a crashed process may leave the lock behind; no write takes anywhere near this long
        try { if (Date.now() - statSync(this.path).mtimeMs > 10000) rmdirSync(this.path); } catch { /* someone else was faster */ }
        nap(10);
      }
    }
  }
}
