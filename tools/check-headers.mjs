// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
// Checks that every source file carries the SPDX header of its layer.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const rules = [
  { dir: "community", id: "AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial" },
  { dir: "enterprise", id: "LicenseRef-FCL-1.0-ALv2" },
  { dir: "tools", id: "AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial" }
];
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n);
  if (["node_modules", "dist"].includes(n)) return [];
  return statSync(p).isDirectory() ? walk(p) : [p]; });
let bad = 0;
for (const r of rules) for (const f of walk(r.dir).filter(f => /\.(ts|mjs|js)$|\.oscal\.ya?ml$/.test(f))) {
  if (!readFileSync(f, "utf8").slice(0, 400).includes(`SPDX-License-Identifier: ${r.id}`)) { console.error(`missing/wrong SPDX header: ${f}`); bad++; }
}
console.log(bad ? `${bad} file(s) without correct header` : "all headers ok");
process.exit(bad ? 1 : 0);
