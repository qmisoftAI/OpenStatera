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
import { type Catalog, type Control, NAMES, allControls, ourProp, ourProps, validateCatalog } from "@openstatera/oscal-profile";

export const PROTOCOL_VERSION = "2025-06-18";
const DEFAULT_LIMIT = 50;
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

const NO_SIDE_EFFECTS = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const TOOLS = [
  { name: "list_catalogs", title: "List rule catalogs",
    description: "List the rule catalogs this server has loaded, each with file name, title, version and number of requirements. "
      + "Call it first to see which laws are covered. To search the requirements themselves, use find_controls. Reads local files only.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: NO_SIDE_EFFECTS },
  { name: "find_controls", title: "Search legal requirements",
    description: "Search legal requirements on AI, such as the EU AI Act and China's AI-labelling rules. All filters are optional and combined with AND; "
      + "without filters it lists everything up to the limit. Returns a summary per requirement: id, title, jurisdiction, legal roles, risk class, "
      + "obligation type, start date (inForceFrom) and source article. It does not return the requirement text: pass the id to get_control for that. "
      + "An empty list means that no loaded requirement matches, not that no legal duty exists. Reads local files only; not legal advice.",
    inputSchema: { type: "object", additionalProperties: false, properties: {
      jurisdiction: { type: "string", enum: NAMES["jurisdiction"], description: "Where the rule applies: EU, CN (China) and so on, INT for international. list_catalogs shows what is loaded." },
      legalRole: { type: "string", enum: NAMES["legal-role"], description: "Role of the organisation under the law. EU example: 'deployer' uses an AI system, 'provider' develops or markets it. China example: 'generation-service-provider'." },
      obligationType: { type: "string", enum: NAMES["obligation-type"], description: "Kind of duty, for example 'labelling', 'transparency' or 'human-oversight'." },
      riskClass: { type: "string", enum: NAMES["risk-class"], description: "Risk class in the EU AI Act sense, for example 'high-risk' or 'prohibited'. Requirements from China have none, so leave it out when searching them." },
      text: { type: "string", description: "Word or phrase to find in title, requirement text, guidance or translation. Matched as one exact phrase, ignoring case; a single word such as 'image' finds the most." },
      limit: { type: "integer", minimum: 1, default: DEFAULT_LIMIT, description: `Maximum number of results, ${DEFAULT_LIMIT} if omitted. If exactly this many come back, there may be more.` } } },
    annotations: NO_SIDE_EFFECTS },
  { name: "get_control", title: "Read one legal requirement",
    description: "Get the full entry of one requirement by its id: the requirement in plain words, guidance, translations, source article, start date and links to related requirements in other laws. "
      + "Use it after find_controls, which supplies the ids. An unknown id returns an error. The text is a summary in our own words, not the wording of the law; not legal advice.",
    inputSchema: { type: "object", additionalProperties: false, properties: {
      id: { type: "string", description: "Requirement id exactly as returned by find_controls, for example 'eu-aia-art50-2' or 'cn-lbl-explicit-image'." } }, required: ["id"] },
    annotations: NO_SIDE_EFFECTS }
];

/** Reject misspelled filters and values: ignoring them would return rules that do not match the question. */
function checkArgs(name: string, args: Json): void {
  const props = TOOLS.find(t => t.name === name)?.inputSchema.properties as Record<string, { type: string; enum?: readonly string[] }> | undefined;
  if (!props) return;
  for (const [key, value] of Object.entries(args)) {
    const rule = Object.hasOwn(props, key) ? props[key] : undefined;
    if (!rule) throw new Error(`unknown argument '${key}' – use: ${Object.keys(props).join(", ") || "none"}`);
    if (rule.type === "integer" ? !(Number.isInteger(value) && Number(value) > 0) : typeof value !== rule.type) throw new Error(`'${key}' must be a ${rule.type === "integer" ? "positive integer" : rule.type}`);
    if (rule.enum && !rule.enum.includes(String(value))) throw new Error(`unknown ${key} '${String(value)}' – use one of: ${rule.enum.join(", ")}`);
  }
}

function summary(c: Control, file: string): Json {
  return { id: c.id, title: c.title, catalog: file,
    jurisdiction: ourProp(c, "jurisdiction"), legalRole: ourProps(c, "legal-role"),
    riskClass: ourProps(c, "risk-class"), obligationType: ourProps(c, "obligation-type"),
    inForceFrom: ourProp(c, "in-force-from"), sourceRef: ourProp(c, "source-ref") };
}

export class ReadOnlyGovernanceServer {
  constructor(private readonly catalogs: LoadedCatalog[]) {}

  private callTool(name: string, args: Json): unknown {
    checkArgs(name, args);
    if (name === "list_catalogs") {
      return this.catalogs.map(({ file, catalog }) => ({ file, title: catalog.metadata.title,
        version: catalog.metadata.version, controls: [...allControls(catalog)].length }));
    }
    if (name === "find_controls") {
      const limit = typeof args.limit === "number" ? args.limit : DEFAULT_LIMIT;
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
          serverInfo: { name: "openstatera-readonly", version: "0.5.0" },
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
