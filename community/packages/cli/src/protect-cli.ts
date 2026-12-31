// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/** Terminal side of protect, unprotect and approvals. Changes need a person at a terminal who knows the passcode. */
import { homedir, userInfo } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { APPROVAL_PORT, GovernanceHub, askHidden, askNewPasscode, openBrowser, pageStatus, startApprovalPage } from "@openstatera/gateway";
import { findClients, installRuntime, protectClient, unprotectAll } from "./protect.js";

const dataDir = resolve(process.env.OPENSTATERA_DATA_DIR ?? join(homedir(), ".openstatera"));
const port = Number(process.env.OPENSTATERA_APPROVAL_PORT ?? APPROVAL_PORT);
const page = `http://127.0.0.1:${port}`;
const me = userInfo().username;

const person = () => { if (!process.stdin.isTTY) throw new Error("Please run this yourself in a terminal, not through an AI agent: it asks for your approval passcode."); };
async function ask(question: string) {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  try { return (await rl.question(question)).trim(); } finally { rl.close(); }
}

export async function protect(args: string[]) {
  const { clients, unreadable } = findClients({ home: homedir(), cwd: process.cwd(), platform: process.platform, env: process.env });
  for (const f of unreadable) console.log(`Skipped, not plain JSON: ${f}`);
  if (!clients.length) {
    console.log("No MCP servers found for Claude Desktop, Claude Code, Cursor, VS Code or Windsurf.\nAdd a server to your AI app first, or run this in the project folder that has one."); return;
  }
  console.log("Found these AI apps with tools:\n");
  clients.forEach((c, i) => console.log(`  ${i + 1}. ${c.label}: ${Object.keys(c.servers).join(", ")}\n     ${c.file}`));
  console.log("");
  if (args.includes("--dry-run")) { console.log("Dry run, nothing was changed."); return; }
  person();
  const answer = await ask("Protect which? Enter = all, or numbers such as 1,3: ");
  const numbers = answer ? answer.split(/[\s,]+/).map(Number) : clients.map((_, i) => i + 1);
  if (numbers.some(n => !clients[n - 1])) throw new Error("Please enter numbers from the list.");

  const hub = new GovernanceHub(dataDir);
  if (!hub.registry().managers.length) hub.init(me, me);
  if (hub.passcodeSet()) hub.unlock(await askHidden("Approval passcode: "));
  else {
    console.log("\nChoose an approval passcode. You enter it on the approval page.\nDo not give it to an AI agent and do not store it in a file the agent can read.");
    hub.setPasscode(me, await askNewPasscode());
  }
  const rt = installRuntime(dataDir); let ok = 0;
  for (const n of [...new Set(numbers)]) {
    const c = clients[n - 1]; console.log(`\n${c.label}`);
    for (const r of await protectClient(hub, me, dataDir, c, rt, { port, onServer: k => console.log(`  checking ${k} …`) })) {
      if (!r.ok) { console.log(`  NOT PROTECTED ${r.key}: ${r.note}. Left as it was.`); continue; }
      ok++; console.log(`  protected ${r.key}: ${r.ask.length} tool(s) ask you first, ${r.free.length} read-only tool(s) run directly`);
    }
  }
  if (!ok) { console.log("\nNothing was changed in your AI apps."); return; }
  console.log(`\nDone. Restart the AI apps above. When an agent needs you, this page opens:\n  ${page}\n`);
  console.log("There you can also choose which tools ask. Undo everything with: npx openstatera unprotect");
  console.log("Tools built into an AI app, such as a shell, do not pass through here. See docs/protect.md for the limits.");
}

export async function unprotect() {
  person();
  const hub = new GovernanceHub(dataDir);
  if (!hub.registry().managers.length) { console.log("Nothing is protected."); return; }
  if (hub.passcodeSet()) hub.unlock(await askHidden("Approval passcode: "));
  for (const r of unprotectAll(hub, me, dataDir)) console.log(`${r.restored ? "restored" : "left alone, was changed by someone else"}: ${r.key} (${r.file})`);
  console.log("Done. Restart your AI apps. The audit log stays in " + dataDir);
}

export async function approvals() {
  if (!new GovernanceHub(dataDir).passcodeSet()) throw new Error("Nothing is protected yet. Run: npx openstatera protect");
  if (!await pageStatus(dataDir, port)) {
    await startApprovalPage(dataDir, me, port);
    console.log(`Approval page: ${page}\nStop with Ctrl+C.`);
  } else console.log(`Approval page: ${page}`);
  openBrowser(page);
}
