#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * openstatera-hub-proxy <proxy-config.json> [--http [host:]port]
 * The only MCP server a governed agent is configured with. The config names the agent identity and the
 * real MCP servers; it belongs to the manager and must not be writable by the agent.
 * - stdio (default): the agent starts this process; identity = the config's "agent".
 * - HTTP: --http or "http": {"port": …} in the config; listens on 127.0.0.1 only; the agent sends its token.
 * Data directory: OPENSTATERA_DATA_DIR (same as openstatera-govern).
 */
import { createInterface } from "node:readline";
import { readFileSync } from "node:fs";
import { GovernanceHub } from "./hub.js";
import { HubProxy, type ProxyConfig } from "./proxy.js";
import { startHttpProxy } from "./http-proxy.js";
import { userInfo } from "node:os";
import { APPROVAL_PORT } from "./approval-page.js";
import { openBrowser, PageHost } from "./page-host.js";

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--http");
if (!file) { console.error("usage: openstatera-hub-proxy <proxy-config.json> [--http [host:]port]"); process.exit(2); }
const cfg = JSON.parse(readFileSync(file, "utf8")) as ProxyConfig;
const dir = process.env.OPENSTATERA_DATA_DIR ?? "./data";
const hub = new GovernanceHub(dir);
if (!hub.registry().agents.some(a => a.id === cfg.agent)) console.error(`warning: agent '${cfg.agent}' is not registered – every call will be denied`);
const page = cfg.approvalPage && new PageHost(dir, userInfo().username, cfg.approvalPage.port ?? APPROVAL_PORT, cfg.approvalPage.openBrowser === false ? undefined : openBrowser);
void page?.start();
const proxy = new HubProxy(hub, cfg, undefined, page && (() => page.notify()));

const hi = args.indexOf("--http");
const httpArg = hi >= 0 ? args[hi + 1] : undefined;
const http = httpArg ? { host: httpArg.includes(":") ? httpArg.slice(0, httpArg.lastIndexOf(":")) : "127.0.0.1", port: Number(httpArg.split(":").pop()) } : cfg.http;

if (http) {
  const host = http.host ?? "127.0.0.1";
  startHttpProxy(hub, proxy, host, http.port).then(() => {
    hub.note("gateway", "proxy:start", { agent: cfg.agent, transport: "http", listen: `${host}:${http.port}`, servers: Object.keys(cfg.servers) });
    console.error(`openstatera-hub-proxy: agent '${cfg.agent}' on http://${host}:${http.port}/mcp`);
  }).catch(e => { console.error((e as Error).message); process.exit(1); });
  const stop = () => { hub.note("gateway", "proxy:stop", { agent: cfg.agent }); proxy.stop(); page?.stop(); process.exit(0); };
  process.on("SIGINT", stop); process.on("SIGTERM", stop);
} else {
  hub.note("gateway", "proxy:start", { agent: cfg.agent, transport: "stdio", servers: Object.keys(cfg.servers) });
  const rl = createInterface({ input: process.stdin });
  rl.on("line", async line => {
    if (!line.trim()) return;
    let res;
    try { res = await proxy.handle(JSON.parse(line)); }
    catch { res = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }; }
    if (res) process.stdout.write(JSON.stringify(res) + "\n");
  });
  rl.on("close", () => { hub.note("gateway", "proxy:stop", { agent: cfg.agent }); proxy.stop(); page?.stop(); setTimeout(() => process.exit(0), 300); });
}
