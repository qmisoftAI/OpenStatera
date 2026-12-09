#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
/**
 * openstatera-hub-proxy <proxy-config.json>
 * Start this as the (only) MCP server of a governed agent. The config names the agent identity and the
 * real MCP servers; it belongs to the manager and must not be writable by the agent.
 * Data directory: OPENSTATERA_DATA_DIR (same as openstatera-govern).
 */
import { createInterface } from "node:readline";
import { readFileSync } from "node:fs";
import { GovernanceHub } from "./hub.js";
import { HubProxy, type ProxyConfig } from "./proxy.js";

const file = process.argv[2];
if (!file) { console.error("usage: openstatera-hub-proxy <proxy-config.json>"); process.exit(2); }
const cfg = JSON.parse(readFileSync(file, "utf8")) as ProxyConfig;
const hub = new GovernanceHub(process.env.OPENSTATERA_DATA_DIR ?? "./data");
if (!hub.registry().agents.some(a => a.id === cfg.agent)) console.error(`warning: agent '${cfg.agent}' is not registered – every call will be denied`);
hub.note("gateway", "proxy:start", { agent: cfg.agent, servers: Object.keys(cfg.servers) });
const proxy = new HubProxy(hub, cfg);
const rl = createInterface({ input: process.stdin });
rl.on("line", async line => {
  if (!line.trim()) return;
  let res;
  try { res = await proxy.handle(JSON.parse(line)); }
  catch { res = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }; }
  if (res) process.stdout.write(JSON.stringify(res) + "\n");
});
rl.on("close", () => { hub.note("gateway", "proxy:stop", { agent: cfg.agent }); proxy.stop(); });
