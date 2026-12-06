// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
// Checks that every source file carries the SPDX header of its layer.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const L1 = "AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial";
const rules = [
  { dir: "community/packages", id: L1 },
  // open content: CC BY-SA 4.0; v0.1 EU basic pack stays AGPL as published
  { dir: "community/packs", id: ["CC-BY-SA-4.0", L1] },
  { dir: "enterprise", id: "LicenseRef-FCL-1.0-ALv2" },
  { dir: "tools", id: L1 }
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
