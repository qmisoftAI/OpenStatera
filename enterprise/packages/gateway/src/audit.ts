// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
/** Append-only, hash-chained audit log (JSON lines). Tampering breaks the chain. */
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";

export interface AuditEntry { ts: string; actor: string; action: string; detail: unknown; prev: string; hash: string; }

const hashOf = (e: Omit<AuditEntry, "hash">) => createHash("sha256").update(JSON.stringify(e)).digest("hex");

export class AuditLog {
  constructor(private readonly file: string) {}
  private last(): string {
    if (!existsSync(this.file)) return "GENESIS";
    const lines = readFileSync(this.file, "utf8").trim().split("\n").filter(Boolean);
    return lines.length ? (JSON.parse(lines[lines.length - 1]) as AuditEntry).hash : "GENESIS";
  }
  append(actor: string, action: string, detail: unknown, now = new Date()): AuditEntry {
    const base = { ts: now.toISOString(), actor, action, detail, prev: this.last() };
    const entry = { ...base, hash: hashOf(base) };
    appendFileSync(this.file, JSON.stringify(entry) + "\n");
    return entry;
  }
  verify(): { ok: boolean; entries: number; brokenAt?: number } {
    if (!existsSync(this.file)) return { ok: true, entries: 0 };
    const lines = readFileSync(this.file, "utf8").trim().split("\n").filter(Boolean);
    let prev = "GENESIS";
    for (const [i, l] of lines.entries()) {
      const { hash, ...rest } = JSON.parse(l) as AuditEntry;
      if (rest.prev !== prev || hashOf(rest) !== hash) return { ok: false, entries: lines.length, brokenAt: i };
      prev = hash;
    }
    return { ok: true, entries: lines.length };
  }
}
