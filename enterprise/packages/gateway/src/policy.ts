// SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2
// Copyright 2026 The OpenStatera Authors – Fair Core License 1.0 (see enterprise/LICENSE)
/** Per-agent policy: which tools, which L0 paths. Deny by default. */
export interface AgentPolicy {
  tools: string[];                 // e.g. ["l0_get", "propose_change", "proposal_status"]
  readPaths: string[];             // allowed path prefixes for GET, e.g. ["/api/frameworks/"]
  writePaths: string[];            // allowed path prefixes for proposals
}
export interface Policy { agents: Record<string, AgentPolicy>; }

export function allowedTool(p: Policy, agent: string, tool: string): boolean {
  return !!p.agents[agent]?.tools.includes(tool);
}
export function allowedPath(p: Policy, agent: string, path: string, kind: "read" | "write"): boolean {
  if (!path.startsWith("/api/") || path.includes("..")) return false;
  const list = kind === "read" ? p.agents[agent]?.readPaths : p.agents[agent]?.writePaths;
  return !!list?.some(prefix => path.startsWith(prefix));
}
