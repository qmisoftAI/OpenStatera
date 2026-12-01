#!/usr/bin/env node
// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
import { createInterface } from "node:readline";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AgentGateway, ApprovalQueue, AuditLog, l0Client, type Policy } from "./index.js";

const env = (k: string) => { const v = process.env[k]; if (!v) { console.error(`${k} missing`); process.exit(2); } return v; };
const data = process.env.OPENSTATERA_DATA_DIR ?? "./data";
const gw = new AgentGateway(env("OPENSTATERA_AGENT"), JSON.parse(readFileSync(env("OPENSTATERA_POLICY_FILE"), "utf8")) as Policy,
  l0Client(env("OPENSTATERA_L0_URL"), env("OPENSTATERA_L0_TOKEN")),
  new ApprovalQueue(join(data, "queue")), new AuditLog(join(data, "audit.jsonl")));
createInterface({ input: process.stdin }).on("line", async line => {
  if (!line.trim()) return;
  let res;
  try { res = await gw.handle(JSON.parse(line)); }
  catch { res = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }; }
  if (res) process.stdout.write(JSON.stringify(res) + "\n");
});
