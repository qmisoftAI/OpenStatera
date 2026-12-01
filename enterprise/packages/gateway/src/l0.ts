// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
/** Minimal L0 client for the gateway (separate from community code by design). */
export interface L0 { request(method: string, path: string, body?: unknown): Promise<unknown>; }

export function l0Client(baseUrl: string, token: string, fetchImpl: typeof fetch = fetch): L0 {
  const base = new URL(baseUrl);
  if (base.protocol !== "https:" && !["localhost", "127.0.0.1", "::1"].includes(base.hostname))
    throw new Error("L0 baseUrl must use https");
  return {
    async request(method, path, body) {
      const u = new URL(path, base);
      if (u.host !== base.host) throw new Error("request leaves L0 host");
      const res = await fetchImpl(u, { method,
        headers: { Authorization: `Token ${token}`, Accept: "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined });
      const text = await res.text();
      if (!res.ok) throw new Error(`${method} ${path}: ${res.status}`);
      return text ? JSON.parse(text) : undefined;
    }
  };
}
