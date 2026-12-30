// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const main = fileURLToPath(new URL("../src/main.js", import.meta.url));
const { OPENSTATERA_CATALOG_DIR: _, ...env } = process.env;
const run = (args: string[], input = "") => spawnSync(process.execPath, [main, ...args], { encoding: "utf8", input, env });

test("demo shows every kind of decision and detects the edited log", () => {
  const r = run(["demo"]);
  assert.equal(r.status, 0, r.stderr);
  const verdicts = [...r.stdout.matchAll(/WAITING|ALLOWED|DENIED|INTACT|BROKEN/g)].map(m => m[0]);
  assert.deepEqual(verdicts, ["WAITING", "ALLOWED", "WAITING", "ALLOWED", "DENIED", "INTACT", "BROKEN"]);
});
test("rules finds labelling duties in both jurisdictions, without duplicates", () => {
  const out = run(["rules", "labelling"]).stdout;
  assert.match(out, /^EU  /m); assert.match(out, /^CN  /m);
  assert.doesNotMatch(run(["rules", "labelling", "cn"]).stdout, /^EU  /m);
  const ids = [...out.matchAll(/· (\S+)$/gm)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});
test("mcp answers over stdio with the shipped packs", () => {
  const r = run(["mcp"], JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "list_catalogs", arguments: {} } }) + "\n");
  assert.equal(JSON.parse(r.stdout).result.structuredContent.result.length, 2);
});
test("unknown command fails with help", () => {
  const r = run(["nope"]);
  assert.equal(r.status, 1); assert.match(r.stderr, /openstatera demo/);
});
