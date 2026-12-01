#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
import { createInterface } from "node:readline";
import { ReadOnlyGovernanceServer, loadCatalogs } from "./server.js";

const dir = process.env.OPENSTATERA_CATALOG_DIR ?? "./catalogs";
const server = new ReadOnlyGovernanceServer(loadCatalogs(dir));
const rl = createInterface({ input: process.stdin });
rl.on("line", line => {
  if (!line.trim()) return;
  let res;
  try { res = server.handle(JSON.parse(line)); }
  catch { res = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }; }
  if (res) process.stdout.write(JSON.stringify(res) + "\n");
});
