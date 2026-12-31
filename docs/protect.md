<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# Protect the AI app you already use

English | [中文](protect.cn.md)

`openstatera protect` puts OpenStatera between your AI app and the MCP servers it already uses. You need Node.js 22 or newer.

```bash
npx openstatera protect --dry-run   # only show what was found
npx openstatera protect             # set it up
```

Run it yourself in a terminal, not through an AI agent, because you choose your approval passcode there.
For servers that belong to one project, run it in that project's folder.

## What happens
1. It looks for MCP servers in Claude Desktop, Claude Code, Cursor, VS Code (project) and Windsurf, and asks which apps to protect.
2. It starts each server once and reads its list of tools.
3. It replaces the server's entry with one that goes through OpenStatera. The server and tool names stay the same.

Restart the AI app afterwards. From then on:
- Tools that the server marks as read-only run directly. **All others ask you every time.** The mark comes from the
  server, so look through the list on the approval page.
- When a call waits, the approval page opens at `http://127.0.0.1:18790`. It shows exactly what the agent wants to run.
  After you approve, the agent goes on by itself. After about 50 seconds without a decision, the agent is told that the call is waiting.

![Approval page: Cursor wants to write a file, with the buttons Approve once and Reject](assets/approval-page.png)

- On the page you can also choose which tools ask, or stop an agent.
- Every call and decision is written to the audit log.

The permission lasts 90 days. After that every tool asks, until you run `protect` again. Also run it again after a server
got new tools (new tools stay hidden until then) or after an OpenStatera update. Your choices are kept.

A server that cannot be protected is left as it was and listed as `NOT PROTECTED`. Typical reasons are a sign-in in the
browser (OAuth), the old SSE transport, or variables that only the AI app can fill in.

`npx openstatera unprotect` puts the original entries back.

## The approval passcode
Without a passcode, OpenStatera only checks which user is signed in to the computer. An agent that can run commands works
as the same user, so it could approve its own request. That is why `protect` always sets a passcode:

- Every approval and every change of permissions or tools needs it.
- Approvals, permissions and the tool list are signed with a key that only the passcode unlocks. Editing the files by hand
  does not count as an approval.
- An approval covers one call with exactly the arguments you saw, once, within 24 hours.

If you set up the hub by hand, run `openstatera-govern passcode`. `openstatera-govern check` warns while no passcode is set.
The older `openstatera-approve` command for proposals to CISO Assistant does not use the passcode.

There is no recovery for a forgotten passcode. The original entries are in `protected.json` in the data folder: copy them
back into your AI app's file, delete the data folder and start again.

## What this does not protect against
**An agent with a shell under your own user account can still go around OpenStatera.** It can start an MCP server itself,
change your AI app's settings or its own files, or read the tokens in the data folder. The passcode stops it from approving
its own requests; it does not lock it in. For real separation:

- run the agent under another user account, in a container or in a virtual machine, and
- keep the data folder and the credentials of the real servers where the agent cannot read them.

Also keep in mind:
- Tools built into an AI app, such as a shell or a file editor, do not pass through OpenStatera. Use the app's own permission settings for them.
- Do not type the passcode into a chat, and only on a page you opened yourself or that opened when a call was waiting.
- While you are signed in to the approval page, an agent that controls your browser could click for you. Sign out, or use another browser.
- Only tools are passed on. Resources and prompts that a server offers are not available while it is protected.

## Where things are
The data folder is `.openstatera` in your home folder. It holds the audit log, permissions, original entries (these may contain
access tokens), backups of the changed files and a copy of the gateway, so protected apps start without the internet.

| Variable | Meaning |
|---|---|
| `OPENSTATERA_DATA_DIR` | Another data folder |
| `OPENSTATERA_APPROVAL_PORT` | Another port for the approval page, read when you run `protect` |
