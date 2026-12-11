// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Evidence import: test results of any testing tool -> OSCAL Assessment Results (OSCAL 1.1.2)
 * for one system of the AI inventory. Adapters are small, separate and replaceable; no tool
 * is privileged and no tool code is used - only exported files are read.
 */
import { createHash } from "node:crypto";
import { NS } from "@openstatera/oscal-profile";
import { FORMAT, type EvidenceAdapter, type EvidenceRun, type EvidenceTest } from "./model.js";
import { genericAdapter } from "./adapters/generic.js";
import { moonshotAdapter } from "./adapters/moonshot.js";

export * from "./model.js";
export { genericAdapter, moonshotAdapter };

/** Registered adapters, generic first. New adapters are added here (one file each). */
export const ADAPTERS: readonly EvidenceAdapter[] = [genericAdapter, moonshotAdapter];

export function findAdapter(input: unknown, id = "auto"): EvidenceAdapter {
  if (id !== "auto") {
    const a = ADAPTERS.find(x => x.id === id);
    if (!a) throw new Error(`unknown adapter '${id}' (known: ${ADAPTERS.map(x => x.id).join(", ")})`);
    return a;
  }
  const a = ADAPTERS.find(x => x.detect(input));
  if (!a) throw new Error(`no adapter recognises this file (known: ${ADAPTERS.map(x => x.id).join(", ")}); export it in '${FORMAT}' format instead`);
  return a;
}

/** Deterministic UUID (RFC 9562 v5, SHA-1) so that re-importing the same run gives the same ids. */
const UUID_NS = "6f1d3c2a-8e4b-5d7a-9c61-0b2e4f8a7d35";
export function uuidv5(name: string, namespace = UUID_NS): string {
  const ns = Buffer.from(namespace.replace(/-/g, ""), "hex");
  const h = createHash("sha1").update(Buffer.concat([ns, Buffer.from(name, "utf8")])).digest();
  h[6] = (h[6] & 0x0f) | 0x50; h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

/**
 * Human-maintained control map. A rule links tests (exact id, or prefix ending in "*") to controls
 * and, optionally, states which grades count as satisfied. Without a rule no finding is created:
 * the result stays an observation and a human decides.
 */
export interface MapRule { test: string; controls: string[]; "pass-grades"?: string[]; note?: string }
export interface ControlMap { rules: MapRule[] }

function matches(rule: MapRule, t: EvidenceTest): boolean {
  return rule.test.endsWith("*") ? t.id.startsWith(rule.test.slice(0, -1)) : t.id === rule.test;
}

export type FindingState = "satisfied" | "not-satisfied";
function judge(rule: MapRule, t: EvidenceTest): FindingState | undefined {
  if (rule["pass-grades"]) return t.grade ? (rule["pass-grades"].includes(t.grade) ? "satisfied" : "not-satisfied") : undefined;
  if (t.outcome === "pass") return "satisfied";
  if (t.outcome === "fail" || t.outcome === "error") return "not-satisfied";
  return undefined;
}

export interface ImportOptions {
  /** id of the system in the AI inventory (agent or MCP server id) */
  system: string;
  map?: ControlMap;
  /** fixed timestamp for metadata (tests); default: now */
  now?: Date;
}

export interface ImportSummary { tests: number; findings: number; satisfied: number; notSatisfied: number; undetermined: number; controls: string[] }

export function toAssessmentResults(ev: EvidenceRun, opt: ImportOptions): { doc: Record<string, unknown>; summary: ImportSummary } {
  if (!opt.system) throw new Error("system id required");
  const source = ev.tool.version ? `${ev.tool.name} ${ev.tool.version}` : ev.tool.name;
  const prop = { name: "evidence-source", ns: NS, value: source };
  const key = `${ev.tool.name}|${ev.run.id}|${opt.system}`;
  const subject = { "subject-uuid": uuidv5(`system|${opt.system}`), type: "component", title: opt.system };
  const observations: Record<string, unknown>[] = [];
  const findings: Record<string, unknown>[] = [];
  const controls = new Set<string>();
  let satisfied = 0, notSatisfied = 0, undetermined = 0;

  ev.tests.forEach((t, i) => {
    const obsUuid = uuidv5(`${key}|obs|${i}|${t.id}|${t.target ?? ""}`);
    const measured = [t.grade ? `grade ${t.grade}` : "", typeof t.value === "number" ? `value ${t.value}` : "", `outcome ${t.outcome}`].filter(Boolean).join(", ");
    observations.push({
      uuid: obsUuid,
      title: t.title,
      description: `${t.target ? `Target ${t.target}: ` : ""}${measured}.${t.details ? ` ${t.details}` : ""}`,
      props: [prop],
      methods: ["TEST"],
      subjects: [subject],
      "relevant-evidence": [{ description: `${source}, run ${ev.run.id}, test ${t.id}` }],
      collected: ev.run.end
    });
    const rules = (opt.map?.rules ?? []).filter(r => matches(r, t));
    if (rules.length === 0) { undetermined++; return; }
    for (const rule of rules) for (const c of rule.controls) {
      controls.add(c);
      const state = judge(rule, t);
      if (!state) { undetermined++; continue; }
      if (state === "satisfied") satisfied++; else notSatisfied++;
      findings.push({
        uuid: uuidv5(`${key}|finding|${obsUuid}|${c}`),
        title: `${c}: ${t.title}${t.target ? ` (${t.target})` : ""}`,
        description: `Imported from ${source}: ${measured}.${rule.note ? ` ${rule.note}` : ""} Status set by the control map, to be confirmed by a human.`,
        props: [prop],
        target: { type: "statement-id", "target-id": `${c}_smt`, status: { state } },
        "related-observations": [{ "observation-uuid": obsUuid }]
      });
    }
  });

  const now = (opt.now ?? new Date()).toISOString();
  const doc = {
    "assessment-results": {
      uuid: uuidv5(`${key}|ar`),
      metadata: {
        title: `Imported evidence: ${source}, run ${ev.run.id}, system ${opt.system}`,
        "last-modified": now, version: "1.0", "oscal-version": "1.1.2",
        props: [prop],
        ...(ev.run.timeNote ? { remarks: ev.run.timeNote } : {})
      },
      "import-ap": { href: `urn:openstatera:assessment-plan:${encodeURIComponent(opt.system)}` },
      results: [{
        uuid: uuidv5(`${key}|result`),
        title: `${source} run ${ev.run.id}`,
        description: `Test results imported by OpenStatera for system '${opt.system}'. Imported results are evidence, not a compliance decision.`,
        start: ev.run.start, end: ev.run.end,
        props: [prop],
        "reviewed-controls": { "control-selections": [controls.size
          ? { "include-controls": [...controls].sort().map(id => ({ "control-id": id })) }
          : { "include-all": {} }] },
        observations,
        ...(findings.length ? { findings } : {})
      }]
    }
  };
  return { doc, summary: { tests: ev.tests.length, findings: findings.length, satisfied, notSatisfied, undetermined, controls: [...controls].sort() } };
}

/** One call: detect or pick the adapter, normalise, convert. */
export function importEvidence(input: unknown, opt: ImportOptions & { adapter?: string; toolVersion?: string }) {
  const adapter = findAdapter(input, opt.adapter ?? "auto");
  const evidence = adapter.toEvidence(input, opt.toolVersion);
  return { adapter: adapter.id, evidence, ...toAssessmentResults(evidence, opt) };
}
