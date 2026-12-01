// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { validateCatalog } from "@openstatera/oscal-profile";
import { oscalToCisoLibrary } from "../src/index.js";

const packPath = fileURLToPath(new URL("../../../../packs/eu-ai-act-basic.oscal.yaml", import.meta.url));

test("community EU AI Act pack validates without errors", () => {
  const doc = parse(readFileSync(packPath, "utf8"));
  const errors = validateCatalog(doc).filter(i => i.level === "error");
  assert.deepEqual(errors, []);
});

test("pack converts to a CISO Assistant library", () => {
  const doc = parse(readFileSync(packPath, "utf8"));
  const lib: any = oscalToCisoLibrary(doc, { libraryId: "eu-ai-act-basic" });
  assert.equal(lib.urn, "urn:openstatera:risk:library:eu-ai-act-basic");
  const nodes = lib.objects.framework.requirement_nodes;
  assert.ok(nodes.length >= 5);
  assert.ok(nodes.every((n: any) => n.urn.startsWith("urn:openstatera:risk:req_node:eu-ai-act-basic:")));
  const child = nodes.find((n: any) => n.assessable);
  assert.ok(child.parent_urn, "controls hang under their group");
  assert.match(child.annotation, /jurisdiction: EU/);
});
