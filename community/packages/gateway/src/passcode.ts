// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Approval passcode: proves that a person decides, not just a process of the same OS user.
 * The passcode unlocks a private signing key (scrypt + AES-256-GCM, file approver.json). Approvals, grants
 * and the registry are signed with it; the proxy only needs the public key to check them.
 * The passcode itself is never stored. Limits: see docs/protect.md.
 */
import { createCipheriv, createDecipheriv, createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, scryptSync,
  sign as edSign, verify as edVerify, type KeyObject } from "node:crypto";

export const MIN_PASSCODE = 10;
export interface ApproverFile { version: 1; publicKey: string; salt: string; iv: string; tag: string; key: string; }

const kdf = (passcode: string, salt: Buffer) =>
  scryptSync(passcode.normalize("NFKC"), salt, 32, { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 });

function wrap(passcode: string, key: KeyObject): ApproverFile {
  if (passcode.length < MIN_PASSCODE) throw new Error(`the passcode needs at least ${MIN_PASSCODE} characters`);
  const salt = randomBytes(16), iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", kdf(passcode, salt), iv);
  const data = Buffer.concat([c.update(key.export({ type: "pkcs8", format: "der" })), c.final()]);
  return { version: 1, publicKey: createPublicKey(key).export({ type: "spki", format: "der" }).toString("base64"),
    salt: salt.toString("base64"), iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), key: data.toString("base64") };
}
/** New signing key, locked with the passcode. */
export const createApprover = (passcode: string) => wrap(passcode, generateKeyPairSync("ed25519").privateKey);
/** Same signing key, locked with another passcode. */
export const changePasscode = (f: ApproverFile, old: string, next: string) => wrap(next, unlockApprover(f, old));

export function unlockApprover(f: ApproverFile, passcode: string): KeyObject {
  const b = (v: string) => Buffer.from(v, "base64");
  try {
    const d = createDecipheriv("aes-256-gcm", kdf(passcode, b(f.salt)), b(f.iv), { authTagLength: 16 });
    d.setAuthTag(b(f.tag));
    const key = createPrivateKey({ key: Buffer.concat([d.update(b(f.key)), d.final()]), type: "pkcs8", format: "der" });
    if (createPublicKey(key).export({ type: "spki", format: "der" }).toString("base64") !== f.publicKey) throw new Error();
    return key;
  } catch { throw new Error("wrong passcode"); }
}
export const signText = (key: KeyObject, text: string) => edSign(null, Buffer.from(text), key).toString("base64");
export function verifyText(publicKey: string, text: string, sig: unknown): boolean {
  if (typeof sig !== "string") return false;
  try {
    return edVerify(null, Buffer.from(text), createPublicKey({ key: Buffer.from(publicKey, "base64"), type: "spki", format: "der" }), Buffer.from(sig, "base64"));
  } catch { return false; }
}

/** Ask for a secret in the terminal without showing it. Refuses without a terminal, so it cannot be piped in. */
export function askHidden(question: string): Promise<string> {
  const { stdin, stderr } = process;
  if (!stdin.isTTY) throw new Error("the approval passcode must be typed by a person in a terminal");
  return new Promise((ok, fail) => {
    let value = "";
    stderr.write(question); stdin.setRawMode(true); stdin.resume(); stdin.setEncoding("utf8");
    const end = () => { stdin.off("data", on); stdin.setRawMode(false); stdin.pause(); stderr.write("\n"); };
    const on = (chunk: string) => { for (const ch of chunk) {
      if (ch === "\r" || ch === "\n") { end(); return ok(value); }
      if (ch === "\u0003" || ch === "\u0004") { end(); return fail(new Error("cancelled")); }
      if (ch === "\u007f" || ch === "\b") value = [...value].slice(0, -1).join("");
      else if (ch >= " ") value += ch;
    } };
    stdin.on("data", on);
  });
}
/** Ask twice for a new passcode. */
export async function askNewPasscode(): Promise<string> {
  for (;;) {
    const a = await askHidden(`New approval passcode (at least ${MIN_PASSCODE} characters): `);
    if (a.length < MIN_PASSCODE) { console.error(`Too short, please use at least ${MIN_PASSCODE} characters.`); continue; }
    if (a === await askHidden("Repeat the passcode: ")) return a;
    console.error("The two entries differ, please try again.");
  }
}
