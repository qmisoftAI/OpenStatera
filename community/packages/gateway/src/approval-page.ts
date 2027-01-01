// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * Approval page for managers on http://127.0.0.1:<port>. Loopback only; no external resources.
 * Signing in needs the approval passcode; without a passcode the page refuses to work, because an agent could
 * otherwise use it to approve itself. Host, origin and content type are checked against cross-site requests.
 */
import { createHash, randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { resolve } from "node:path";
import { GovernanceHub } from "./hub.js";
import { PAGE_CSS, PAGE_HTML, PAGE_JS } from "./approval-page-html.js";

export const APPROVAL_PORT = 18790;
const SESSION_HOURS = 12, MAX_BODY = 16 * 1024, MAX_FAILS = 5, FAIL_WINDOW_MS = 60000;
const sha256 = (v: string) => createHash("sha256").update(v).digest("base64");
const CSP = `default-src 'none'; script-src 'sha256-${sha256(PAGE_JS)}'; style-src 'sha256-${sha256(PAGE_CSS)}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
/** Tells pages of different data folders apart without showing the path. */
export const hubTag = (dir: string) => createHash("sha256").update(resolve(dir)).digest("hex").slice(0, 16);
export interface PageStatus { app: "openstatera-approvals"; hub: string; watched: boolean; }

export function startApprovalPage(dir: string, osUser: string, port = APPROVAL_PORT): Promise<Server> {
  const sessions = new Map<string, { hub: GovernanceHub; until: number }>();
  let fails: number[] = [], seen = 0;
  const json = (res: ServerResponse, status: number, body: unknown, extra: Record<string, string> = {}) => {
    res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...extra });
    res.end(JSON.stringify(body));
  };
  const body = async (req: IncomingMessage) => {
    let size = 0; const chunks: Buffer[] = [];
    for await (const c of req) { size += (c as Buffer).length; if (size > MAX_BODY) throw new Error("request too large"); chunks.push(c as Buffer); }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
  };
  const server = createServer(async (req, res) => {
    try {
      const bound = (server.address() as { port: number }).port;
      const hosts = [`127.0.0.1:${bound}`, `localhost:${bound}`];
      if (!hosts.includes(req.headers.host ?? "")) return json(res, 403, { error: "host not allowed" });
      if (req.headers.origin && !hosts.includes(req.headers.origin.replace(/^http:\/\//, ""))) return json(res, 403, { error: "origin not allowed" });
      const path = new URL(req.url ?? "/", "http://x").pathname;
      if (req.method === "GET" && path === "/") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": CSP,
          "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
        return res.end(PAGE_HTML);
      }
      if (req.method === "GET" && path === "/api/status")
        return json(res, 200, { app: "openstatera-approvals", hub: hubTag(dir), watched: Date.now() - seen < 70000 } satisfies PageStatus);
      if (req.method === "POST" && !/^application\/json\b/.test(req.headers["content-type"] ?? "")) return json(res, 415, { error: "send JSON" });

      if (req.method === "POST" && path === "/api/login") {
        const passcode = String((await body(req)).passcode ?? "");
        fails = fails.filter(t => Date.now() - t < FAIL_WINDOW_MS);
        if (fails.length >= MAX_FAILS) return json(res, 429, { error: "Too many wrong attempts. Please wait a minute." });
        const hub = new GovernanceHub(dir);
        if (!hub.passcodeSet()) return json(res, 409, { error: "No approval passcode is set yet. Run: npx openstatera protect" });
        try { hub.unlock(passcode); hub.manager(osUser); }
        catch (e) { fails.push(Date.now()); hub.note("approval-page", "refused:login", {}); return json(res, 401, { error: (e as Error).message }); }
        const id = randomBytes(32).toString("base64url");
        sessions.set(id, { hub, until: Date.now() + SESSION_HOURS * 3600000 });
        hub.note(osUser, "approval-page:login", {});
        return json(res, 200, { ok: true }, { "set-cookie": `openstatera=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_HOURS * 3600}` });
      }
      const id = /(?:^|;\s*)openstatera=([\w-]+)/.exec(req.headers.cookie ?? "")?.[1] ?? "";
      const s = sessions.get(id);
      if (!s || s.until < Date.now()) { sessions.delete(id); return json(res, 401, { error: "Please sign in." }); }
      seen = Date.now();
      if (req.method === "GET" && path === "/api/state") {
        const all = s.hub.requests(), r = s.hub.registry(), t = new Date().toISOString();
        return json(res, 200, {
          pending: all.filter(q => q.status === "pending-manager").reverse(),
          recent: all.filter(q => q.status !== "pending-manager").slice(-20).reverse()
            .map(q => ({ id: q.id, agent: q.agent, server: q.server, tool: q.tool, status: q.status, at: q.executedAt ?? q.decidedAt ?? q.createdAt })),
          agents: r.agents.map(a => ({ id: a.id, name: a.name, untrusted: s.hub.exposure(a.id) !== undefined, active: s.hub.grants().some(g => g.agent === a.id && g.status === "active" && g.expiresAt > t) })),
          servers: r.servers.map(x => ({ id: x.id, name: x.name, tools: x.tools.map(y => ({ name: y.name, ask: !y.reversible })) })),
          log: s.hub.verifyLog()
        });
      }
      if (req.method !== "POST") return json(res, 404, { error: "not found" });
      const b = await body(req);
      switch (path) {
        case "/api/decide": s.hub.decideAsManager(osUser, String(b.id), b.approve === true); break;
        case "/api/tool": s.hub.setToolAsks(osUser, String(b.server), String(b.tool), b.ask !== false); break;
        case "/api/stop": s.hub.revokeAgent(osUser, String(b.agent)); break;
        case "/api/logout": sessions.delete(id); break;
        default: return json(res, 404, { error: "not found" });
      }
      return json(res, 200, { ok: true });
    } catch (e) { return json(res, 400, { error: (e as Error).message }); }
  });
  return new Promise((ok, fail) => { server.once("error", fail); server.listen(port, "127.0.0.1", () => ok(server)); });
}

/** Is our page for this data folder already served by another process? */
export async function pageStatus(dir: string, port: number): Promise<PageStatus | undefined> {
  try {
    const s = await (await fetch(`http://127.0.0.1:${port}/api/status`, { signal: AbortSignal.timeout(1500) })).json() as PageStatus;
    return s.app === "openstatera-approvals" && s.hub === hubTag(dir) ? s : undefined;
  } catch { return undefined; }
}
