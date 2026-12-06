#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
// Small CLI for the local prototype. Config via environment:
//   OPENSTATERA_L0_URL   e.g. https://localhost:8443
//   OPENSTATERA_L0_TOKEN personal access token of a restricted service user
// Self-signed TLS (Caddy "tls internal"): set NODE_EXTRA_CA_CERTS to Caddy's root.crt.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { CisoAssistantAdapter } from "./index.js";

const [, , cmd, arg] = process.argv;
const usage = "usage: openstatera-l0 frameworks | install <library.yaml>";
if (!cmd) { console.error(usage); process.exit(2); }
const baseUrl = process.env.OPENSTATERA_L0_URL ?? "https://localhost:8443";
const token = process.env.OPENSTATERA_L0_TOKEN ?? "";
const l0 = new CisoAssistantAdapter({ baseUrl, token });

try {
  if (cmd === "frameworks") {
    for (const f of await l0.listFrameworks()) console.log(`${f.name}\t${f.urn ?? f.id}`);
  } else if (cmd === "install" && arg) {
    const urn = await l0.installLibrary(readFileSync(arg, "utf8"), basename(arg));
    console.log(`installed ${urn}`);
  } else { console.error(usage); process.exit(2); }
} catch (e) {
  console.error(String(e instanceof Error ? e.message : e)); process.exit(1);
}
