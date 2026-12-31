// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { startApprovalPage } from "../src/approval-page.js";
import { GovernanceHub } from "../src/hub.js";
import { launch } from "../src/launch.js";
import { HubProxy } from "../src/proxy.js";
import { Upstream } from "../src/upstream.js";

const PASS = "correct horse battery", me = userInfo().username;
const fake = fileURLToPath(new URL("./fake-mcp-server.js", import.meta.url));
const govern = fileURLToPath(new URL("../src/govern.js", import.meta.url));
function setup() {
  const dir = mkdtempSync(join(tmpdir(), "passcode-")); const boss = new GovernanceHub(dir);
  boss.init(me, "Boss");
  boss.registerAgent(me, { id: "a", name: "a", purpose: "t", owner: "boss", kind: "agent", riskClass: "minimal" });
  boss.registerServer(me, { id: "wf", name: "wf", purpose: "t", owner: "boss", riskClass: "minimal",
    tools: [{ name: "run", reversible: true, personalData: false }, { name: "send", reversible: false, personalData: true }] });
  boss.grant(me, { agent: "a", server: "wf", tool: "*", days: 5, reason: "t" });
  boss.setPasscode(me, PASS);
  const tamper = (file: string, change: (v: any) => void) => { const f = join(dir, file), v = JSON.parse(readFileSync(f, "utf8")); change(v); writeFileSync(f, JSON.stringify(v)); };
  return { dir, boss, hub: new GovernanceHub(dir), tamper };
}

test("same OS user without the passcode cannot approve or change anything", () => {
  const { dir, boss, hub } = setup(); const q = hub.request("a", "wf", "send", {}, "");
  assert.throws(() => hub.decideAsManager(me, q.id, true), /passcode required/);
  assert.throws(() => hub.grant(me, { agent: "a", server: "wf", tool: "*", days: 1, reason: "x" }), /passcode required/);
  assert.throws(() => hub.setPasscode(me, "another passcode"), /passcode required/);
  assert.throws(() => hub.unlock("wrong passcode"), /wrong passcode/);
  const cli = spawnSync(process.execPath, [govern, "approve", q.id], { encoding: "utf8", input: PASS + "\n", env: { ...process.env, OPENSTATERA_DATA_DIR: dir } });
  assert.equal(cli.status, 1); assert.match(cli.stderr, /typed by a person/);
  assert.equal(hub.get(q.id)!.status, "pending-manager");
  boss.decideAsManager(me, q.id, true); assert.equal(hub.startExecution("a", q.id).status, "executing");
});

test("edited files do not count as approval, grant or inventory", () => {
  const { boss, hub, tamper } = setup();
  const q = hub.request("a", "wf", "send", { to: "x" }, "");
  for (const status of ["approved", "allowed"]) {
    tamper("requests.json", v => { v[0].status = status; v[0].decidedBy = me; v[0].decidedAt = new Date().toISOString(); });
    assert.throws(() => hub.startExecution("a", q.id), /not given by a person/);
  }
  tamper("requests.json", v => { v[0].status = "pending-manager"; });
  boss.decideAsManager(me, q.id, true);
  tamper("requests.json", v => { v[0].args = { to: "everyone" }; });
  assert.throws(() => hub.startExecution("a", q.id), /not given by a person/, "approved arguments cannot be exchanged");

  tamper("grants.json", v => { v[0].expiresAt = "2099-01-01T00:00:00.000Z"; });
  assert.equal(hub.evaluate("a", "wf", "run").decision, "queue");
  tamper("registry.json", v => { v.servers[0].tools[1].reversible = true; });
  assert.equal(hub.evaluate("a", "wf", "send").decision, "deny");
  assert.throws(() => boss.grant(me, { agent: "a", server: "wf", tool: "run", days: 1, reason: "x" }), /changed outside/, "a manager action must not sign foreign changes");
});

test("an approval runs once, a revoked grant stays revoked, a swapped key is refused", () => {
  const { boss, hub, tamper } = setup(); const q = hub.request("a", "wf", "send", {}, "");
  boss.decideAsManager(me, q.id, true); hub.startExecution("a", q.id); hub.finishExecution(q.id, true);
  tamper("requests.json", v => { v[0].status = "approved"; });
  assert.throws(() => hub.startExecution("a", q.id), /not given by a person/);
  boss.revokeAgent(me, "a"); tamper("grants.json", v => { v[0].status = "active"; });
  assert.equal(hub.evaluate("a", "wf", "run").decision, "queue");
  const other = setup(); tamper("approver.json", v => { Object.assign(v, JSON.parse(readFileSync(join(other.dir, "approver.json"), "utf8"))); });
  assert.throws(() => hub.unlock(PASS), /replaced/);
});

test("the passcode can be changed; the old one stops working", () => {
  const { dir, boss, hub } = setup();
  assert.throws(() => boss.setPasscode(me, "next passcode", "nonsense"), /wrong passcode/);
  boss.setPasscode(me, "next passcode", PASS);
  assert.throws(() => hub.unlock(PASS), /wrong passcode/); hub.unlock("next passcode");
  assert.equal(new GovernanceHub(dir).evaluate("a", "wf", "run").decision, "allow", "existing grants stay valid");
});

test("check warns while no passcode is set", () => {
  const hub = new GovernanceHub(mkdtempSync(join(tmpdir(), "nopass-"))); hub.init("Anna Müller", "Anna");
  assert.ok(hub.check().findings.some(f => f.level === "warning" && /passcode/.test(f.what)));
});

