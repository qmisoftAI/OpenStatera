// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
/**
 * OpenStatera AI-governance profile of OSCAL.
 * Extensions only via prop/part/link with our namespace (see docs/ns/oscal/1.0.md).
 */
export const NS = "https://openstatera.org/ns/oscal/1.0";
export const PROFILE_VERSION = "0.1.0";

/** Allowed names in our namespace. null = free text, array = closed value list. */
export const NAMES: Record<string, readonly string[] | "date" | null> = {
  "jurisdiction": ["EU", "AT", "DE", "CN", "KR", "VN", "JP", "SG", "INT"],
  "legal-role": [
    "provider", "deployer", "importer", "distributor", "authorised-representative",
    "product-manufacturer", "gpai-provider", "generation-service-provider",
    "content-platform", "app-distribution-platform", "user"
  ],
  "risk-class": ["prohibited", "high-risk", "transparency", "gpai", "gpai-systemic", "minimal", "high-impact", "not-classified"],
  "obligation-type": [
    "prohibition", "classification", "risk-management", "data-governance", "documentation",
    "record-keeping", "transparency", "labelling", "human-oversight", "accuracy-robustness",
    "cybersecurity", "quality-management", "conformity-assessment", "registration",
    "post-market-monitoring", "incident-reporting", "literacy", "assessment", "filing"
  ],
  "in-force-from": "date",
  "source-ref": null,
  "translation-of": null,
  "signoff-required": ["true", "false"],
  "agent-proposal-id": null
};

export interface Prop { name: string; value: string; ns?: string; class?: string; remarks?: string; }
export interface Link { href: string; rel?: string; text?: string; }
export interface Part { id?: string; name: string; ns?: string; title?: string; prose?: string; props?: Prop[]; parts?: Part[]; }
export interface Control {
  id: string; class?: string; title: string;
  params?: unknown[]; props?: Prop[]; links?: Link[]; parts?: Part[]; controls?: Control[];
}
export interface Group { id?: string; class?: string; title: string; props?: Prop[]; parts?: Part[]; groups?: Group[]; controls?: Control[]; }
export interface Catalog {
  uuid: string;
  metadata: { title: string; version: string; "oscal-version": string; "last-modified": string; props?: Prop[]; [k: string]: unknown };
  groups?: Group[]; controls?: Control[]; "back-matter"?: unknown; params?: unknown[];
}

export interface Issue { level: "error" | "warning"; path: string; message: string; }

