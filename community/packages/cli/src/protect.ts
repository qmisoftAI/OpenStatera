// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * openstatera protect – puts the hub proxy in front of the MCP servers an AI client already uses.
 * Each server entry is replaced in place: same name, same tools, but every call goes through the hub.
 * The original entries (which may hold secrets) are kept in the data folder, for the proxy and for "unprotect".
 */
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { APPROVAL_PORT, createUpstream, type GovernanceHub, type ProxyConfig, type ToolDef, type UpstreamDef } from "@openstatera/gateway";

type Json = Record<string, unknown>;
/** One place where an AI client keeps its MCP servers. */
export interface ClientConfig { agent: string; label: string; file: string; path: string[]; servers: Record<string, Json>; project?: string; }
interface Protected { agent: string; server: string; key: string; file: string; path: string[]; proxyFile: string; original: Json; }
export interface ServerResult { key: string; ok: boolean; note?: string; free: string[]; ask: string[]; }
export interface Runtime { command: string; script: string; }
export interface Where { home: string; cwd: string; platform: NodeJS.Platform; env: NodeJS.ProcessEnv; }

const GRANT_DAYS = 90, WAIT_SECONDS = 50;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const short = (v: string) => createHash("sha256").update(v).digest("hex").slice(0, 6);
const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9.-]+/g, "-").replace(/^[^a-z0-9]+|-+$/g, "").slice(0, 24) || "x";
const at = (root: unknown, path: string[]) => path.reduce<unknown>((o, k) => isObject(o) ? o[k] : undefined, root);
const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, "")) as Json;

export function findClients({ home, cwd, platform, env }: Where): { clients: ClientConfig[]; unreadable: string[] } {
  const desktop: string[] = [];
  if (platform === "win32") {
    desktop.push(join(env.APPDATA ?? join(home, "AppData", "Roaming"), "Claude"));
    // the Microsoft Store style package keeps its own copy of the folder
    const pk = join(env.LOCALAPPDATA ?? join(home, "AppData", "Local"), "Packages");
    if (existsSync(pk)) for (const d of readdirSync(pk).filter(d => /^Claude_/i.test(d))) desktop.push(join(pk, d, "LocalCache", "Roaming", "Claude"));
  } else desktop.push(platform === "darwin" ? join(home, "Library", "Application Support", "Claude") : join(home, ".config", "Claude"));

  const claude = join(home, ".claude.json"), here = `${slug(basename(cwd))}-${short(cwd)}`;
  let projectKey = cwd;
  try { const want = cwd.replace(/\\/g, "/").toLowerCase();
    projectKey = Object.keys((readJson(claude).projects ?? {}) as Json).find(k => platform === "win32" ? k.replace(/\\/g, "/").toLowerCase() === want : k === cwd) ?? cwd; } catch { /* reported below */ }
  const places: Omit<ClientConfig, "servers">[] = [
    ...desktop.map((d, i) => ({ agent: i ? `claude-desktop-${i + 1}` : "claude-desktop", label: "Claude Desktop", file: join(d, "claude_desktop_config.json"), path: ["mcpServers"] })),
    { agent: "claude-code", label: "Claude Code", file: claude, path: ["mcpServers"] },
    { agent: `claude-code-${here}`, label: "Claude Code, this project (private)", file: claude, path: ["projects", projectKey, "mcpServers"], project: cwd },
    { agent: `claude-code-shared-${here}`, label: "Claude Code, this project (.mcp.json)", file: join(cwd, ".mcp.json"), path: ["mcpServers"], project: cwd },
    { agent: "cursor", label: "Cursor", file: join(home, ".cursor", "mcp.json"), path: ["mcpServers"] },
    { agent: `cursor-${here}`, label: "Cursor, this project", file: join(cwd, ".cursor", "mcp.json"), path: ["mcpServers"], project: cwd },
    { agent: `vscode-${here}`, label: "VS Code, this project", file: join(cwd, ".vscode", "mcp.json"), path: ["servers"], project: cwd },
    { agent: "windsurf", label: "Windsurf", file: join(home, ".codeium", "windsurf", "mcp_config.json"), path: ["mcpServers"] }
  ];
  const clients: ClientConfig[] = [], unreadable = new Set<string>(), seen = new Set<string>();
  for (const p of places) {
    const id = `${p.file}|${p.path.join("|")}`;
    if (seen.has(id) || !existsSync(p.file)) continue; seen.add(id);
    try {
      const s = at(readJson(p.file), p.path);
      if (isObject(s) && Object.keys(s).length) clients.push({ ...p, servers: Object.fromEntries(Object.entries(s).filter(([, v]) => isObject(v))) as Record<string, Json> });
    } catch { unreadable.add(p.file); }
  }
  return { clients, unreadable: [...unreadable] };
}

