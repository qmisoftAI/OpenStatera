#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { ADAPTERS, importEvidence, type ControlMap } from "./index.js";

const USAGE = `usage:
  openstatera-evidence adapters
  openstatera-evidence import <results.json> --system <inventory-id> --out <assessment-results.json>
                       [--adapter auto|${ADAPTERS.map(a => a.id).join("|")}] [--map <control-map.yaml>] [--tool-version <v>]`;

const [, , cmd, ...rest] = process.argv;
const flag = (n: string) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };

if (cmd === "adapters") {
  for (const a of ADAPTERS) console.log(`${a.id.padEnd(10)} ${a.name}`);
} else if (cmd === "import" && rest[0] && !rest[0].startsWith("--")) {
  const system = flag("system"), out = flag("out");
  if (!system || !out) { console.error(USAGE); process.exit(2); }
  const input = JSON.parse(readFileSync(rest[0], "utf8"));
  const mapFile = flag("map");
  const map = mapFile ? (parse(readFileSync(mapFile, "utf8")) as ControlMap) : undefined;
  try {
    const r = importEvidence(input, { system, map, adapter: flag("adapter"), toolVersion: flag("tool-version") });
    writeFileSync(out, JSON.stringify(r.doc, null, 2));
    const s = r.summary;
    console.log(`adapter ${r.adapter}: ${s.tests} test results -> ${s.findings} findings (${s.satisfied} satisfied, ${s.notSatisfied} not satisfied), ${s.undetermined} for human review`);
    if (s.controls.length) console.log(`controls: ${s.controls.join(", ")}`);
    console.log(`written ${out}`);
  } catch (e) { console.error(`error: ${(e as Error).message}`); process.exit(1); }
} else { console.error(USAGE); process.exit(2); }
