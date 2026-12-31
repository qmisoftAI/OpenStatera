#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * A small MCP server that stands in for your shop or social media account. "Publishing" only writes a file to
 * ./published, nothing goes online. Replace publish() with a call to your own system to make it real.
 */
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const here = f => new URL(f, import.meta.url);
const text = { type: "string", description: "The whole post, including the notice that AI wrote it" };
const market = { type: "string", enum: ["EU", "CN"], description: "Where the post appears" };
const TOOLS = [
  { name: "get_product", description: "Facts about the product. Use only these facts in a post.", annotations: { readOnlyHint: true }, inputSchema: { type: "object", properties: {} } },
  { name: "check_post", description: "Check whether a post carries a visible AI notice for its market.", annotations: { readOnlyHint: true },
    inputSchema: { type: "object", properties: { market, text }, required: ["market", "text"] } },
  { name: "publish_post", description: "Publish a post. Cannot be undone.", annotations: { readOnlyHint: false, destructiveHint: true },
    inputSchema: { type: "object", properties: { market, text }, required: ["market", "text"] } }
];

/** Fixed rules in code, not in a prompt: a language model may forget the notice, this check does not. */
function check({ market, text }) {
  if (!["EU", "CN"].includes(market) || typeof text !== "string" || !text.trim()) throw new Error("market (EU or CN) and text are required");
  const visible = market === "CN" ? /(人工智能|AI).{0,6}(生成|合成)/.test(text) : /\b(AI|artificial intelligence)\b/i.test(text);
  return market === "CN"
    ? { ok: visible, rule: "cn-lbl-explicit-text", note: visible ? "visible AI notice found" : "China: add a visible notice, for example 本文由人工智能生成" }
    : { ok: visible, rule: "eu-aia-art50-4", note: visible ? "visible AI notice found" : "house rule for the EU: say that AI wrote the post" };
}
const escape = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function publish(post) {
  const c = check(post); if (!c.ok) throw new Error(`not published – ${c.note} (${c.rule})`);
  const id = randomUUID(), you = "example-company";
  // The five elements named in cn-lbl-implicit-metadata. Where they go in a file depends on the format, see the rule pack.
  const label = JSON.stringify({ Label: "1", ContentProducer: you, ProduceID: id, ContentPropagator: you, PropagateID: id });
  mkdirSync(here("published/"), { recursive: true });
  const file = `published/${post.market}-${id.slice(0, 8)}.html`;
  writeFileSync(here(file), `<!DOCTYPE html>\n<html lang="${post.market === "CN" ? "zh-Hans" : "en"}"><head><meta charset="utf-8"><meta name="AIGC" content="${escape(label)}"></head>\n<body>${post.text.split("\n").filter(l => l.trim()).map(l => `<p>${escape(l)}</p>`).join("\n")}</body></html>\n`);
  return { published: file };
}

createInterface({ input: process.stdin }).on("line", line => {
  const m = JSON.parse(line); if (m.id === undefined) return;
  const send = o => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, ...o }) + "\n");
  if (m.method === "initialize") return send({ result: { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "example-publisher", version: "1.0.0" } } });
  if (m.method === "ping") return send({ result: {} });
  if (m.method === "tools/list") return send({ result: { tools: TOOLS } });
  if (m.method !== "tools/call") return send({ error: { code: -32601, message: "method not found" } });
  try {
    const { name, arguments: a = {} } = m.params;
    const out = name === "get_product" ? JSON.parse(readFileSync(here("product.json"), "utf8")) : name === "check_post" ? check(a) : name === "publish_post" ? publish(a) : undefined;
    if (!out) throw new Error(`unknown tool ${name}`);
    send({ result: { content: [{ type: "text", text: JSON.stringify(out) }], structuredContent: out, isError: false } });
  } catch (e) { send({ result: { content: [{ type: "text", text: e.message }], isError: true } }); }
});
