// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * openstatera demo – the governance rules in under a minute, with a simulated agent.
 * The hub, its decisions and the audit log are real; no tool is called and nothing leaves the machine.
 * Works in a temporary folder that is removed at the end.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GovernanceHub, type CallRequest } from "@openstatera/gateway";

export interface DemoOptions { color: boolean; delayMs: number; print: (line: string) => void; }

export async function runDemo({ color, delayMs, print }: DemoOptions): Promise<void> {
  const paint = (code: number) => (s: string) => color ? `\u001b[${code}m${s}\u001b[0m` : s;
  const bold = paint(1), dim = paint(2), red = paint(31), green = paint(32), yellow = paint(33), cyan = paint(36);
  const pause = () => delayMs ? new Promise<void>(r => setTimeout(r, delayMs)) : Promise.resolve();
  const line = (who: string, text: string) => print(`  ${cyan(who.padEnd(8))} ${text}`);
  const verdict = (q: CallRequest) => {
    const label = q.status === "allowed" || q.status === "approved" ? green("ALLOWED")
      : q.status === "denied" ? red("DENIED ") : yellow("WAITING");
    const why = q.status === "approved" ? `approved by ${q.decidedBy}` : q.why;
    line("hub", `${label} ${dim(why)}`);
  };
  const step = async (title: string) => { await pause(); print(""); print(bold(title)); };

  const dir = mkdtempSync(join(tmpdir(), "openstatera-demo-"));
  try {
    const hub = new GovernanceHub(dir);
    hub.init("anna", "Anna");
    hub.registerAgent("anna", { id: "agent", name: "Office agent", purpose: "Office assistant (simulated)", owner: "anna", kind: "agent", riskClass: "minimal" });
    hub.registerServer("anna", { id: "office", name: "Office MCP", purpose: "Mail and documents (simulated)", owner: "anna", riskClass: "minimal",
      tools: [{ name: "search_docs", reversible: true, personalData: true }, { name: "send_mail", reversible: false, personalData: true }] });
    const ask = (tool: string, args: object) => {
      line("agent", `calls ${tool}(${JSON.stringify(args)})`);
      const q = hub.request("agent", "office", tool, args, "demo"); verdict(q); return q;
    };
    const grant = (tool: string, days: number) => {
      line("anna", `grants ${tool} for ${days} days`);
      hub.grant("anna", { agent: "agent", server: "office", tool, days, reason: "demo" });
    };

    print(dim("Simulated agent, real decisions. Nothing leaves this machine."));

    await step("1. No permission yet: a human decides");
    ask("search_docs", { q: "contract" });

    await step("2. Within a granted permission: allowed");
    grant("search_docs", 30);
    ask("search_docs", { q: "contract" });

    await step("3. Cannot be undone: a human is asked every time");
    grant("send_mail", 7);
    const mail = ask("send_mail", { to: "customer" });
    await pause();
    line("anna", "approves this one mail");
    verdict(hub.decideAsManager("anna", mail.id, true));

    await step("4. Unknown tool: denied");
    ask("delete_all", {});

    await step("5. Every decision is in a tamper-evident log");
    const v = hub.verifyLog();
    line("log", `${v.ok ? green("INTACT ") : red("BROKEN ")} ${dim(`${v.entries} entries, hash-chained`)}`);
    const file = join(dir, "audit.jsonl");
    writeFileSync(file, readFileSync(file, "utf8").replace("request:deny", "request:allow"));
    line("someone", "edits the log: deny becomes allow");
    const t = hub.verifyLog();
    line("log", t.ok ? green("INTACT ") : `${red("BROKEN ")} ${dim(`entry ${t.brokenAt! + 1} was changed`)}`);
    print("");
    print(dim("Next, search the rules: npx openstatera rules labelling"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
