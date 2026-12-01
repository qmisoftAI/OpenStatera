// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { CisoAssistantAdapter, L0Error } from "../src/index.js";

const fakeFetch = (pages: Record<string, unknown>, seen: string[] = []) =>
  (async (url: URL | string, init?: RequestInit) => {
    const u = String(url); seen.push(`${init?.method} ${u} ${(init?.headers as any)?.Authorization}`);
    const body = pages[new URL(u).pathname + new URL(u).search];
    return new Response(body === undefined ? "" : JSON.stringify(body), { status: body === undefined ? 404 : 200 });
  }) as typeof fetch;

test("rejects plain http for remote hosts", () => {
  assert.throws(() => new CisoAssistantAdapter({ baseUrl: "http://example.com", token: "t" }), L0Error);
});

test("lists frameworks across pages with token auth", async () => {
  const seen: string[] = [];
  const a = new CisoAssistantAdapter({ baseUrl: "https://ciso.local", token: "abc", fetchImpl: fakeFetch({
    "/api/frameworks/": { results: [{ id: "1", name: "EU AI Act" }], next: "https://ciso.local/api/frameworks/?page=2" },
    "/api/frameworks/?page=2": { results: [{ id: "2", name: "ISO 27001" }], next: null }
  }, seen) });
  const fws = await a.listFrameworks();
  assert.deepEqual(fws.map(f => f.name), ["EU AI Act", "ISO 27001"]);
  assert.ok(seen.every(s => s.endsWith("Token abc")));
});

test("pagination may not leave the allowlist", async () => {
  const a = new CisoAssistantAdapter({ baseUrl: "https://ciso.local", token: "x", fetchImpl: fakeFetch({
    "/api/frameworks/": { results: [], next: "https://evil.example/api/frameworks/?page=2" } }) });
  await assert.rejects(a.listFrameworks(), /allowlist/);
});