const CONTROL_KEYS = new Set(["id", "class", "title", "params", "props", "links", "parts", "controls"]);
const GROUP_KEYS = new Set(["id", "class", "title", "params", "props", "links", "parts", "groups", "controls"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TOKEN_RE = /^[A-Za-z_][A-Za-z0-9_.\-]*$/;

/** Read the value(s) of one of our namespaced props. */
export function ourProps(item: { props?: Prop[] }, name: string): string[] {
  return (item.props ?? []).filter(p => p.ns === NS && p.name === name).map(p => p.value);
}
export function ourProp(item: { props?: Prop[] }, name: string): string | undefined {
  return ourProps(item, name)[0];
}

/** Iterate all controls (also nested and inside groups). */
export function* allControls(cat: Pick<Catalog, "groups" | "controls">): Generator<Control> {
  function* walkControls(cs: Control[] | undefined): Generator<Control> {
    for (const c of cs ?? []) { yield c; yield* walkControls(c.controls); }
  }
  function* walkGroups(gs: Group[] | undefined): Generator<Control> {
    for (const g of gs ?? []) { yield* walkControls(g.controls); yield* walkGroups(g.groups); }
  }
  yield* walkControls(cat.controls);
  yield* walkGroups(cat.groups);
}

function checkProps(props: Prop[] | undefined, path: string, issues: Issue[]): void {
  for (const [i, p] of (props ?? []).entries()) {
    const pp = `${path}.props[${i}]`;
    if (!p.name || !TOKEN_RE.test(p.name)) issues.push({ level: "error", path: pp, message: "prop name must be an OSCAL token" });
    if (typeof p.value !== "string" || p.value === "") issues.push({ level: "error", path: pp, message: "prop value must be a non-empty string" });
    if (p.ns === NS) {
      const rule = NAMES[p.name];
      if (rule === undefined) { issues.push({ level: "error", path: pp, message: `unknown name '${p.name}' in OpenStatera namespace – define it on the namespace page first` }); continue; }
      if (Array.isArray(rule) && !rule.includes(p.value)) issues.push({ level: "error", path: pp, message: `value '${p.value}' not allowed for '${p.name}'` });
      if (rule === "date" && !DATE_RE.test(p.value)) issues.push({ level: "error", path: pp, message: `'${p.name}' must be an ISO date (YYYY-MM-DD)` });
    } else if (p.ns === undefined && NAMES[p.name] !== undefined) {
      issues.push({ level: "warning", path: pp, message: `'${p.name}' looks like an OpenStatera name but has no ns – add ns: ${NS}` });
    }
  }
}

function checkParts(parts: Part[] | undefined, path: string, issues: Issue[]): void {
  for (const [i, part] of (parts ?? []).entries()) {
    const pp = `${path}.parts[${i}]`;
    if (!part.name || !TOKEN_RE.test(part.name)) issues.push({ level: "error", path: pp, message: "part name must be an OSCAL token" });
    checkProps(part.props, pp, issues);
    checkParts(part.parts, pp, issues);
  }
}

/**
 * Lightweight structural check + OpenStatera namespace constraints.
 * This does NOT replace validation against the official OSCAL schema (validate twice).
 */
export function validateCatalog(input: unknown): Issue[] {
  const issues: Issue[] = [];
  const root = (input as { catalog?: Catalog })?.catalog;
  if (!root) return [{ level: "error", path: "$", message: "missing root key 'catalog'" }];
  if (!UUID_RE.test(root.uuid ?? "")) issues.push({ level: "error", path: "catalog.uuid", message: "uuid missing or invalid" });
  const md = root.metadata;
  for (const k of ["title", "version", "oscal-version", "last-modified"] as const) {
    if (!md || !md[k]) issues.push({ level: "error", path: `catalog.metadata.${k}`, message: "required" });
  }
  if (md) checkProps(md.props, "catalog.metadata", issues);
  const ids = new Set<string>();
  const visitControl = (c: Control, path: string) => {
    for (const k of Object.keys(c)) if (!CONTROL_KEYS.has(k)) issues.push({ level: "error", path, message: `key '${k}' is not allowed in an OSCAL control – use props/parts/links` });
    if (!c.id || !TOKEN_RE.test(c.id)) issues.push({ level: "error", path, message: "control id missing or not a token" });
    else if (ids.has(c.id)) issues.push({ level: "error", path, message: `duplicate id '${c.id}'` });
    else ids.add(c.id);
    if (!c.title) issues.push({ level: "error", path, message: "control title required" });
    checkProps(c.props, path, issues);
    checkParts(c.parts, path, issues);
    if (!ourProp(c, "jurisdiction")) issues.push({ level: "warning", path, message: "no jurisdiction prop" });
    if (!ourProp(c, "source-ref")) issues.push({ level: "warning", path, message: "no source-ref prop (provenance)" });
    (c.controls ?? []).forEach((cc, i) => visitControl(cc, `${path}.controls[${i}]`));
  };
  const visitGroup = (g: Group, path: string) => {
    for (const k of Object.keys(g)) if (!GROUP_KEYS.has(k)) issues.push({ level: "error", path, message: `key '${k}' is not allowed in an OSCAL group` });
    if (!g.title) issues.push({ level: "error", path, message: "group title required" });
    checkProps(g.props, path, issues);
    (g.controls ?? []).forEach((c, i) => visitControl(c, `${path}.controls[${i}]`));
    (g.groups ?? []).forEach((gg, i) => visitGroup(gg, `${path}.groups[${i}]`));
  };
  (root.controls ?? []).forEach((c, i) => visitControl(c, `catalog.controls[${i}]`));
  (root.groups ?? []).forEach((g, i) => visitGroup(g, `catalog.groups[${i}]`));
  // links pointing to local ids must resolve (cross-catalog links use other URIs)
  for (const c of allControls(root)) for (const l of c.links ?? []) {
    if (l.href.startsWith("#") && !ids.has(l.href.slice(1))) issues.push({ level: "warning", path: `control ${c.id}`, message: `link ${l.href} does not resolve in this catalog` });
  }
  return issues;
}