/** Copy the gateway (it has no dependencies) next to the data, so protected agents start offline and at a fixed version. */
export function installRuntime(dataDir: string): Runtime {
  const pkg = join(dirname(fileURLToPath(import.meta.resolve("@openstatera/gateway"))), "..", "..");
  const version = (readJson(join(pkg, "package.json"))).version as string;
  const to = join(dataDir, "app", `gateway-${version}`);
  cpSync(join(pkg, "dist", "src"), join(to, "dist", "src"), { recursive: true });
  cpSync(join(pkg, "package.json"), join(to, "package.json"));
  return { command: process.execPath, script: join(to, "dist", "src", "proxy-main.js") };
}

const manifestFile = (dataDir: string) => join(dataDir, "protected.json");
export const loadProtected = (dataDir: string): Protected[] =>
  existsSync(manifestFile(dataDir)) ? JSON.parse(readFileSync(manifestFile(dataDir), "utf8")) as Protected[] : [];
const privateJson = (file: string, v: unknown) => { mkdirSync(dirname(file), { recursive: true, mode: 0o700 }); writeFileSync(file, JSON.stringify(v, null, 2), { mode: 0o600 }); };
const isOurs = (entry: unknown, p: Protected) => isObject(entry) && Array.isArray(entry.args) && entry.args.includes(p.proxyFile);

