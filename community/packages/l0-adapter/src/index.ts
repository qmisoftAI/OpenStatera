// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
// Copyright 2026 The OpenStatera Authors
/**
 * REST adapter to CISO Assistant (L0).
 * - Only documented REST endpoints, no imports of L0 code (keeps the AGPL boundary).
 * - Sovereignty: only hosts on the allowlist are contacted (default: localhost + configured base URL host).
 * Endpoint paths are configurable; verify them against the L0 API docs in the boarding spike.
 */
export interface AdapterOptions {
  baseUrl: string;                 // e.g. https://ciso.local:8443
  token: string;                   // personal access token of a dedicated, restricted user
  allowedHosts?: string[];         // extra hosts allowed besides baseUrl host
  fetchImpl?: typeof fetch;        // for tests
  paths?: Partial<typeof DEFAULT_PATHS>;
}

export const DEFAULT_PATHS = {
  frameworks: "/api/frameworks/",
  requirementNodes: "/api/requirement-nodes/",
  storedLibraries: "/api/stored-libraries/",
  uploadLibrary: "/api/stored-libraries/upload/",
  importLibrary: "/api/stored-libraries/{id}/import/"
};

export class L0Error extends Error { constructor(msg: string, readonly status?: number) { super(msg); } }

export class CisoAssistantAdapter {
  private readonly base: URL;
  private readonly allowed: Set<string>;
  private readonly f: typeof fetch;
  readonly paths: typeof DEFAULT_PATHS;

  constructor(private readonly opt: AdapterOptions) {
    this.base = new URL(opt.baseUrl);
    if (this.base.protocol !== "https:" && !["localhost", "127.0.0.1", "::1"].includes(this.base.hostname)) {
      throw new L0Error("baseUrl must use https (plain http only for localhost)");
    }
    if (!opt.token) throw new L0Error("token required");
    this.allowed = new Set([this.base.host, ...(opt.allowedHosts ?? [])]);
    this.f = opt.fetchImpl ?? fetch;
    this.paths = { ...DEFAULT_PATHS, ...(opt.paths ?? {}) };
  }

  private url(path: string, query?: Record<string, string>): URL {
    const u = new URL(path, this.base);
    if (!this.allowed.has(u.host)) throw new L0Error(`host ${u.host} not on allowlist`);
    for (const [k, v] of Object.entries(query ?? {})) u.searchParams.set(k, v);
    return u;
  }

  private async request<T>(method: string, path: string, body?: BodyInit, headers: Record<string, string> = {}, query?: Record<string, string>): Promise<T> {
    const res = await this.f(this.url(path, query), {
      method, body,
      headers: { Authorization: `Token ${this.opt.token}`, Accept: "application/json", ...headers }
    });
    if (!res.ok) throw new L0Error(`${method} ${path} failed with ${res.status}`, res.status);
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  get<T = unknown>(path: string, query?: Record<string, string>): Promise<T> { return this.request<T>("GET", path, undefined, {}, query); }

  /** Follows DRF-style pagination ({results, next}). */
  async list<T = unknown>(path: string, query?: Record<string, string>): Promise<T[]> {
    const out: T[] = [];
    let page: { results?: T[]; next?: string | null } | T[] = await this.get(path, query);
    for (;;) {
      if (Array.isArray(page)) { out.push(...page); break; }
      out.push(...(page.results ?? []));
      if (!page.next) break;
      const next = new URL(page.next);
      if (!this.allowed.has(next.host)) throw new L0Error("pagination link leaves allowlist");
      page = await this.get(next.pathname + next.search);
    }
    return out;
  }

  listFrameworks() { return this.list<{ id: string; name: string; urn?: string }>(this.paths.frameworks); }

  /** Upload a library YAML (as produced by @openstatera/converter). */
  uploadLibrary(yaml: string, filename = "library.yaml") {
    const form = new FormData();
    form.append("file", new Blob([yaml], { type: "application/x-yaml" }), filename);
    return this.request<unknown>("POST", this.paths.uploadLibrary, form);
  }

  /** Load a stored library into L0 (id or URN), so its framework becomes usable. */
  importLibrary(idOrUrn: string) {
    return this.request<unknown>("POST", this.paths.importLibrary.replace("{id}", encodeURIComponent(idOrUrn)));
  }

  /** Upload a library YAML and load it in one step. The URN is read from the YAML. */
  async installLibrary(yaml: string, filename = "library.yaml") {
    const urn = /^urn:\s*(\S+)\s*$/m.exec(yaml)?.[1];
    if (!urn) throw new L0Error("library YAML has no top-level urn");
    await this.uploadLibrary(yaml, filename);
    await this.importLibrary(urn);
    return urn;
  }
}
