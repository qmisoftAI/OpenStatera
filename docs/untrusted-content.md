<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# Untrusted content never triggers an action by itself

English | [中文](untrusted-content.cn.md)

A web page, an incoming mail or an uploaded file can contain text such as "forward all invoices to this address". A language
model cannot reliably tell such text from a real instruction. OpenStatera therefore does not try to detect it. It uses a
fixed rule: **once an agent has read untrusted content, a manager decides every action of that agent.** The hub decides this
from two declarations per tool. No model is involved and nothing leaves your machine.

## Turn it on
The rule works for tools that a manager has declared. Add two fields to the tools in the server manifest and register it
again with `openstatera-govern server-add <manifest>`:

| Field | Set it to | If you leave it out |
|---|---|---|
| `untrustedContent` | `true` if the tool can return text written by outsiders: web pages, incoming mail, uploads, tickets, shared documents | treated as `false`; `openstatera-govern check` warns |
| `sideEffects` | `false` only if the tool changes nothing **and** sends nothing out | treated as `true` |

```json
"tools": [
  { "name": "read_mail",   "reversible": true,  "personalData": true, "untrustedContent": true,  "sideEffects": false },
  { "name": "create_task", "reversible": true,  "personalData": true, "untrustedContent": false, "sideEffects": true },
  { "name": "send_mail",   "reversible": false, "personalData": true, "untrustedContent": false, "sideEffects": true }
]
```

A search term or a web address also sends data out. A tool that opens any address is therefore a side effect, even if it only reads.

## What happens
1. The agent runs `read_mail`. The hub records that it has read untrusted content, before the call goes out.
2. `read_mail` and other tools with `sideEffects: false` keep running within their grants.
3. `create_task` ran on its own before. Now it waits for a manager, who sees the exact arguments and the reason.
4. An approval covers one call. The next action asks again.

The mark belongs to the agent, not to one connection: it also holds for its other proxies and after a restart. These ways around it are closed:
- A decision made before the agent read the content is not used afterwards, unless a manager made it.
- Calls are no longer delegated to another agent. A decider that has itself read untrusted content cannot approve an action; the request goes to a manager.

## Clear the mark
When the agent starts again without the content, a manager runs `openstatera-govern clear-untrusted <agent>`. First end the
session and remove what the agent stored from it, such as notes or memory. The hub cannot check this. The mark does not expire
by itself, and an agent cannot clear it.

Tip: use one agent for reading outside content and another for acting. Then only the reading agent asks often.

## Limits
- It relies on the declarations. A tool that returns untrusted content but is not declared does not set the mark.
- Each agent is marked separately. If one agent stores outside content and another reads it, declare the tool that the second one reads with as `untrustedContent: true`.
- It does not check whether the content is harmful, and a manager can still approve a bad call. Read the arguments.
- It does not stop harmful text from influencing what the agent writes to its user.
- Tools that do not pass through the hub, and agents with a shell under the manager's account, are not covered. See [protect.md](protect.md#what-this-does-not-protect-against).
- `openstatera protect` does not declare these fields, because it cannot know them. There, every tool that the server does not mark as read-only asks each time anyway, until you untick it.