/** Change server entries of a client file. Reads it again first, because the client may have written it meanwhile. */
function edit(file: string, path: string[], dataDir: string, change: (servers: Json) => void) {
  const text = readFileSync(file, "utf8"); const root = readJson(file); const servers = at(root, path);
  if (!isObject(servers)) throw new Error(`${file} was changed meanwhile, please try again`);
  change(servers);
  const backups = join(dataDir, "backups"); mkdirSync(backups, { recursive: true, mode: 0o700 });
  writeFileSync(join(backups, `${new Date().toISOString().replace(/[:.]/g, "-")}-${short(file)}-${basename(file)}`), text, { mode: 0o600 });
  const indent = /^\uFEFF?\{\r?\n([ \t]+)"/.exec(text)?.[1] ?? "  ";
  writeFileSync(file, JSON.stringify(root, null, indent) + (/\n$/.test(text) ? "\n" : ""));
}

/** The part of a client's entry that says how to reach the real server, or the reason why we leave it alone. */
function upstreamOf(entry: Json): UpstreamDef | string {
  if (entry.type === "sse") return "uses the old SSE transport";
  const def: UpstreamDef = {};
  if (typeof entry.url === "string" || typeof entry.serverUrl === "string") { def.url = (entry.url ?? entry.serverUrl) as string; if (isObject(entry.headers)) def.headers = entry.headers as Record<string, string>; }
  else if (typeof entry.command === "string") {
    def.command = entry.command; def.args = Array.isArray(entry.args) ? entry.args.map(String) : [];
    if (isObject(entry.env)) def.env = Object.fromEntries(Object.entries(entry.env).map(([k, v]) => [k, String(v)]));
    if (typeof entry.cwd === "string") def.cwd = entry.cwd;
  } else return "has no command or address";
  const bad = (v: string, name: boolean) => v.replace(name ? /\$\{[A-Z0-9_]+\}/g : /$^/, "").includes("${");
  if ([def.command, def.url, def.cwd, ...(def.args ?? [])].some(v => v && bad(v, false))
    || [...Object.values(def.env ?? {}), ...Object.values(def.headers ?? {})].some(v => bad(v, true))) return "uses variables that only the client can fill in";
  return def;
}

/**
 * Protect the servers of one client. A server that does not start or answer is left unchanged and reported.
 * Tools run on their own only if the server marks them read-only; everything else asks. Earlier choices are kept.
 */
export async function protectClient(hub: GovernanceHub, manager: string, dataDir: string, c: ClientConfig, rt: Runtime,
                                    options: { port?: number; openBrowser?: boolean; onServer?: (key: string) => void } = {}): Promise<ServerResult[]> {
  const results: ServerResult[] = []; const done: { p: Protected; entry: Json }[] = [];
  const owner = hub.manager(manager).id;
  if (!hub.registry().agents.some(a => a.id === c.agent))
    hub.registerAgent(manager, { id: c.agent, name: c.label, purpose: `${c.label}, added by openstatera protect`, owner, kind: "assistant", riskClass: "minimal" });
  for (const [key, entry] of Object.entries(c.servers)) {
    options.onServer?.(key);
    const known = loadProtected(dataDir).find(p => p.file === c.file && p.key === key && p.path.join() === c.path.join());
    const ours = known && isOurs(entry, known);
    const original = ours ? known.original : entry;
    const fail = (note: string) => results.push({ key, ok: false, note, free: [], ask: [] });
    const def = upstreamOf(original); if (typeof def === "string") { fail(def); continue; }
    const server = known?.server ?? `${c.agent.slice(0, 32)}.${slug(key)}-${short(`${c.file}|${c.path.join("|")}|${key}`)}`;
    const up = createUpstream(server, { ...def, quiet: true, ...(def.command && !def.cwd && c.project ? { cwd: c.project } : {}) });
    let tools: ToolDef[];
    try {
      const before = hub.registry().servers.find(s => s.id === server)?.tools ?? [];
      tools = (await up.tools()).map(t => { const old = before.find(o => o.name === t.name);
        // personalData: assumed until a manager says otherwise
        return { name: t.name, ...(t.description ? { description: t.description } : {}), reversible: old?.reversible ?? t.annotations?.readOnlyHint === true, personalData: old?.personalData ?? true,
          // declared by a manager only: kept, never guessed from what the server claims
          ...(old?.untrustedContent === undefined ? {} : { untrustedContent: old.untrustedContent }), ...(old?.sideEffects === undefined ? {} : { sideEffects: old.sideEffects }) }; });
      if (!tools.length) throw new Error("offers no tools");
      hub.registerServer(manager, { id: server, name: key, purpose: `MCP server "${key}" of ${c.label}`, owner, riskClass: "minimal", tools });
    } catch (e) { fail((e as Error).message.replace(`server ${server}: `, "").replace(`server ${server} `, "")); continue; } finally { up.stop(); }
    const now = new Date().toISOString();
    if (!hub.grants().some(g => g.agent === c.agent && g.server === server && g.tool === "*" && g.status === "active" && g.expiresAt > now))
      hub.grant(manager, { agent: c.agent, server, tool: "*", days: GRANT_DAYS, reason: "openstatera protect" });
    const proxyFile = join(dataDir, "proxies", `${server}.json`);
    privateJson(proxyFile, { agent: c.agent, servers: { [server]: def }, plainNames: true, waitSeconds: WAIT_SECONDS,
      approvalPage: { port: options.port ?? APPROVAL_PORT, ...(options.openBrowser === false ? { openBrowser: false } : {}) } } satisfies ProxyConfig);
    const { command: _c, args: _a, env: _e, cwd: _w, url: _u, serverUrl: _s, headers: _h, type, ...rest } = original;
    done.push({ p: { agent: c.agent, server, key, file: c.file, path: c.path, proxyFile, original },
      entry: { ...rest, ...(type ? { type: "stdio" } : {}), command: rt.command, args: [rt.script, proxyFile], env: { OPENSTATERA_DATA_DIR: dataDir } } });
    results.push({ key, ok: true, free: tools.filter(t => t.reversible).map(t => t.name), ask: tools.filter(t => !t.reversible).map(t => t.name) });
  }
  if (done.length) {
    // remember the originals before the client's file is touched
    privateJson(manifestFile(dataDir), [...loadProtected(dataDir).filter(p => !done.some(d => d.p.server === p.server)), ...done.map(d => d.p)]);
    edit(c.file, c.path, dataDir, servers => { for (const d of done) servers[d.p.key] = d.entry; });
  } else if (!loadProtected(dataDir).some(p => p.agent === c.agent)) hub.deregisterAgent(manager, c.agent);
  return results;
}

/** Put the original entries back. Entries changed by someone else since are left alone. */
export function unprotectAll(hub: GovernanceHub, manager: string, dataDir: string): { key: string; file: string; restored: boolean }[] {
  const all = loadProtected(dataDir), out: { key: string; file: string; restored: boolean }[] = [];
  for (const p of all) {
    let restored = false;
    if (existsSync(p.file) && isOurs(at(readJson(p.file), [...p.path, p.key]), p)) {
      edit(p.file, p.path, dataDir, servers => { servers[p.key] = p.original; }); restored = true;
    }
    if (hub.registry().servers.some(s => s.id === p.server)) hub.deregisterServer(manager, p.server);
    out.push({ key: p.key, file: p.file, restored });
  }
  for (const a of new Set(all.map(p => p.agent))) if (hub.registry().agents.some(x => x.id === a)) hub.deregisterAgent(manager, a);
  privateJson(manifestFile(dataDir), []);
  return out;
}
