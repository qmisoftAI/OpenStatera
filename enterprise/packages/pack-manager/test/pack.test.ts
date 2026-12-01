// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { signPack, verifyPack, issueLicence, checkLicence, importIntoL0 } from "../src/index.js";

const { privateKey, publicKey } = generateKeyPairSync("ed25519");
const meta = { packId: "cn-labelling", version: "0.1.0", jurisdiction: "CN", title: "CN labelling", createdAt: "2026-12-01T00:00:00Z" };
function makePack() {
  const dir = mkdtempSync(join(tmpdir(), "pack-"));
  writeFileSync(join(dir, "cn-labelling.oscal.yaml"), "catalog: {}\n");
  writeFileSync(join(dir, "cn-labelling.library.yaml"), "urn: x\n");
  return { dir, manifest: signPack(dir, meta, privateKey) };
}

test("signed pack verifies; tampering is detected", () => {
  const { dir } = makePack();
  assert.equal(verifyPack(dir, publicKey).packId, "cn-labelling");
  appendFileSync(join(dir, "cn-labelling.library.yaml"), "evil: 1\n");
  assert.throws(() => verifyPack(dir, publicKey), /hash mismatch/);
});
test("extra files are rejected", () => {
  const { dir } = makePack();
  writeFileSync(join(dir, "extra.txt"), "x");
  assert.throws(() => verifyPack(dir, publicKey), /unlisted/);
});
test("licence: covered, expired-but-kept, released after expiry, forged", () => {
  const { manifest } = makePack();
  const lic = issueLicence({ licensee: "ACME", packs: ["cn-labelling"], validUntil: "2027-01-01T00:00:00Z", issuedAt: "2026-01-01T00:00:00Z" }, privateKey);
  assert.deepEqual(checkLicence(lic, manifest, publicKey, new Date("2026-12-02")), { ok: true, expired: false });
  assert.deepEqual(checkLicence(lic, manifest, publicKey, new Date("2028-01-01")), { ok: true, expired: true });
  const late = { ...manifest, createdAt: "2027-06-01T00:00:00Z" };
  assert.equal(checkLicence(lic, late, publicKey).ok, false);
  assert.equal(checkLicence({ ...lic, packs: ["*"] }, manifest, publicKey).ok, false);
});
test("import uploads the library file with token auth", async () => {
  const { dir, manifest } = makePack();
  let seen = "";
  await importIntoL0(dir, manifest, { baseUrl: "https://ciso.local", token: "t", fetchImpl: (async (u: any, i: any) => {
    seen = `${i.method} ${u} ${i.headers.Authorization}`; return new Response("{}", { status: 201 }); }) as typeof fetch });
  assert.equal(seen, "POST https://ciso.local/api/stored-libraries/upload/ Token t");
});
