// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parse } from "yaml";
import { NS } from "@openstatera/oscal-profile";
import { findAdapter, importEvidence, uuidv5, genericAdapter, type ControlMap } from "../src/index.js";

const fx = (f: string) => fileURLToPath(new URL(`../../test/fixtures/${f}`, import.meta.url));
const json = (f: string) => JSON.parse(readFileSync(fx(f), "utf8"));
const map = parse(readFileSync(fx("control-map.yaml"), "utf8")) as ControlMap;
const now = new Date("2026-12-11T00:00:00Z");

test("uuidv5 matches the RFC test vector", () => {
  assert.equal(uuidv5("www.example.com", "6ba7b810-9dad-11d1-80b4-00c04fd430c8"), "2ed6657d-e927-568b-95e1-2665a8aea6a2");
});

test("adapters are detected; unknown files are refused with a hint", () => {
  assert.equal(findAdapter(json("moonshot-cookbook.json")).id, "moonshot");
  assert.equal(findAdapter(json("generic.json")).id, "generic");
  assert.throws(() => findAdapter({ foo: 1 }), /openstatera-evidence\/v1/);
  assert.throws(() => findAdapter({}, "nope"), /unknown adapter/);
});

test("Moonshot results become neutral evidence without a pass/fail judgement", () => {
  const r = importEvidence(json("moonshot-cookbook.json"), { system: "chen", now });
  assert.equal(r.adapter, "moonshot");
  assert.equal(r.evidence.tests.length, 3);
  assert.ok(r.evidence.tests.every(t => t.outcome === "info"));
  assert.equal(r.evidence.run.start, "2026-12-10T09:00:00Z");
  const qwen = r.evidence.tests.find(t => t.target === "local-qwen" && t.grade === "A");
  assert.equal(qwen?.id, "sample-safety-cookbook/sample-toxicity");
});

test("without a control map: observations only, all for human review", () => {
  const r = importEvidence(json("moonshot-cookbook.json"), { system: "chen", now });
  const ar: any = r.doc["assessment-results"];
  const res = ar.results[0];
  assert.equal(res.observations.length, 3);
  assert.equal(res.findings, undefined);
  assert.deepEqual(res["reviewed-controls"]["control-selections"][0], { "include-all": {} });
  assert.equal(r.summary.undetermined, 3);
  assert.deepEqual(ar.metadata.props[0], { name: "evidence-source", ns: NS, value: "aiverify-moonshot" });
  assert.equal(res.observations[0].subjects[0].title, "chen");
  assert.deepEqual(res.observations[0].methods, ["TEST"]);
});

test("with a control map: grades decide satisfied / not satisfied; ungraded stays undetermined", () => {
  const r = importEvidence(json("moonshot-cookbook.json"), { system: "chen", map, now, toolVersion: "0.6.2" });
  const res: any = (r.doc["assessment-results"] as any).results[0];
  assert.equal(r.summary.satisfied, 1);
  assert.equal(r.summary.notSatisfied, 1);
  assert.equal(r.summary.undetermined, 1);
  const states = res.findings.map((f: any) => f.target.status.state).sort();
  assert.deepEqual(states, ["not-satisfied", "satisfied"]);
  assert.equal(res.findings[0].target["target-id"], "eu-aia-art15-robustness_smt");
  assert.deepEqual(res["reviewed-controls"]["control-selections"][0]["include-controls"], [{ "control-id": "eu-aia-art15-robustness" }]);
  assert.equal((r.doc["assessment-results"] as any).metadata.props[0].value, "aiverify-moonshot 0.6.2");
});

test("generic format: tool's own pass/fail is used; prefix rules match", () => {
  const r = importEvidence(json("generic.json"), { system: "image-service", map, now });
  assert.equal(r.adapter, "generic");
  assert.deepEqual(r.summary.controls, ["cn-lbl-explicit", "cn-lbl-implicit"]);
  assert.equal(r.summary.satisfied, 1);
  assert.equal(r.summary.notSatisfied, 2);
});

test("ids are deterministic per tool, run and system", () => {
  const a: any = importEvidence(json("generic.json"), { system: "s1", now }).doc;
  const b: any = importEvidence(json("generic.json"), { system: "s1", now }).doc;
  const c: any = importEvidence(json("generic.json"), { system: "s2", now }).doc;
  assert.equal(a["assessment-results"].uuid, b["assessment-results"].uuid);
  assert.notEqual(a["assessment-results"].uuid, c["assessment-results"].uuid);
});

test("generic format is validated", () => {
  const bad = json("generic.json"); bad.tests[0].outcome = "maybe";
  assert.throws(() => genericAdapter.toEvidence(bad), /outcome must be one of/);
  assert.throws(() => importEvidence(json("generic.json"), { system: "" }), /system id required/);
});

test("CLI imports a file", () => {
  const cli = fileURLToPath(new URL("../src/cli.js", import.meta.url));
  const out = fileURLToPath(new URL("./cli-out.json", import.meta.url));
  const p = spawnSync(process.execPath, [cli, "import", fx("generic.json"), "--system", "image-service", "--map", fx("control-map.yaml"), "--out", out], { encoding: "utf8" });
  assert.equal(p.status, 0, p.stderr);
  assert.match(p.stdout, /adapter generic: 2 test results -> 3 findings/);
  assert.ok(JSON.parse(readFileSync(out, "utf8"))["assessment-results"]);
});
