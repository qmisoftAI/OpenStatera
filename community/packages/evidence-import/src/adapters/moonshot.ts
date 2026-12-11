// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Adapter for benchmark results of Project Moonshot (AI Verify Foundation, Apache-2.0).
 * Reads the JSON written by Moonshot's "benchmarking-result" results module:
 *   { metadata: { id, start_time, end_time, status, ... },
 *     results: { cookbooks: [ { id, recipes: [...] } ] } | { recipes: [...] } }
 * where each recipe has evaluation_summary: [ { model_id, num_of_prompts, avg_grade_value, grade } ].
 * Only the file is read - no Moonshot code is used or shipped. Grades are recorded as measured;
 * whether a grade is acceptable is decided in the control map, never here.
 */
import { FORMAT, type EvidenceAdapter, type EvidenceRun, type EvidenceTest } from "../model.js";

interface Summary { model_id: string; num_of_prompts?: number; avg_grade_value?: number | null; grade?: string | null }
interface Recipe { id: string; evaluation_summary?: Summary[]; grading_scale?: Record<string, [number, number]> }
interface Cookbook { id: string; recipes?: Recipe[] }
interface MoonshotResult {
  metadata?: { id?: string; start_time?: string; end_time?: string; status?: string };
  results?: { cookbooks?: Cookbook[]; recipes?: Recipe[] };
}

/** Moonshot writes local time "YYYY-MM-DD HH:MM:SS" without a time zone. */
function toIso(t: string | undefined): string {
  if (!t) throw new Error("moonshot: metadata.start_time and end_time required");
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})$/.exec(t);
  if (!m) throw new Error(`moonshot: unexpected time format '${t}'`);
  return `${m[1]}T${m[2]}Z`;
}

function recipeTests(prefix: string, r: Recipe): EvidenceTest[] {
  const scale = Object.entries(r.grading_scale ?? {}).map(([g, [lo, hi]]) => `${g}=${lo}-${hi}`).join(", ") || "none";
  return (r.evaluation_summary ?? []).map(s => ({
    id: `${prefix}${r.id}`,
    title: `Moonshot recipe ${r.id}`,
    target: s.model_id,
    outcome: "info" as const,
    ...(typeof s.avg_grade_value === "number" ? { value: s.avg_grade_value } : {}),
    ...(s.grade ? { grade: s.grade } : {}),
    details: `prompts: ${s.num_of_prompts ?? "?"}; grading scale: ${scale}`
  }));
}

export const moonshotAdapter: EvidenceAdapter = {
  id: "moonshot",
  name: "AI Verify Project Moonshot – benchmark results",
  detect(input) {
    const r = input as MoonshotResult;
    return !!r?.metadata && !!r?.results && (Array.isArray(r.results.cookbooks) || Array.isArray(r.results.recipes));
  },
  toEvidence(input, toolVersion): EvidenceRun {
    const r = input as MoonshotResult;
    if (!this.detect(input)) throw new Error("moonshot: not a Moonshot benchmark result (metadata + results.cookbooks|recipes)");
    const tests: EvidenceTest[] = [];
    for (const cb of r.results!.cookbooks ?? []) for (const rc of cb.recipes ?? []) tests.push(...recipeTests(`${cb.id}/`, rc));
    for (const rc of r.results!.recipes ?? []) tests.push(...recipeTests("", rc));
    if (tests.length === 0) throw new Error("moonshot: no evaluation_summary entries found");
    return {
      format: FORMAT,
      tool: { name: "aiverify-moonshot", ...(toolVersion ? { version: toolVersion } : {}) },
      run: {
        id: r.metadata!.id ?? "unknown", start: toIso(r.metadata!.start_time), end: toIso(r.metadata!.end_time),
        ...(r.metadata!.status ? { status: r.metadata!.status } : {}),
        timeNote: "Moonshot records local time without a time zone; stored here as UTC."
      },
      tests
    };
  }
};
