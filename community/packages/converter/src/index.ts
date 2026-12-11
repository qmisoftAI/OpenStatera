// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * OSCAL catalog (OpenStatera profile) -> CISO Assistant library (YAML, format v2).
 * Field names of the CISO Assistant library format must be verified against the
 * upstream documentation ("Designing your own libraries") during the boarding spike.
 */
import { type Catalog, type Control, type Group, ourProps, NS } from "@openstatera/oscal-profile";

export interface ConvertOptions {
  /** short id used in URNs, e.g. "cn-labelling" */
  libraryId: string;
  provider?: string;
  packager?: string;
  locale?: string;
  copyright?: string;
}

export interface RequirementNode {
  urn: string; assessable: boolean; depth: number; parent_urn?: string;
  ref_id: string; name: string; description?: string; annotation?: string;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function statement(c: { parts?: { name: string; prose?: string }[] }): string | undefined {
  // the reference statement has no class; translated statements carry a language class (e.g. zh-Hans)
  return c.parts?.find(p => p.name === "statement" && !(p as { class?: string }).class)?.prose;
}

function annotation(c: Control): string | undefined {
  const keys = ["jurisdiction", "legal-role", "risk-class", "obligation-type", "in-force-from", "source-ref"];
  const lines = keys.map(k => [k, ourProps(c, k).join(", ")] as const).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  return lines.length ? lines.join("\n") : undefined;
}

export function oscalToCisoLibrary(doc: { catalog: Catalog }, opt: ConvertOptions): Record<string, unknown> {
  const cat = doc.catalog;
  const base = `urn:openstatera:risk`;
  const libUrn = `${base}:library:${slug(opt.libraryId)}`;
  const fwUrn = `${base}:framework:${slug(opt.libraryId)}`;
  const reqBase = `${base}:req_node:${slug(opt.libraryId)}`;
  const nodes: RequirementNode[] = [];

  const addControl = (c: Control, depth: number, parent?: string) => {
    const urn = `${reqBase}:${slug(c.id)}`;
    nodes.push({
      urn, assessable: true, depth, ...(parent ? { parent_urn: parent } : {}),
      ref_id: c.id, name: c.title,
      ...(statement(c) ? { description: statement(c) } : {}),
      ...(annotation(c) ? { annotation: annotation(c) } : {})
    });
    (c.controls ?? []).forEach(cc => addControl(cc, depth + 1, urn));
  };
  const addGroup = (g: Group, depth: number, parent?: string) => {
    const urn = `${reqBase}:${slug(g.id ?? g.title)}`;
    nodes.push({ urn, assessable: false, depth, ...(parent ? { parent_urn: parent } : {}), ref_id: g.id ?? slug(g.title), name: g.title });
    (g.controls ?? []).forEach(c => addControl(c, depth + 1, urn));
    (g.groups ?? []).forEach(gg => addGroup(gg, depth + 1, urn));
  };
  (cat.groups ?? []).forEach(g => addGroup(g, 1));
  (cat.controls ?? []).forEach(c => addControl(c, 1));

  return {
    urn: libUrn,
    locale: opt.locale ?? "en",
    ref_id: opt.libraryId,
    name: cat.metadata.title,
    description: `Generated from OSCAL catalog ${cat.uuid} (OpenStatera profile ${NS}).`,
    copyright: opt.copyright ?? "The OpenStatera Authors",
    version: 1,
    publication_date: String(cat.metadata["last-modified"]).slice(0, 10),
    provider: opt.provider ?? "OpenStatera",
    packager: opt.packager ?? "openstatera",
    objects: {
      framework: {
        urn: fwUrn, ref_id: opt.libraryId, name: cat.metadata.title,
        description: `Source catalog version ${cat.metadata.version}`,
        requirement_nodes: nodes
      }
    }
  };
}
