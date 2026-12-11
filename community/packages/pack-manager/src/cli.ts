#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { readFileSync } from "node:fs";
import { verifyPack, checkLicence, importIntoL0, type LicenceKey } from "./index.js";

const [, , cmd, dir] = process.argv;
const pub = process.env.OPENSTATERA_PACK_PUBKEY_FILE;
if (!cmd || !dir || !pub || !["verify", "import"].includes(cmd)) {
  console.error("usage: OPENSTATERA_PACK_PUBKEY_FILE=key.pem [OPENSTATERA_LICENCE_FILE=licence.json] openstatera-pack verify|import <pack-dir>");
  console.error("Open packs need only the publisher's public key; a licence file is needed only for packs a provider sells by subscription.");
  process.exit(2);
}
const publicKey = readFileSync(pub, "utf8");
const manifest = verifyPack(dir, publicKey);
const licFile = process.env.OPENSTATERA_LICENCE_FILE;
let note = " (open pack: signature verified)";
if (licFile) {
  const lic = checkLicence(JSON.parse(readFileSync(licFile, "utf8")) as LicenceKey, manifest, publicKey);
  if (!lic.ok) { console.error(`licence: ${lic.reason}`); process.exit(1); }
  note = lic.expired ? " (subscription ended – last versions remain usable, no new updates)" : " (subscription pack: licence valid)";
}
console.log(`pack ${manifest.packId} ${manifest.version} verified${note}`);
if (cmd === "import") {
  const baseUrl = process.env.OPENSTATERA_L0_URL, token = process.env.OPENSTATERA_L0_TOKEN;
  if (!baseUrl || !token) { console.error("OPENSTATERA_L0_URL and OPENSTATERA_L0_TOKEN required"); process.exit(2); }
  await importIntoL0(dir, manifest, { baseUrl, token });
  console.log("imported into CISO Assistant");
}
