// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { validateCatalog } from "@openstatera/oscal-profile";
import { oscalToCisoLibrary } from "../src/index.js";

const packPath = fileURLToPath(new URL("../../../../packs/eu-ai-act-basic.oscal.yaml", import.meta.url));

test("community EU AI Act pack validates without errors", () => {
  const doc = parse(readFileSync(packPath, "utf8"));
  const errors = validateCatalog(doc).filter(i => i.level === "error");
  assert.deepEqual(errors, []);
});

test("pack converts to a CISO Assistant library", () => {
  const doc = parse(readFileSync(packPath, "utf8"));
  const lib: any = oscalToCisoLibrary(doc, { libraryId: "eu-ai-act-basic" });
  assert.equal(lib.urn, "urn:openstatera:risk:library:eu-ai-act-basic");
  const nodes = lib.objects.framework.requirement_nodes;
  assert.ok(nodes.length >= 5);
  assert.ok(nodes.every((n: any) => n.urn.startsWith("urn:openstatera:risk:req_node:eu-ai-act-basic:")));
  const child = nodes.find((n: any) => n.assessable);
  assert.ok(child.parent_urn, "controls hang under their group");
  assert.match(child.annotation, /jurisdiction: EU/);
});

const cnPath = fileURLToPath(new URL("../../../../packs/cn-gb45438-labelling.oscal.yaml", import.meta.url));

test("China labelling pack validates without errors", () => {
  const doc = parse(readFileSync(cnPath, "utf8"));
  const errors = validateCatalog(doc).filter(i => i.level === "error");
  assert.deepEqual(errors, []);
});

test("China pack converts with English reference statements", () => {
  const doc = parse(readFileSync(cnPath, "utf8"));
  const lib: any = oscalToCisoLibrary(doc, { libraryId: "cn-gb45438-labelling" });
  const nodes = lib.objects.framework.requirement_nodes;
  const explicit = nodes.find((n: any) => n.ref_id === "cn-lbl-explicit");
  assert.ok(explicit, "explicit label control present");
  assert.match(explicit.annotation, /jurisdiction: CN/);
  assert.match(explicit.annotation, /obligation-type: labelling/);
  assert.ok(!/[\u4e00-\u9fff]/.test(explicit.description), "description is the English reference text");
  assert.equal(nodes.filter((n: any) => n.assessable).length, 25);
  const image = nodes.find((n: any) => n.ref_id === "cn-lbl-explicit-image");
  assert.ok(image, "GB 45438-2025 image requirement present");
  assert.match(image.description, /5 %/);
  assert.equal(image.parent_urn, explicit.urn, "technical requirement nested under the explicit-label duty");
  const meta = nodes.find((n: any) => n.ref_id === "cn-lbl-implicit-metadata");
  assert.match(meta.description, /ContentProducer/);
  const video = nodes.find((n: any) => n.ref_id === "cn-lbl-implicit-format-video");
  assert.match(video.description, /moov\.udta\.meta/);
});

const euPath = fileURLToPath(new URL("../../../../packs/eu-ai-act.oscal.yaml", import.meta.url));

test("EU AI Act Omnibus pack validates and converts", () => {
  const doc = parse(readFileSync(euPath, "utf8"));
  const errors = validateCatalog(doc).filter(i => i.level === "error");
  assert.deepEqual(errors, []);
  const lib: any = oscalToCisoLibrary(doc, { libraryId: "eu-ai-act" });
  const nodes = lib.objects.framework.requirement_nodes;
  assert.equal(nodes.filter((n: any) => n.assessable).length, 55);
  const fria = nodes.find((n: any) => n.ref_id === "eu-aia-art27");
  assert.match(fria.annotation, /legal-role: deployer/);
  assert.match(fria.annotation, /in-force-from: 2027-12-02/);
  const ban = nodes.find((n: any) => n.ref_id === "eu-aia-art5-1ba");
  assert.match(ban.annotation, /in-force-from: 2026-12-02/);
  const importer = nodes.find((n: any) => n.ref_id === "eu-aia-art23");
  assert.match(importer.annotation, /legal-role: importer/);
  const rep = nodes.find((n: any) => n.ref_id === "eu-aia-art22");
  assert.match(rep.annotation, /legal-role: .*authorised-representative/);
  const explain = nodes.find((n: any) => n.ref_id === "eu-aia-art86");
  assert.match(explain.annotation, /legal-role: deployer/);
  assert.ok(nodes.find((n: any) => n.ref_id === "eu-aia-art60a"));
});
