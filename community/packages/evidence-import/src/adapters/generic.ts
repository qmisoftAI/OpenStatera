// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { FORMAT, type EvidenceAdapter, type EvidenceRun, type Outcome } from "../model.js";

const OUTCOMES: readonly Outcome[] = ["pass", "fail", "error", "info"];

/** The neutral format itself - for any tool that can export it directly. */
export const genericAdapter: EvidenceAdapter = {
  id: "generic",
  name: "OpenStatera evidence format (openstatera-evidence/v1)",
  detect: (input) => (input as { format?: string })?.format === FORMAT,
  toEvidence(input): EvidenceRun {
    const r = input as EvidenceRun;
    if (r?.format !== FORMAT) throw new Error(`generic: expected format '${FORMAT}'`);
    if (!r.tool?.name) throw new Error("generic: tool.name required");
    if (!r.run?.id || !r.run.start || !r.run.end) throw new Error("generic: run.id, run.start and run.end required");
    if (!Array.isArray(r.tests) || r.tests.length === 0) throw new Error("generic: at least one test required");
    for (const t of r.tests) {
      if (!t.id || !t.title) throw new Error("generic: every test needs id and title");
      if (!OUTCOMES.includes(t.outcome)) throw new Error(`generic: test ${t.id}: outcome must be one of ${OUTCOMES.join(", ")}`);
    }
    return r;
  }
};
