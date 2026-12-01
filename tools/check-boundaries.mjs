// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
// Licence boundary: enterprise/ must never import community/ code or @openstatera/* packages,
// and nothing may import CISO Assistant code.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n);
  if (["node_modules", "dist"].includes(n)) return [];
  return statSync(p).isDirectory() ? walk(p) : [p]; });
let bad = 0;
for (const f of walk("enterprise").filter(f => /\.(ts|mjs|js|json)$/.test(f))) {
  const s = readFileSync(f, "utf8");
  if (/from\s+["'][^"']*(community\/|@openstatera\/)/.test(s) || /"@openstatera\//.test(s)) { console.error(`enterprise imports community code: ${f}`); bad++; }
}
for (const f of [...walk("community"), ...walk("enterprise")].filter(f => /\.(ts|mjs|js)$/.test(f))) {
  if (/ciso[-_]assistant[-_]community\/|from\s+["']ciso/i.test(readFileSync(f, "utf8"))) { console.error(`imports CISO Assistant code: ${f}`); bad++; }
}
console.log(bad ? `${bad} boundary violation(s)` : "licence boundaries ok");
process.exit(bad ? 1 : 0);
