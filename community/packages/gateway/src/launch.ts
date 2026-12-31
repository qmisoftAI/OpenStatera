// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/**
 * How to start a program the way MCP clients do. On Windows "npx" is npx.cmd, which Node only starts through cmd.exe;
 * the arguments are then quoted so that cmd.exe passes them on unchanged. Elsewhere nothing changes.
 */
import { existsSync } from "node:fs";
import { delimiter, extname, isAbsolute, join, resolve } from "node:path";

export interface Launch { file: string; args: string[]; verbatim: boolean; }

function find(command: string, env: NodeJS.ProcessEnv): string {
  const exts = extname(command) ? [""] : (env.PATHEXT ?? ".COM;.EXE;.BAT;.CMD").split(";");
  const path = Object.entries(env).find(([k]) => k.toLowerCase() === "path")?.[1] ?? "";
  const dirs = isAbsolute(command) || /[\\/]/.test(command) ? [""] : path.split(delimiter);
  for (const d of dirs) for (const x of exts) { const f = d ? join(d, command + x) : resolve(command + x); if (existsSync(f)) return f; }
  return command;
}
const META = /([()\][%!^"`<>&|;, *?])/g;
/** Quote for the program's own argument parser, then escape for cmd.exe – twice, because a .cmd file expands them again. */
export function quoteForCmd(arg: string): string {
  const quoted = `"${arg.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\*)$/, "$1$1")}"`;
  return quoted.replace(META, "^$1").replace(META, "^$1");
}
export function launch(command: string, args: string[], platform = process.platform, env = process.env): Launch {
  if (platform !== "win32") return { file: command, args, verbatim: false };
  const file = find(command, env);
  if (!/\.(cmd|bat)$/i.test(file)) return { file, args, verbatim: false };
  const line = [file.replace(META, "^$1"), ...args.map(quoteForCmd)].join(" ");
  return { file: env.ComSpec ?? env.comspec ?? "cmd.exe", args: ["/d", "/s", "/c", `"${line}"`], verbatim: true };
}
