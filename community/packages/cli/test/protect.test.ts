// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { GovernanceHub } from "@openstatera/gateway";
import { findClients, installRuntime, loadProtected, protectClient, unprotectAll } from "../src/protect.js";

const me = userInfo().username, main = fileURLToPath(new URL("../src/main.js", import.meta.url));
const SERVER = `import {createInterface} from "node:readline";
const tools=[{name:"getNote",annotations:{readOnlyHint:true},inputSchema:{type:"object"}},{name:"send_note",inputSchema:{type:"object"}}];
createInterface({input:process.stdin}).on("line",l=>{const m=JSON.parse(l);if(m.id===undefined)return;
const result=m.method==="tools/list"?{tools}:m.method==="tools/call"?{content:[{type:"text",text:m.params.name+":"+process.env.TOKEN}]}:{protocolVersion:"2025-06-18",capabilities:{}};
console.log(JSON.stringify({jsonrpc:"2.0",id:m.id,result}))});`;

function setup() {
  const root = mkdtempSync(join(tmpdir(), "protect ")), home = join(root, "home"), cwd = join(root, "My Project"), dataDir = join(root, "data");
  mkdirSync(join(home, ".cursor"), { recursive: true }); mkdirSync(join(cwd, ".vscode"), { recursive: true });
  writeFileSync(join(cwd, "server.mjs"), SERVER);
  const file = join(home, ".cursor", "mcp.json");
  const original = JSON.stringify({ theme: "x", mcpServers: {
    "My Notes": { type: "stdio", command: process.execPath, args: [join(cwd, "server.mjs")], env: { TOKEN: "secret" }, disabled: false },
    broken: { command: "openstatera-no-such-program" }, ide: { command: "x", args: ["${workspaceFolder}"] } } }, null, 4) + "\n";
  writeFileSync(file, original);
  writeFileSync(join(cwd, ".mcp.json"), JSON.stringify({ mcpServers: { local: { command: process.execPath, args: ["server.mjs"] } } }));
  writeFileSync(join(cwd, ".vscode", "mcp.json"), "{ // comment\n}");
  const find = () => findClients({ home, cwd, platform: "linux", env: {} });
  const hub = new GovernanceHub(dataDir); hub.init(me, "Me"); hub.setPasscode(me, "a long passcode");
  return { root, home, cwd, dataDir, file, original, find, hub };
}

