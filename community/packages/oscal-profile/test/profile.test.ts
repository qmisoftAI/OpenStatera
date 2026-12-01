// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { NS, validateCatalog, ourProp, allControls } from "../src/index.js";

const base = () => ({ catalog: {
  uuid: "5f6a1c2e-1b2c-4d3e-8f90-123456789abc",
  metadata: { title: "t", version: "0.1.0", "oscal-version": "1.1.2", "last-modified": "2026-12-01T00:00:00Z" },
  controls: [{ id: "cn-gb45438-explicit-label", title: "Explicit label", props: [
    { name: "jurisdiction", ns: NS, value: "CN" },
    { name: "obligation-type", ns: NS, value: "labelling" },
    { name: "in-force-from", ns: NS, value: "2025-09-01" },
    { name: "source-ref", ns: NS, value: "GB 45438-2025" } ] }] } });

test("valid catalog has no errors", () => {
  const issues = validateCatalog(base());
  assert.deepEqual(issues.filter(i => i.level === "error"), []);
});
test("unknown namespaced name is an error", () => {
  const c = base(); c.catalog.controls[0].props.push({ name: "foo", ns: NS, value: "x" });
  assert.ok(validateCatalog(c).some(i => i.level === "error" && i.message.includes("unknown name")));
});
test("bad value and bad date are errors", () => {
  const c = base(); c.catalog.controls[0].props[0].value = "XX"; c.catalog.controls[0].props[2].value = "1.9.2025";
  assert.equal(validateCatalog(c).filter(i => i.level === "error").length, 2);
});
test("custom top-level control key is rejected", () => {
  const c: any = base(); c.catalog.controls[0].jurisdiction = "CN";
  assert.ok(validateCatalog(c).some(i => i.message.includes("not allowed")));
});
test("helpers read our props", () => {
  const c = base().catalog;
  assert.equal(ourProp([...allControls(c)][0], "jurisdiction"), "CN");
});
