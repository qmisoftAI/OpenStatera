// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { GovernanceHub } from "@openstatera/gateway";
import { findClients, installRuntime, protectClient } from "../src/protect.js";

const me = userInfo().username, main = fileURLToPath(new URL("../src/main.js", import.meta.url));
const example = fileURLToPath(new URL("../../../../../examples/product-post", import.meta.url));

test("example: refuses to run unprotected; one post approved, one rejected, only the approved one is published", async () => {
  const root = mkdtempSync(join(tmpdir(), "example-")), cwd = join(root, "product-post"), config = join(cwd, ".mcp.json");
  cpSync(example, cwd, { recursive: true, filter: f => !f.endsWith("published") });
  const c = JSON.parse(readFileSync(config, "utf8")); c.mcpServers.rules = { command: process.execPath, args: [main, "mcp"] }; writeFileSync(config, JSON.stringify(c));
  const bare = spawnSync(process.execPath, ["agent.mjs", "--sample"], { cwd, encoding: "utf8" });
  assert.equal(bare.status, 1); assert.match(bare.stderr, /not protected yet/);

  // any free port for the approval page, so the test does not meet a real one
  const port = await new Promise<number>(ok => { const s = createServer().listen(0, "127.0.0.1", () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); }); });
  const dataDir = join(root, "data"), hub = new GovernanceHub(dataDir); hub.init(me, "Me"); hub.setPasscode(me, "a long passcode");
  const [client] = findClients({ home: root, cwd, platform: "linux", env: {} }).clients;
  const results = await protectClient(hub, me, dataDir, client, installRuntime(dataDir), { port, openBrowser: false });
  assert.deepEqual(results.map(r => r.ask), [[], ["publish_post"]]);

  const agent = spawn(process.execPath, ["agent.mjs", "--sample"], { cwd, stdio: ["ignore", "pipe", "inherit"] }); let out = "";
  agent.stdout.on("data", d => { out += d; });
  const ended = new Promise(ok => agent.on("exit", ok)); let running = true; void ended.then(() => { running = false; });
  while (running) {
    for (const q of hub.requests().filter(r => r.status === "pending-manager")) hub.decideAsManager(me, q.id, (q.args as { market: string }).market === "CN");
    await new Promise(r => setTimeout(r, 100));
  }
  assert.equal(await ended, 0, out); assert.match(out, /EU[\s\S]*not published \(DENIED: rejected[\s\S]*CN[\s\S]*published: published/);
  const files = readdirSync(join(cwd, "published")); assert.equal(files.length, 1); assert.match(files[0], /^CN-/);
  const html = readFileSync(join(cwd, "published", files[0]), "utf8"); assert.match(html, /本文由人工智能生成/); assert.match(html, /name="AIGC"/);
});
