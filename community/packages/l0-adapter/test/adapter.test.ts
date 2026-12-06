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

test("installLibrary uploads, then imports by URN", async () => {
  const seen: string[] = [];
  const f = (async (url: URL | string, init?: RequestInit) => {
    seen.push(`${init?.method} ${new URL(String(url)).pathname}`);
    return new Response(JSON.stringify({ status: "success" }), { status: 200 });
  }) as typeof fetch;
  const a = new CisoAssistantAdapter({ baseUrl: "https://ciso.local", token: "t", fetchImpl: f });
  const urn = await a.installLibrary("urn: urn:openstatera:risk:library:x\nlocale: en\n");
  assert.equal(urn, "urn:openstatera:risk:library:x");
  assert.deepEqual(seen, ["POST /api/stored-libraries/upload/",
    "POST /api/stored-libraries/urn%3Aopenstatera%3Arisk%3Alibrary%3Ax/import/"]);
});

test("pagination may not leave the allowlist", async () => {
  const a = new CisoAssistantAdapter({ baseUrl: "https://ciso.local", token: "x", fetchImpl: fakeFetch({
    "/api/frameworks/": { results: [], next: "https://evil.example/api/frameworks/?page=2" } }) });
  await assert.rejects(a.listFrameworks(), /allowlist/);
});
