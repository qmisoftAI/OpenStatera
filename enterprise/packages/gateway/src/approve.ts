#!/usr/bin/env node
// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
import { join } from "node:path";
import { ApprovalQueue, AuditLog, decide, l0Client } from "./index.js";

const data = process.env.OPENSTATERA_DATA_DIR ?? "./data";
const queue = new ApprovalQueue(join(data, "queue")); const audit = new AuditLog(join(data, "audit.jsonl"));
const [, , cmd, id] = process.argv;
const human = process.env.OPENSTATERA_HUMAN ?? process.env.USER ?? process.env.USERNAME ?? "unknown";
if (cmd === "list") { for (const p of queue.list("pending")) console.log(`${p.id}  ${p.agent}  ${p.method} ${p.path}  – ${p.reason}`); }
else if (cmd === "verify-log") { console.log(audit.verify()); }
else if ((cmd === "approve" || cmd === "reject") && id) {
  const l0 = l0Client(process.env.OPENSTATERA_L0_URL ?? "", process.env.OPENSTATERA_L0_TOKEN ?? "");
  const p = await decide(queue, audit, l0, id, human, cmd === "approve");
  console.log(`${p.id}: ${p.status}`);
} else { console.error("usage: openstatera-approve list | approve <id> | reject <id> | verify-log"); process.exit(2); }
