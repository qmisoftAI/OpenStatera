#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
import { readFileSync, writeFileSync } from "node:fs";
import { parse, stringify } from "yaml";
import { validateCatalog } from "@openstatera/oscal-profile";
import { oscalToCisoLibrary } from "./index.js";

const [, , input, output, libraryId] = process.argv;
if (!input || !output || !libraryId) {
  console.error("usage: openstatera-convert <catalog.oscal.yaml> <library.yaml> <library-id>");
  process.exit(2);
}
const doc = parse(readFileSync(input, "utf8"));
const issues = validateCatalog(doc);
for (const i of issues) console.error(`${i.level.toUpperCase()} ${i.path}: ${i.message}`);
if (issues.some(i => i.level === "error")) process.exit(1);
writeFileSync(output, stringify(oscalToCisoLibrary(doc, { libraryId })));
console.log(`written ${output}`);
