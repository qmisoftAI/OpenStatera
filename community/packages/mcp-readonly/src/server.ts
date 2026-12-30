// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Minimal MCP server (JSON-RPC 2.0 over stdio, newline-delimited) without SDK dependency.
 * Read-only: it only answers questions about local OSCAL catalogs (OpenStatera profile).
 * No network access, no writes.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { parse } from "yaml";
import { type Catalog, type Control, allControls, ourProp, ourProps, validateCatalog } from "@openstatera/oscal-profile";

export const PROTOCOL_VERSION = "2025-06-18";
type Json = Record<string, unknown>;
interface Rpc { jsonrpc: "2.0"; id?: number | string | null; method: string; params?: Json; }

export interface LoadedCatalog { file: string; catalog: Catalog; }

export function loadCatalogs(dir: string): LoadedCatalog[] {
  return readdirSync(dir)
    .filter(f => /\.oscal\.(ya?ml|json)$/i.test(f))
    .map(f => {
      const raw = readFileSync(join(dir, f), "utf8");
      const doc = f.endsWith(".json") ? JSON.parse(raw) : parse(raw);
      const errors = validateCatalog(doc).filter(i => i.level === "error");
      if (errors.length) throw new Error(`${f}: ${errors[0].path} ${errors[0].message}`);
      return { file: f, catalog: doc.catalog as Catalog };
    });
}

const TOOLS = [
  { name: "list_catalogs", description: "List loaded governance catalogs (laws/standards packs) with version and number of controls.",
    inputSchema: { type: "object", properties: {} } },
  { name: "find_controls", description: "Find requirements by jurisdiction (EU, CN, KR, VN, JP, SG …), legal role, obligation type or free text.",
    inputSchema: { type: "object", properties: {
      jurisdiction: { type: "string" }, legalRole: { type: "string" }, obligationType: { type: "string" },
      riskClass: { type: "string" }, text: { type: "string" }, limit: { type: "number" } } } },
  { name: "get_control", description: "Get one requirement with statement, provenance and related requirements.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } }
];

function summary(c: Control, file: string): Json {
  return { id: c.id, title: c.title, catalog: file,
    jurisdiction: ourProp(c, "jurisdiction"), legalRole: ourProps(c, "legal-role"),
    riskClass: ourProps(c, "risk-class"), obligationType: ourProps(c, "obligation-type"),
    inForceFrom: ourProp(c, "in-force-from"), sourceRef: ourProp(c, "source-ref") };
}

export class ReadOnlyGovernanceServer {
  constructor(private readonly catalogs: LoadedCatalog[]) {}

  private callTool(name: string, args: Json): unknown {
    if (name === "list_catalogs") {
      return this.catalogs.map(({ file, catalog }) => ({ file, title: catalog.metadata.title,
        version: catalog.metadata.version, controls: [...allControls(catalog)].length }));
    }
    if (name === "find_controls") {
      const limit = typeof args.limit === "number" ? args.limit : 50;
      const text = typeof args.text === "string" ? args.text.toLowerCase() : undefined;
      const out: Json[] = [];
      for (const { file, catalog } of this.catalogs) for (const c of allControls(catalog)) {
        if (args.jurisdiction && ourProp(c, "jurisdiction") !== args.jurisdiction) continue;
        if (args.legalRole && !ourProps(c, "legal-role").includes(String(args.legalRole))) continue;
        if (args.obligationType && !ourProps(c, "obligation-type").includes(String(args.obligationType))) continue;
        if (args.riskClass && !ourProps(c, "risk-class").includes(String(args.riskClass))) continue;
        if (text && !JSON.stringify([c.title, c.parts]).toLowerCase().includes(text)) continue;
        out.push(summary(c, file));
        if (out.length >= limit) return out;
      }
      return out;
    }
    if (name === "get_control") {
      for (const { file, catalog } of this.catalogs) for (const c of allControls(catalog)) {
        if (c.id === args.id) return { ...summary(c, file),
          statement: c.parts?.find(p => p.name === "statement" && !(p as { class?: string }).class)?.prose,
          translations: Object.fromEntries((c.parts ?? [])
            .filter(p => p.name === "statement" && (p as { class?: string }).class)
            .map(p => [(p as { class?: string }).class as string, p.prose])),
          guidance: c.parts?.find(p => p.name === "guidance")?.prose,
          related: (c.links ?? []).map(l => ({ href: l.href, rel: l.rel })) };
      }
      throw new Error(`control ${String(args.id)} not found`);
    }
    throw new Error(`unknown tool ${name}`);
  }

  /** Handle one JSON-RPC message; returns the response or undefined for notifications. */
  handle(msg: Rpc): Json | undefined {
    const reply = (result: unknown) => ({ jsonrpc: "2.0", id: msg.id ?? null, result });
    const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id: msg.id ?? null, error: { code, message } });
    if (msg.id === undefined) return undefined; // notification (e.g. notifications/initialized)
    switch (msg.method) {
      case "initialize":
        return reply({ protocolVersion: PROTOCOL_VERSION, capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "openstatera-readonly", version: "0.4.0" },
          instructions: "Read-only access to OpenStatera governance catalogs. Results support compliance work; they are not legal advice." });
      case "ping": return reply({});
      case "tools/list": return reply({ tools: TOOLS });
      case "tools/call": {
        const name = String(msg.params?.name ?? "");
        try {
          const data = this.callTool(name, (msg.params?.arguments as Json) ?? {});
          return reply({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: { result: data }, isError: false });
        } catch (e) {
          return reply({ content: [{ type: "text", text: (e as Error).message }], isError: true });
        }
      }
      default: return fail(-32601, `method not found: ${msg.method}`);
    }
  }
}

/** Serve the catalogs over stdio, one JSON-RPC message per line. */
export function serveStdio(catalogs: LoadedCatalog[]): void {
  const server = new ReadOnlyGovernanceServer(catalogs);
  createInterface({ input: process.stdin }).on("line", line => {
    if (!line.trim()) return;
    let res;
    try { res = server.handle(JSON.parse(line)); }
    catch { res = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }; }
    if (res) process.stdout.write(JSON.stringify(res) + "\n");
  });
}
