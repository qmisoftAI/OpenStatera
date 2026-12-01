// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
/** File-based approval queue: agents propose, humans approve or reject. */
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type Status = "pending" | "approved" | "rejected" | "executed" | "failed";
export interface Proposal {
  id: string; agent: string; createdAt: string; status: Status;
  method: "POST" | "PATCH" | "PUT"; path: string; body: unknown; reason: string;
  decidedBy?: string; decidedAt?: string; result?: unknown;
}

export class ApprovalQueue {
  constructor(private readonly dir: string) { if (!existsSync(dir)) mkdirSync(dir, { recursive: true }); }
  private file(id: string) {
    if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("invalid proposal id");
    return join(this.dir, `${id}.json`);
  }
  add(p: Omit<Proposal, "id" | "createdAt" | "status">): Proposal {
    const prop: Proposal = { ...p, id: randomUUID(), createdAt: new Date().toISOString(), status: "pending" };
    writeFileSync(this.file(prop.id), JSON.stringify(prop, null, 2));
    return prop;
  }
  get(id: string): Proposal { return JSON.parse(readFileSync(this.file(id), "utf8")); }
  save(p: Proposal) { writeFileSync(this.file(p.id), JSON.stringify(p, null, 2)); }
  list(status?: Status): Proposal[] {
    return readdirSync(this.dir).filter(f => f.endsWith(".json"))
      .map(f => JSON.parse(readFileSync(join(this.dir, f), "utf8")) as Proposal)
      .filter(p => !status || p.status === status)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
}