test("a waiting call goes on by itself after approval; rejected and cancelled calls do not run", async () => {
  const { boss, hub } = setup();
  const p = new HubProxy(hub, { agent: "a", plainNames: true, waitSeconds: 20, servers: { wf: { command: process.execPath, args: [fake] } } });
  const rpc = (id: number, name: string) => p.handle({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: { n: id } } }) as Promise<any>;
  const pending = () => boss.requests().find(q => q.status === "pending-manager")!;
  try {
    assert.ok((await p.listTools()).some(t => t.name === "send"), "names stay as the server gave them");
    assert.equal((await rpc(1, "run")).result.isError, false);
    let r = rpc(2, "send"); boss.decideAsManager(me, pending().id, true);
    assert.equal((await r).result.content[0].text, 'send:{"n":2}');
    r = rpc(3, "send"); boss.decideAsManager(me, pending().id, false);
    assert.match((await r).result.content[0].text, /^DENIED: rejected/);
    r = rpc(4, "send"); const id = pending().id; await p.handle({ jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 4 } });
    assert.match((await r).result.content[0].text, /NOT EXECUTED/); boss.decideAsManager(me, id, true);
    assert.equal(hub.get(id)!.status, "approved", "a cancelled call is not run behind the agent's back");
  } finally { p.stop(); }
});

test("approval page: passcode, cross-site protection, decisions", async () => {
  const { dir, hub } = setup(); const s = await startApprovalPage(dir, me, 0); const port = (s.address() as { port: number }).port;
  const url = `http://127.0.0.1:${port}`;
  const post = (path: string, data: unknown, headers: Record<string, string> = {}) =>
    fetch(url + path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(data) });
  try {
    const q = hub.request("a", "wf", "send", { html: "<img src=x onerror=alert(1)>" }, "");
    assert.equal((await fetch(url + "/api/state")).status, 401);
    assert.equal((await post("/api/decide", { id: q.id, approve: true })).status, 401);
    assert.equal((await post("/api/login", { passcode: PASS }, { origin: "https://evil.example" })).status, 403);
    const rebound = await new Promise<number>(ok => httpRequest({ port, host: "127.0.0.1", path: "/", headers: { host: `evil.example:${port}` } }, r => { r.resume(); ok(r.statusCode!); }).end());
    assert.equal(rebound, 403);
    assert.equal((await fetch(url + "/api/login", { method: "POST", body: "{}" })).status, 415);
    const login = await post("/api/login", { passcode: PASS }); assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie")!; assert.match(cookie, /HttpOnly; SameSite=Strict/);
    const auth = { cookie: cookie.split(";")[0] };
    const state = await (await fetch(url + "/api/state", { headers: auth })).json() as any;
    assert.equal(state.pending[0].id, q.id);
    assert.equal((await post("/api/decide", { id: q.id, approve: true }, auth)).status, 200);
    assert.equal(hub.startExecution("a", q.id).status, "executing");
    await post("/api/tool", { server: "wf", tool: "send", ask: false }, auth);
    assert.equal(hub.evaluate("a", "wf", "send").decision, "allow");
    for (let i = 0; i < 5; i++) assert.equal((await post("/api/login", { passcode: "guess" })).status, 401);
    assert.equal((await post("/api/login", { passcode: PASS })).status, 429);
  } finally { s.closeAllConnections(); s.close(); }
});

test("several processes write at the same time without losing entries or breaking the log", async () => {
  const { dir, hub } = setup(); const mod = new URL("../src/hub.js", import.meta.url).href;
  const code = `const {GovernanceHub}=await import(${JSON.stringify(mod)});const h=new GovernanceHub(process.argv[1]);for(let i=0;i<20;i++)h.request("a","wf","run",{i},"");`;
  const codes = await Promise.all([1, 2, 3, 4].map(() => new Promise(ok => spawn(process.execPath, ["--input-type=module", "-e", code, dir], { stdio: "inherit" }).on("exit", ok))));
  assert.deepEqual(codes, [0, 0, 0, 0]); assert.equal(hub.requests().length, 80); assert.ok(hub.verifyLog().ok);
});

test("start programs: unchanged outside Windows; a .cmd file gets its arguments unchanged on Windows", async () => {
  assert.deepEqual(launch("npx", ["-y", "a b"], "linux"), { file: "npx", args: ["-y", "a b"], verbatim: false });
  if (process.platform !== "win32") return;
  const dir = mkdtempSync(join(tmpdir(), "with space ")), echo = join(dir, "echo.mjs"), args = ["a b", 'q"q', "100%PATH%", "x&y|z", "^!", "end\\"];
  writeFileSync(echo, `import {createInterface} from "node:readline";createInterface({input:process.stdin}).on("line",l=>{const m=JSON.parse(l);if(m.id!==undefined)console.log(JSON.stringify({jsonrpc:"2.0",id:m.id,result:{tools:process.argv.slice(2).map(name=>({name}))}}))})`);
  writeFileSync(join(dir, "tool.cmd"), `@echo off\r\n"${process.execPath}" "${echo}" %*\r\n`);
  const u = new Upstream("t", { command: join(dir, "tool"), args });
  try { assert.deepEqual((await u.tools()).map(t => t.name), args); } finally { u.stop(); }
});
