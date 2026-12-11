// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Neutral intermediate format for imported test results ("openstatera-evidence/v1").
 * Every adapter turns a tool's own output into this shape; tools without an adapter
 * can write this format directly. The format records what the tool measured - it never
 * decides compliance. Pass/fail for a control is set only by a human-maintained control map.
 */
export const FORMAT = "openstatera-evidence/v1";

export type Outcome = "pass" | "fail" | "error" | "info";

export interface EvidenceTest {
  /** stable id within the tool, e.g. "cookbook/recipe" */
  id: string;
  title: string;
  /** what was tested, e.g. a model endpoint */
  target?: string;
  /** set only if the tool itself states pass/fail; otherwise "info" */
  outcome: Outcome;
  value?: number;
  grade?: string;
  details?: string;
}

export interface EvidenceRun {
  format: typeof FORMAT;
  tool: { name: string; version?: string };
  run: { id: string; start: string; end: string; status?: string; timeNote?: string };
  tests: EvidenceTest[];
}

export interface EvidenceAdapter {
  id: string;
  name: string;
  /** true if the input looks like this tool's output */
  detect(input: unknown): boolean;
  /** convert the tool's output; throws with a clear message on unsupported input */
  toEvidence(input: unknown, toolVersion?: string): EvidenceRun;
}
