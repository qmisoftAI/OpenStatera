// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
/**
 * Content packs (L2) are data, distributed separately and imported through the L0 API.
 * Integrity: Ed25519 signature over the manifest; manifest lists SHA-256 of every file.
 * Licence: offline licence key (Ed25519-signed JSON). No phone-home.
 * After expiry: packs created before validUntil stay importable ("keep last version").
 * NOTE: this package must not import anything from community/ (licence boundary).
 */
import { createHash, createPrivateKey, createPublicKey, sign, verify, type KeyObject } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export interface PackFile { path: string; sha256: string; }
export interface Manifest {
  packId: string; version: string; jurisdiction: string; title: string;
  createdAt: string; formatVersion: 1; files: PackFile[];
}
export interface LicencePayload { licensee: string; packs: string[]; validUntil: string; issuedAt: string; }
export interface LicenceKey extends LicencePayload { signature: string; }

const MANIFEST = "manifest.json";
const SIGNATURE = "manifest.sig";

const sha256 = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");
const canonical = (o: unknown): string => JSON.stringify(o, Object.keys(o as object).sort());
const key = (pem: string | KeyObject, kind: "public" | "private") =>
  typeof pem !== "string" ? pem : kind === "public" ? createPublicKey(pem) : createPrivateKey(pem);

function listFiles(dir: string, base = dir): string[] {
  return readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? listFiles(p, base) : [relative(base, p).split("\\").join("/")];
  }).filter(f => f !== MANIFEST && f !== SIGNATURE).sort();
}

/** Licensor-side: write manifest + signature for a pack directory. */
export function signPack(dir: string, meta: Omit<Manifest, "files" | "formatVersion">, privateKey: string | KeyObject): Manifest {
  const manifest: Manifest = { ...meta, formatVersion: 1,
    files: listFiles(dir).map(path => ({ path, sha256: sha256(readFileSync(join(dir, path))) })) };
  const bytes = Buffer.from(JSON.stringify(manifest, null, 2));
  writeFileSync(join(dir, MANIFEST), bytes);
  writeFileSync(join(dir, SIGNATURE), sign(null, bytes, key(privateKey, "private")).toString("base64"));
  return manifest;
}

/** Customer-side: verify signature and file hashes. Throws on any mismatch. */
export function verifyPack(dir: string, publicKey: string | KeyObject): Manifest {
  const bytes = readFileSync(join(dir, MANIFEST));
  const sig = Buffer.from(readFileSync(join(dir, SIGNATURE), "utf8").trim(), "base64");
  if (!verify(null, bytes, key(publicKey, "public"), sig)) throw new Error("pack signature invalid");
  const manifest = JSON.parse(bytes.toString("utf8")) as Manifest;
  const listed = new Set(manifest.files.map(f => f.path));
  for (const f of manifest.files) {
    if (f.path.includes("..")) throw new Error(`invalid path ${f.path}`);
    if (sha256(readFileSync(join(dir, f.path))) !== f.sha256) throw new Error(`hash mismatch: ${f.path}`);
  }
  for (const f of listFiles(dir)) if (!listed.has(f)) throw new Error(`unlisted file in pack: ${f}`);
  return manifest;
}

export function issueLicence(payload: LicencePayload, privateKey: string | KeyObject): LicenceKey {
  const signature = sign(null, Buffer.from(canonical(payload)), key(privateKey, "private")).toString("base64");
  return { ...payload, signature };
}

export type LicenceResult = { ok: true; expired: boolean } | { ok: false; reason: string };

export function checkLicence(lic: LicenceKey, manifest: Manifest, publicKey: string | KeyObject, now = new Date()): LicenceResult {
  const { signature, ...payload } = lic;
  if (!verify(null, Buffer.from(canonical(payload)), key(publicKey, "public"), Buffer.from(signature, "base64")))
    return { ok: false, reason: "licence signature invalid" };
  if (!lic.packs.includes("*") && !lic.packs.includes(manifest.packId))
    return { ok: false, reason: `pack ${manifest.packId} not covered by licence` };
  const validUntil = new Date(lic.validUntil);
  if (new Date(manifest.createdAt) > validUntil)
    return { ok: false, reason: "pack was released after the subscription ended" };
  return { ok: true, expired: now > validUntil };
}

/** Minimal REST upload to L0 (own client – no dependency on community packages). */
export async function importIntoL0(dir: string, manifest: Manifest, opt: {
  baseUrl: string; token: string; uploadPath?: string; libraryFile?: string; fetchImpl?: typeof fetch;
}): Promise<void> {
  const base = new URL(opt.baseUrl);
  if (base.protocol !== "https:" && !["localhost", "127.0.0.1", "::1"].includes(base.hostname))
    throw new Error("L0 baseUrl must use https");
  const file = opt.libraryFile ?? manifest.files.find(f => f.path.endsWith(".library.yaml"))?.path;
  if (!file) throw new Error("pack contains no *.library.yaml");
  const form = new FormData();
  form.append("file", new Blob([readFileSync(join(dir, file))], { type: "application/x-yaml" }), file.split("/").pop());
  const res = await (opt.fetchImpl ?? fetch)(new URL(opt.uploadPath ?? "/api/stored-libraries/upload/", base),
    { method: "POST", body: form, headers: { Authorization: `Token ${opt.token}` } });
  if (!res.ok) throw new Error(`L0 upload failed: ${res.status}`);
}
