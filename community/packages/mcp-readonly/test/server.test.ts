// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { ReadOnlyGovernanceServer, loadCatalogs } from "../src/server.js";

const dir = fileURLToPath(new URL("../../../../packs/", import.meta.url));
const s = new ReadOnlyGovernanceServer(loadCatalogs(dir));
const call = (name: string, args = {}) => s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) as any;

test("initialize and tools/list", () => {
  const init: any = s.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  assert.equal(init.result.serverInfo.name, "openstatera-readonly");
  const list: any = s.handle({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.deepEqual(list.result.tools.map((t: any) => t.name), ["list_catalogs", "find_controls", "get_control"]);
});
test("find transparency obligations for deployers in the EU", () => {
  const r = call("find_controls", { jurisdiction: "EU", obligationType: "transparency" });
  assert.equal(r.result.isError, false);
  assert.ok(r.result.structuredContent.result.length >= 1);
});
test("unknown control returns tool error, not protocol error", () => {
  const r = call("get_control", { id: "nope" });
  assert.equal(r.result.isError, true);
});
test("notifications get no response; unknown methods fail", () => {
  assert.equal(s.handle({ jsonrpc: "2.0", method: "notifications/initialized" }), undefined);
  assert.equal((s.handle({ jsonrpc: "2.0", id: 9, method: "x" }) as any).error.code, -32601);
});
test("China labelling pack is loaded and bilingual", () => {
  const found = call("find_controls", { jurisdiction: "CN", obligationType: "labelling" });
  assert.ok(found.result.structuredContent.result.length >= 4);
  const r = call("get_control", { id: "cn-lbl-implicit" });
  assert.equal(r.result.isError, false);
  const c = r.result.structuredContent.result;
  assert.match(c.statement, /metadata/);
  assert.match(c.translations["zh-Hans"], /元数据/);
});
test("every tool and parameter is described", () => {
  const list: any = s.handle({ jsonrpc: "2.0", id: 3, method: "tools/list" });
  for (const t of list.result.tools) {
    assert.equal(t.annotations.readOnlyHint, true);
    for (const p of Object.values<any>(t.inputSchema.properties)) assert.ok(p.description);
  }
});
test("misspelled filters are refused instead of ignored", () => {
  assert.match(call("find_controls", { role: "deployer" }).result.content[0].text, /unknown argument 'role'.*legalRole/);
  assert.match(call("find_controls", { jurisdiction: "Europe" }).result.content[0].text, /use one of: EU/);
  assert.equal(call("find_controls", { limit: 0 }).result.isError, true);
  assert.equal(call("find_controls", { limit: 3 }).result.structuredContent.result.length, 3);
});
