// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
/** Test fixture: a tiny real MCP server (stdio). Tools: run (echo), send (echo), extra (not registered). Counts calls in a file. */
import { createInterface } from "node:readline";
import { appendFileSync } from "node:fs";
const log = process.env.FAKE_CALL_LOG;
const tools = ["run", "send", "extra"].map(name => ({ name, description: `fake ${name}`, inputSchema: { type: "object" } }));
createInterface({ input: process.stdin }).on("line", l => {
  const m = JSON.parse(l); if (m.id === undefined) return;
  const r = (result: unknown) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, result }) + "\n");
  if (m.method === "initialize") return r({ protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "fake", version: "0" } });
  if (m.method === "tools/list") return r({ tools });
  if (m.method === "tools/call") {
    if (log) appendFileSync(log, JSON.stringify(m.params) + "\n");
    return r({ content: [{ type: "text", text: `${m.params.name}:${JSON.stringify(m.params.arguments)}` }], isError: false });
  }
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "nope" } }) + "\n");
});
