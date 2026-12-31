#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadCatalogs, serveStdio } from "@openstatera/mcp-readonly";
import { runDemo } from "./demo.js";
import { approvals, protect, unprotect } from "./protect-cli.js";
import { searchRules } from "./rules.js";

const HELP = `openstatera – control what your AI agents are allowed to do

  openstatera protect [--dry-run]      put your AI app's tools behind approvals
  openstatera approvals                open the approval page
  openstatera unprotect                put everything back as it was
  openstatera demo                     see the approval rules at work (simulated agent)
  openstatera rules <word> [EU|CN]     search the EU AI Act and China labelling rules
  openstatera mcp                      serve the rules to an AI agent (MCP over stdio)
  openstatera --version

Runs offline. Set OPENSTATERA_CATALOG_DIR to use your own rule packs. Not legal advice.`;

/** Own packs, else the packs shipped in the npm package, else the packs of the repository. */
function packs() {
  const shipped = fileURLToPath(new URL("../../packs/", import.meta.url));
  const repo = fileURLToPath(new URL("../../../../packs/", import.meta.url));
  const own = process.env.OPENSTATERA_CATALOG_DIR;
  if (own) return loadCatalogs(own);
  // The basic pack is a shorter starter version of the full EU pack; both together would list rules twice.
  return loadCatalogs(existsSync(shipped) ? shipped : repo).filter(c => c.file !== "eu-ai-act-basic.oscal.yaml");
}

const [command, ...args] = process.argv.slice(2);
switch (command) {
  case "demo": {
    const tty = process.stdout.isTTY === true;
    await runDemo({ color: tty && !process.env.NO_COLOR, delayMs: tty ? 900 : 0, print: l => console.log(l) });
    break;
  }
  case "rules": {
    if (!args[0]) { console.error("usage: openstatera rules <word> [EU|CN]"); process.exitCode = 1; break; }
    const hits = searchRules(packs(), args[0], args[1]);
    console.log(hits.length ? hits.join("\n") : `no rule found for '${args[0]}'`);
    console.log(`\n${hits.length} rule(s). Draft packs, legal review pending. Not legal advice.`);
    break;
  }
  case "protect": case "unprotect": case "approvals":
    try { await (command === "protect" ? protect(args) : command === "unprotect" ? unprotect() : approvals()); }
    catch (e) { console.error((e as Error).message); process.exitCode = 1; }
    break;
  case "mcp": serveStdio(packs()); break;
  case "--version": case "-v":
    console.log(JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version); break;
  case undefined: case "help": case "--help": case "-h": console.log(HELP); break;
  default: console.error(`unknown command '${command}'\n\n${HELP}`); process.exitCode = 1;
}