test("protect replaces entries in place, a real client call passes, unprotect restores the file exactly", async () => {
  const { dataDir, file, original, find, hub } = setup(); const { clients, unreadable } = find();
  assert.deepEqual(clients.map(c => c.label), ["Claude Code, this project (.mcp.json)", "Cursor"]); assert.equal(unreadable.length, 1);
  const rt = installRuntime(dataDir), opts = { port: 0, openBrowser: false };
  const results = await protectClient(hub, me, dataDir, clients[1], rt, opts);
  assert.deepEqual(results.map(r => [r.key, r.ok]), [["My Notes", true], ["broken", false], ["ide", false]]);
  assert.deepEqual([results[0].free, results[0].ask], [["getNote"], ["send_note"]]);
  const now = JSON.parse(readFileSync(file, "utf8")), was = JSON.parse(original), entry = now.mcpServers["My Notes"];
  assert.equal(now.theme, "x"); assert.deepEqual(now.mcpServers.broken, was.mcpServers.broken); assert.equal(entry.disabled, false);
  assert.ok(!readFileSync(file, "utf8").includes("secret"), "the secret moved out of the client's file");

  // what the client does afterwards, with the installed copy
  const child = spawn(entry.command, entry.args, { env: { ...process.env, ...entry.env }, stdio: ["pipe", "pipe", "ignore"] });
  const answers = new Map<number, (v: any) => void>();
  createInterface({ input: child.stdout }).on("line", l => { const m = JSON.parse(l); answers.get(m.id)!(m.result); });
  const call = (id: number, method: string, params: object) => new Promise<any>(ok => { answers.set(id, ok); child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n"); });
  assert.ok((await call(1, "tools/list", {})).tools.some((t: any) => t.name === "getNote"));
  assert.equal((await call(2, "tools/call", { name: "getNote", arguments: {} })).content[0].text, "getNote:secret");
  const waiting = call(3, "tools/call", { name: "send_note", arguments: {} });
  let q; while (!(q = hub.requests().find(r => r.status === "pending-manager"))) await new Promise(r => setTimeout(r, 50));
  hub.decideAsManager(me, q.id, true);
  assert.equal((await waiting).content[0].text, "send_note:secret");
  const closed = new Promise(ok => child.on("exit", ok)); child.stdin.end(); await closed;

  // running it again keeps the manager's choice and the original entry
  hub.setToolAsks(me, q.server, "send_note", false);
  const again = await protectClient(hub, me, dataDir, find().clients[1], rt, opts);
  assert.deepEqual(again[0].free, ["getNote", "send_note"]); assert.equal(loadProtected(dataDir).length, 1);

  assert.deepEqual(unprotectAll(hub, me, dataDir).map(r => r.restored), [true]);
  assert.equal(readFileSync(file, "utf8"), original); assert.equal(hub.registry().agents.length, 0); assert.ok(hub.verifyLog().ok);
});

test("project servers start in the project folder; unprotect leaves entries alone that someone changed", async () => {
  const { cwd, dataDir, find, hub } = setup();
  const [r] = await protectClient(hub, me, dataDir, find().clients[0], installRuntime(dataDir), { port: 0 }); assert.ok(r.ok, r.note);
  const mine = JSON.stringify({ mcpServers: { local: { command: "mine" } } }); writeFileSync(join(cwd, ".mcp.json"), mine);
  assert.deepEqual(unprotectAll(hub, me, dataDir).map(x => x.restored), [false]); assert.equal(readFileSync(join(cwd, ".mcp.json"), "utf8"), mine);
});

test("Windows: finds both Claude Desktop folders and the project whatever its slashes", () => {
  const { home, cwd } = setup(); const L = join(home, "L"), R = join(home, "R"), s = JSON.stringify({ mcpServers: { a: { command: "x" } } });
  for (const d of [join(R, "Claude"), join(L, "Packages", "Claude_abc", "LocalCache", "Roaming", "Claude")]) { mkdirSync(d, { recursive: true }); writeFileSync(join(d, "claude_desktop_config.json"), s); }
  writeFileSync(join(home, ".claude.json"), JSON.stringify({ projects: { [cwd.toUpperCase()]: { mcpServers: { b: { command: "x" } } } } }));
  const agents = findClients({ home, cwd, platform: "win32", env: { APPDATA: R, LOCALAPPDATA: L } }).clients.map(c => c.agent);
  assert.equal(agents[0], "claude-desktop"); assert.equal(agents[1], "claude-desktop-2"); assert.match(agents[2], /^claude-code-my-project-/);
});

test("protect cannot be run by an agent without a terminal; a dry run changes nothing", () => {
  const { home, cwd, file, original, root } = setup();
  const env = { ...process.env, HOME: home, USERPROFILE: home, APPDATA: join(root, "x"), LOCALAPPDATA: join(root, "x"), OPENSTATERA_DATA_DIR: join(root, "other") };
  const dry = spawnSync(process.execPath, [main, "protect", "--dry-run"], { encoding: "utf8", cwd, env });
  assert.equal(dry.status, 0, dry.stderr); assert.match(dry.stdout, /Cursor: My Notes/);
  const r = spawnSync(process.execPath, [main, "protect"], { encoding: "utf8", cwd, env, input: "\n" });
  assert.equal(r.status, 1); assert.match(r.stderr, /yourself in a terminal/); assert.equal(readFileSync(file, "utf8"), original);
});
