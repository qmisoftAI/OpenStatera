// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
// Boundary: nothing may import CISO Assistant code (it runs as a separate program, AGPL-3.0 by intuitem).
// Commercial modules of third parties live outside this repository and talk to OpenStatera only via API/MCP.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n);
  if (["node_modules", "dist"].includes(n)) return [];
  return statSync(p).isDirectory() ? walk(p) : [p]; });
let bad = 0;
for (const f of [...walk("community"), ...walk("tools")].filter(f => /\.(ts|mjs|js)$/.test(f))) {
  if (/ciso[-_]assistant[-_]community\/|from\s+["']ciso/i.test(readFileSync(f, "utf8"))) { console.error(`imports CISO Assistant code: ${f}`); bad++; }
}
console.log(bad ? `${bad} boundary violation(s)` : "boundaries ok");
process.exit(bad ? 1 : 0);
