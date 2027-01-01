#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * openstatera-govern – manager CLI for the governance hub.
 * The acting person is the signed-in OS user (never an environment variable); only registered
 * managers can change the registry or grants. Every action is audited.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { userInfo } from "node:os";
import { GovernanceHub } from "./hub.js";
import { askHidden, askNewPasscode } from "./passcode.js";

const hub = new GovernanceHub(process.env.OPENSTATERA_DATA_DIR ?? "./data");
const me = userInfo().username;
const [, , cmd, ...a] = process.argv;
const flag = (n: string) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : undefined; };
const json = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const out = (v: unknown) => console.log(typeof v === "string" ? v : JSON.stringify(v, null, 2));
const usage = `usage (acting user: ${me}):
  init <display-name> [--four-eyes]           first manager = you
  passcode                                   set or change the approval passcode, then needed for every change and approval
  manager-add <id> <os-user> <display-name>
  agent-add <agent.json> | server-add <server.json>   (same id again = update, logged with before/after)
  agent-remove <id> | server-remove <id>     decommission; revokes the related grants
  check                                      completeness and hygiene check of the inventory
  pending                                    requests waiting for a manager
  token <agent> | token-revoke <agent>       access token for an agent using the HTTP proxy (shown once)
  grant <agent> <server> <tool|*> --days N --reason "…" [--decider <agent>]
  confirm <grant-id> | revoke <grant-id> | revoke-agent <agent>
  clear-untrusted <agent>                    the agent starts again without the untrusted content it read (new session, clean memory)
  grants | requests [status] | approve <request-id> | reject <request-id>
  evidence <system-id> <assessment-results.json>   record imported test evidence (from openstatera-evidence)
  inventory [--cyclonedx] [--out file] | verify-log`;
const READ_ONLY = new Set(["check", "pending", "grants", "requests", "inventory", "verify-log", "init", undefined]);
try {
  let old: string | undefined;
  if (hub.passcodeSet() && !READ_ONLY.has(cmd)) { old = await askHidden("Approval passcode: "); hub.unlock(old); }
  switch (cmd) {
    case "passcode": hub.setPasscode(me, await askNewPasscode(), old); out("passcode saved – do not give it to an agent"); break;
    case "init": out(hub.init(me, a[0] ?? me, a.includes("--four-eyes"))); break;
    case "manager-add": hub.addManager(me, { id: a[0], osUser: a[1], name: a[2] ?? a[0] }); out("ok"); break;
    case "agent-add": hub.registerAgent(me, json(a[0])); out("ok"); break;
    case "server-add": hub.registerServer(me, json(a[0])); out("ok"); break;
    case "agent-remove": out(`removed; revoked ${hub.deregisterAgent(me, a[0])} grant(s)`); break;
    case "server-remove": out(`removed; revoked ${hub.deregisterServer(me, a[0])} grant(s)`); break;
    case "check": { const c = hub.check(); for (const x of c.findings) out(`${x.level.toUpperCase().padEnd(7)} ${x.what}`);
      out(c.ok ? "inventory OK" : "inventory has errors"); if (!c.ok) process.exitCode = 1; break; }
    case "pending": out(hub.requests().filter(r => r.status === "pending-manager")
      .map(r => ({ id: r.id, agent: r.agent, call: `${r.server}/${r.tool}`, why: r.why, reason: r.reason, args: r.args, at: r.createdAt }))); break;
    case "token": out(hub.issueToken(me, a[0])); console.error("Shown once. Store it in the agent's secret store, never in a prompt or a repository."); break;
    case "token-revoke": out(hub.revokeToken(me, a[0]) ? "revoked" : "no token"); break;
    case "grant": out(hub.grant(me, { agent: a[0], server: a[1], tool: a[2], days: Number(flag("days")), reason: flag("reason") ?? "", decider: flag("decider") })); break;
    case "confirm": out(hub.confirm(me, a[0])); break;
    case "revoke": out(hub.revoke(me, a[0])); break;
    case "revoke-agent": out(`revoked ${hub.revokeAgent(me, a[0])} grant(s)`); break;
    case "clear-untrusted": out(hub.clearUntrusted(me, a[0]) ? "cleared – make sure the agent really starts a new session" : "nothing to clear"); break;
    case "grants": out(hub.grants()); break;
    case "requests": out(hub.requests().filter(r => !a[0] || r.status === a[0])); break;
    case "approve": case "reject": out(hub.decideAsManager(me, a[0], cmd === "approve")); break;
    case "inventory": {
      const v = a.includes("--cyclonedx") ? hub.cyclonedx() : hub.inventory(); const f = flag("out");
      if (f) { writeFileSync(f, JSON.stringify(v, null, 2)); out(`written ${f}`); } else out(v); break; }
    case "verify-log": out(hub.verifyLog()); break;
    case "evidence": {
      const raw = readFileSync(a[1]); const ar = JSON.parse(raw.toString("utf8"))["assessment-results"];
      if (!ar?.results?.length) throw new Error("not an OSCAL Assessment Results file");
      const res = ar.results[0]; const fs = (res.findings ?? []) as { target?: { status?: { state?: string } } }[];
      const rec = { system: a[0], file: a[1], sha256: createHash("sha256").update(raw).digest("hex"),
        source: (ar.metadata?.props ?? []).find((p: { name: string }) => p.name === "evidence-source")?.value ?? "unknown",
        run: String(res.title ?? ""), observations: (res.observations ?? []).length, findings: fs.length,
        satisfied: fs.filter(f => f.target?.status?.state === "satisfied").length,
        notSatisfied: fs.filter(f => f.target?.status?.state === "not-satisfied").length };
      hub.recordEvidence(me, rec); out(rec); break; }
    default: console.error(usage); process.exit(2);
  }
} catch (e) { console.error((e as Error).message); process.exit(1); }
