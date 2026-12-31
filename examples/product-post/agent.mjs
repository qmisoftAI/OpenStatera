#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * A small agent: looks up the labelling rules, lets a local model write one post for the EU and one for China,
 * and asks to publish them. It reads its tools from .mcp.json like any AI app and knows nothing about approvals,
 * except that a call can take a while or be refused.
 *
 *   node agent.mjs             writes with a local model through Ollama
 *   node agent.mjs --sample    uses ready-made texts, no model needed
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";

const folder = new URL(".", import.meta.url), OLLAMA = "http://127.0.0.1:11434";
const say = (who, what) => console.log(`${who.padEnd(10)} ${what}`);
const SAMPLE = {
  EU: "Meet the Lumo desk lamp: five brightness levels, up to 20 hours without a cable, and an aluminium arm with a 3-year warranty.",
  CN: "全新 Lumo 台灯：五档亮度，USB-C 充电，续航最长 20 小时，铝合金灯臂，三年质保。"
};
const MARKETS = {
  EU: { language: "English", notice: "This text was written with AI." },
  CN: { language: "Simplified Chinese", notice: "本文由人工智能生成。" }
};

/** Start one server from .mcp.json and talk to it (MCP over stdio). */
async function connect(name, { command, args = [], env = {} }) {
  const p = spawn(command, args, { cwd: folder, env: { ...process.env, ...env }, stdio: ["pipe", "pipe", "ignore"] });
  const open = new Map(); let next = 1;
  const failAll = e => { for (const { fail } of open.values()) fail(e); open.clear(); };
  p.on("error", failAll); p.on("exit", () => failAll(new Error(`${name} stopped`)));
  createInterface({ input: p.stdout }).on("line", l => {
    const m = JSON.parse(l), q = open.get(m.id); if (!q) return; open.delete(m.id);
    m.error ? q.fail(new Error(m.error.message)) : q.ok(m.result);
  });
  const rpc = (method, params) => new Promise((ok, fail) => { const id = next++; open.set(id, { ok, fail }); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n"); });
  await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "product-post-agent", version: "1.0.0" } });
  p.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  const { tools } = await rpc("tools/list", {});
  return { tools: tools.map(t => t.name), close: () => p.stdin.end(), call: (tool, a = {}) => rpc("tools/call", { name: tool, arguments: a }) };
}
const message = r => r.content?.[0]?.text ?? "";
const data = r => { if (r.isError) throw new Error(message(r)); return r.structuredContent ?? JSON.parse(message(r)); };

async function localModel() {
  if (process.argv.includes("--sample")) return undefined;
  try {
    const { models } = await (await fetch(`${OLLAMA}/api/tags`, { signal: AbortSignal.timeout(3000) })).json();
    const model = process.env.OLLAMA_MODEL ?? models[0]?.name; if (model) return model;
  } catch { /* not running */ }
  throw new Error("No local model found. Start Ollama and pull a model, or run: node agent.mjs --sample");
}
async function write(model, product, market) {
  if (!model) return SAMPLE[market];
  const prompt = `Write a short product post in ${MARKETS[market].language}, at most three sentences. Use only these facts, invent nothing. Answer with the post only.\n${JSON.stringify(product)}`;
  const r = await fetch(`${OLLAMA}/api/chat`, { method: "POST", body: JSON.stringify({ model, stream: false, messages: [{ role: "user", content: prompt }] }) });
  if (!r.ok) throw new Error(`Ollama: HTTP ${r.status} ${await r.text()}`);
  return (await r.json()).message.content.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}

/** Publish, and wait for the person if the answer takes longer than one call. */
async function publish(publisher, post) {
  let r = await publisher.call("publish_post", post);
  for (let i = 0; message(r).startsWith("NOT EXECUTED") && i < 10; i++) {
    const { id } = r.structuredContent; say("agent", "still waiting for a decision, I will look again in a minute");
    await new Promise(ok => setTimeout(ok, 60000));
    const { status } = data(await publisher.call("governance__request_status", { id }));
    if (status === "approved") return publisher.call("governance__execute", { id });
    if (status === "rejected") return { isError: true, content: [{ text: "rejected" }] };
  }
  return r;
}

const servers = JSON.parse(readFileSync(new URL(".mcp.json", folder), "utf8")).mcpServers, open = [];
try {
  const model = await localModel();
  const publisher = await connect("publisher", servers.publisher); open.push(publisher);
  if (!publisher.tools.includes("governance__execute")) throw new Error("This agent is not protected yet. Run in this folder: npx openstatera protect");
  const rules = await connect("rules", servers.rules); open.push(rules);

  const product = data(await publisher.call("get_product")); say("agent", `product: ${product.name}`);
  say("agent", model ? `writing with ${model}, on this computer` : "using the ready-made sample texts");
  for (const [market, { notice }] of Object.entries(MARKETS)) {
    console.log(`\n${market}`);
    for (const id of market === "CN" ? ["cn-lbl-explicit-text", "cn-lbl-user-declare"] : ["eu-aia-art50-2", "eu-aia-art50-4"])
      say("rule", `${id}: ${data(await rules.call("get_control", { id })).result.title}`);
    // the notice is added by code, so it never depends on the model
    const post = { market, text: `${await write(model, product, market)}\n\n${notice}` };
    say("post", post.text.replace(/\n+/g, " "));
    const c = data(await publisher.call("check_post", post)); say("check", `${c.ok ? "ok" : "missing"}: ${c.note}`);
    say("agent", "asks to publish, please decide on the approval page: http://127.0.0.1:18790");
    const r = await publish(publisher, post);
    say("result", r.isError ? `not published (${message(r)})` : `published: ${data(r).published}`);
  }
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { for (const s of open) s.close(); }
