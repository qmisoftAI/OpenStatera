// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
// Assembles the single npm package "openstatera" in build/npm: compiled code, rule packs and licences.
// The @openstatera/* workspace packages are bundled, so only one package has to be published.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const out = join("build", "npm"), pkgs = "community/packages";
const json = f => JSON.parse(readFileSync(f, "utf8"));
const save = (f, v) => writeFileSync(f, JSON.stringify(v, null, 2) + "\n");
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "packs"), { recursive: true });

const cli = json(join(pkgs, "cli", "package.json"));
const bundled = Object.keys(cli.dependencies);
const external = {};
for (const name of bundled) {
  const dir = join(pkgs, name.split("/")[1]), to = join(out, "node_modules", name), p = json(join(dir, "package.json"));
  cpSync(join(dir, "dist", "src"), join(to, "dist", "src"), { recursive: true });
  save(join(to, "package.json"), p);
  for (const [dep, range] of Object.entries(p.dependencies ?? {})) {
    if (bundled.includes(dep)) continue;
    if (dep.startsWith("@openstatera/")) throw new Error(`${name} needs ${dep} – add it to the cli dependencies`);
    external[dep] = range;
  }
}
cpSync(join(pkgs, "cli", "dist", "src"), join(out, "dist", "src"), { recursive: true });
for (const f of readdirSync("community/packs").filter(f => f !== "eu-ai-act-basic.oscal.yaml")) cpSync(join("community/packs", f), join(out, "packs", f));
for (const f of ["LICENSE", "NOTICE", "LICENSING.md"]) cpSync(f, join(out, f));
// Relative links and images of the README do not work on npmjs.com.
const base = "https://github.com/qmisoftAI/OpenStatera";
writeFileSync(join(out, "README.md"), readFileSync("README.md", "utf8")
  .replace(/!\[([^\]]*)\]\((?!https?:)([^)]+)\)/g, `![$1](${base}/raw/main/$2)`)
  .replace(/(?<!!)\[([^\]]*)\]\((?!https?:|#)([^)]+)\)/g, `[$1](${base}/blob/main/$2)`));
save(join(out, "package.json"), { ...cli,
  license: "Apache-2.0 AND CC-BY-SA-4.0",
  mcpName: "io.github.qmisoftAI/openstatera",
  repository: { type: "git", url: `git+${base}.git` }, homepage: `${base}#readme`, bugs: `${base}/issues`,
  keywords: ["mcp", "mcp-server", "ai-governance", "ai-agents", "eu-ai-act", "china", "gb-45438", "oscal", "compliance", "audit-log"],
  engines: { node: ">=22" }, files: ["dist", "packs", "LICENSING.md", "NOTICE"],
  dependencies: { ...cli.dependencies, ...external }, bundleDependencies: bundled });
console.log(`${out}: ${cli.name} ${cli.version}`);
