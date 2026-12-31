// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
// Writes the rule packs as CISO Assistant libraries to community/ciso-assistant.
// With --check it writes nothing and fails if a committed file is out of date.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { oscalToCisoLibrary } from "../community/packages/converter/dist/src/index.js";
const out = "community/ciso-assistant";
const libraries = [
  { pack: "eu-ai-act.oscal.yaml", libraryId: "eu-ai-act-omnibus" },
  { pack: "cn-gb45438-labelling.oscal.yaml", libraryId: "cn-ai-labelling" }
];
const check = process.argv.includes("--check");
let stale = 0;
mkdirSync(out, { recursive: true });
for (const { pack, libraryId } of libraries) {
  const file = join(out, `${libraryId}.yaml`);
  const text = "# SPDX-License-Identifier: CC-BY-SA-4.0\n# Copyright 2026 The OpenStatera Authors\n"
    + `# Generated from community/packs/${pack} with "npm run libraries". Draft, legal review pending. Not legal advice.\n`
    + stringify(oscalToCisoLibrary(parse(readFileSync(join("community/packs", pack), "utf8")), { libraryId }));
  if (!check) { writeFileSync(file, text); console.log(`written ${file}`); continue; }
  let current = ""; try { current = readFileSync(file, "utf8").replaceAll("\r\n", "\n"); } catch { /* missing counts as out of date */ }
  if (current !== text) { console.error(`out of date: ${file} – run "npm run libraries"`); stale++; }
}
if (check && !stale) console.log("CISO Assistant libraries ok");
process.exit(stale ? 1 : 0);
