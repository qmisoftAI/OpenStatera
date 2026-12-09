// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
/**
 * Streamable HTTP transport (MCP 2025-06-18) for the hub proxy, for agents that talk MCP over HTTP.
 * - Loopback only (127.0.0.1 / ::1 / localhost); browsers' cross-site requests are refused (Origin check).
 * - Every request carries "Authorization: Bearer <agent token>" issued by a manager (openstatera-govern token).
 *   The token must belong to the agent this proxy serves.
 * - POST /mcp with one JSON-RPC message; answers as application/json; notifications get 202.
 *   No server-initiated stream (GET answers 405).
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { GovernanceHub } from "./hub.js";
import type { HubProxy } from "./proxy.js";

export const LOOPBACK = new Set(["127.0.0.1", "::1", "localhost"]);
const MAX_BODY = 1024 * 1024;

function originAllowed(origin: string | undefined): boolean {
  if (!origin) return true; // non-browser clients send no Origin
  try { return LOOPBACK.has(new URL(origin).hostname.replace(/^\[|\]$/g, "")); } catch { return false; }
}
function send(res: ServerResponse, status: number, body?: unknown, extra: Record<string, string> = {}) {
  res.writeHead(status, { ...(body === undefined ? {} : { "content-type": "application/json" }), ...extra });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}
const rpcError = (code: number, message: string) => ({ jsonrpc: "2.0", id: null, error: { code, message } });

export function startHttpProxy(hub: GovernanceHub, proxy: HubProxy, host = "127.0.0.1", port = 18700, path = "/mcp"): Promise<Server> {
  if (!LOOPBACK.has(host)) throw new Error(`refusing to listen on ${host}: the hub proxy serves local agents only (use 127.0.0.1)`);
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    try {
      if (new URL(req.url ?? "/", "http://x").pathname !== path) return send(res, 404, rpcError(-32000, "not found"));
      if (!originAllowed(req.headers.origin)) { hub.note("gateway", "refused:origin", { origin: req.headers.origin }); return send(res, 403, rpcError(-32000, "origin not allowed")); }
      const auth = req.headers.authorization ?? "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
      const agent = token ? hub.agentForToken(token) : undefined;
      if (!agent) return send(res, 401, rpcError(-32001, "missing or invalid agent token"), { "www-authenticate": "Bearer" });
      if (agent !== proxy.agent) { hub.note("gateway", "refused:token-agent-mismatch", { token: agent, proxy: proxy.agent }); return send(res, 403, rpcError(-32001, "token belongs to another agent")); }
      if (req.method !== "POST") return send(res, 405, rpcError(-32000, "use POST"), { allow: "POST" });
      let size = 0; const chunks: Buffer[] = [];
      for await (const c of req) { size += (c as Buffer).length; if (size > MAX_BODY) return send(res, 413, rpcError(-32000, "request too large")); chunks.push(c as Buffer); }
      let msg: unknown;
      try { msg = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return send(res, 400, rpcError(-32700, "parse error")); }
      if (Array.isArray(msg) || typeof msg !== "object" || msg === null) return send(res, 400, rpcError(-32600, "one JSON-RPC message per request"));
      const out = await proxy.handle(msg as Parameters<HubProxy["handle"]>[0]);
      if (out === undefined) return send(res, 202);
      return send(res, 200, out);
    } catch (e) { return send(res, 500, rpcError(-32603, (e as Error).message)); }
  });
  return new Promise((ok, fail) => { server.once("error", fail); server.listen(port, host, () => ok(server)); });
}
