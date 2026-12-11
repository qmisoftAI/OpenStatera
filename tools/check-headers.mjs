// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
// Checks that every source file carries the SPDX header of its licence.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
// Option B (D-10.25): all code Apache-2.0, open content CC BY-SA 4.0.
const rules = [
  { dir: "community/packages", id: "Apache-2.0" },
  { dir: "community/packs", id: "CC-BY-SA-4.0" },
  { dir: "tools", id: "Apache-2.0" }
];
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n);
  if (["node_modules", "dist"].includes(n)) return [];
  return statSync(p).isDirectory() ? walk(p) : [p]; });
let bad = 0;
for (const r of rules) for (const f of walk(r.dir).filter(f => /\.(ts|mjs|js)$|\.oscal\.ya?ml$/.test(f))) {
  const head = readFileSync(f, "utf8").slice(0, 400);
  const ids = Array.isArray(r.id) ? r.id : [r.id];
  if (!ids.some(id => head.includes(`SPDX-License-Identifier: ${id}`))) { console.error(`missing/wrong SPDX header: ${f}`); bad++; }
}
console.log(bad ? `${bad} file(s) without correct header` : "all headers ok");
process.exit(bad ? 1 : 0);
