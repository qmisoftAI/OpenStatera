// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/** openstatera rules – search the rule packs in the terminal. */
import { type LoadedCatalog } from "@openstatera/mcp-readonly";
import { allControls, ourProp, ourProps } from "@openstatera/oscal-profile";

/** Search title, statement and obligation type; optionally one jurisdiction. */
export function searchRules(catalogs: LoadedCatalog[], text: string, jurisdiction?: string): string[] {
  const needle = text.toLowerCase(), out: string[] = [];
  for (const { catalog } of catalogs) for (const c of allControls(catalog)) {
    const where = ourProp(c, "jurisdiction");
    if (jurisdiction && where !== jurisdiction.toUpperCase()) continue;
    const statement = c.parts?.find(p => p.name === "statement")?.prose ?? "";
    if (!`${c.id} ${c.title} ${statement} ${ourProps(c, "obligation-type").join(" ")}`.toLowerCase().includes(needle)) continue;
    out.push(`${where ?? "?"}  ${c.title}\n    applies from ${ourProp(c, "in-force-from") ?? "(no date)"} · ${ourProp(c, "source-ref") ?? "no source"} · ${c.id}`);
  }
  return out;
}
