# Changelog

All notable changes to OpenStatera are recorded here.
Versions follow [Semantic Versioning](https://semver.org/); `0.x` releases are previews.

## [Unreleased]

### Added
- Untrusted content never triggers an action by itself: after an agent has run a tool declared with `untrustedContent`, a manager decides every call with side effects. New optional tool fields `untrustedContent` and `sideEffects`, and `openstatera-govern clear-untrusted`. Existing hubs behave as before until a manager declares the tools. See `docs/untrusted-content.md`.
- The approval page shows why a call is waiting.

### Changed
- `openstatera-govern check` warns about tools without an `untrustedContent` declaration.

## [0.5.0] – 2026-12-31

### Added
- `openstatera protect` puts the MCP servers of Claude Desktop, Claude Code, Cursor, VS Code and Windsurf behind approvals; `unprotect` restores them. See `docs/protect.md`.
- Approval page on `127.0.0.1` to approve or reject calls, choose which tools ask and stop an agent. Also with `openstatera approvals`.
- Example `examples/product-post`: an agent writes a product post for the EU and China, labels it and asks before publishing.
- A waiting call goes on by itself after approval (`waitSeconds` in the proxy configuration).
- Ready-made libraries for CISO Assistant in `community/ciso-assistant/`.

### Security
- Approval passcode. Before, any program of the same OS user, including an agent with a shell, could approve its own requests. With a passcode, approvals, grants and the inventory are signed. `protect` always sets one; **for an existing hub run `openstatera-govern passcode`**. Limits are listed in `docs/protect.md`.

### Changed
- Tool names may contain upper-case letters and `/`, as many MCP servers use them.
- MCP server: all tools and parameters are described for agents, with the allowed values and a read-only marker.
- MCP server: unknown arguments and values return an error that lists the valid ones. Before, they were ignored or returned nothing.

### Fixed
- Several proxies can share one data folder without losing requests or breaking the audit log.
- Windows: servers configured as `npx` start, and arguments with spaces or special characters are passed on unchanged.

## [0.4.0] – 2026-12-30

### Added
- npm package `openstatera` with the rule packs included: `npx openstatera demo`, `rules` and `mcp`. Built with `npm run package`.
- `server.json` for the MCP Registry and a GitHub Actions workflow that runs the tests and checks.

### Changed
- README opening (EN/ZH): what the project does, a demo and one-command setup come first.
- All packages now share the version of the release (0.4.0).

## [0.3.0] – 2026-12-12

### Changed
- China labelling pack v0.3.0: 25 requirements (was 10). The technical requirements of GB 45438-2025 are added as nested controls: explicit labels per content type (text, image, audio, video, virtual scene, interface), the metadata label format with its five elements, optional watermarks, and the platform duty to read and extend the label; the six TC260 practice guides (metadata placement for image, video, audio and text files, label protection, detection framework) as non-binding nested controls. Links now point to the full EU AI Act pack (Art. 50(2), 50(4)). Valid against the NIST OSCAL 1.1.2 catalog schema. Native-speaker legal review still pending.

### Added
- Code of conduct (EN/ZH), issue templates (bug report, pack correction, legal review finding) and a pull request template with DCO checklist.
- Legal review of the EU AI Act pack split into small GitHub issues (label `legal-review`); GitHub Discussions opened.

## [0.2.0] – 2026-12-12

### Changed
- EU AI Act pack v0.2.0: 55 requirements (was 40). New: provider obligations Art. 16, 18–22; importers and distributors Art. 23–24; general-purpose AI models Art. 51–52, 54, 56; testing in real-world conditions Art. 60 (as amended by the Omnibus), new Art. 60a and Art. 61; right to explanation Art. 86. Annex I classification notes the move of the Machinery Regulation to Section B and Art. 2(13). Validated against the NIST OSCAL 1.1.2 catalog schema. Legal review still pending.

## [0.1.0] – 2026-12-11 – first public preview

Open-source AI governance for local AI agents.
Licences: Apache-2.0 (code, schemas), CC BY-SA 4.0 (packs), CC BY 4.0 (docs, spec). Contributions under the DCO.

### Included
- OSCAL AI-governance profile with the OpenStatera namespace (`https://openstatera.org/ns/oscal/1.0`).
- Packs (OSCAL catalogs, valid against the NIST OSCAL 1.1.2 schema):
  - EU AI Act including the Digital Omnibus on AI (Reg. (EU) 2026/1744), 40 controls, with source review (pack v0.1.1).
  - China labelling rules (CAC measures, GB 45438-2025), 10 controls, English and Simplified Chinese.
- Converter to the CISO Assistant library format.
- Read-only MCP server for agents.
- Governance hub: agent registry, grants, approval queue, hash-chained audit log, HTTP proxy with agent tokens.
- Evidence import: neutral `openstatera-evidence/v1` format, adapters for generic JSON and Project Moonshot (AI Verify), output as OSCAL Assessment Results.
- Agent integration standard v0.1.

### Status
- Preview and reference implementation, not intended for commercial production use.
- Packs are not legal advice; legal review (EU pack) and native-speaker review (China pack) are pending.
- Runs fully local (e.g. Ollama); no cloud or telemetry dependencies.

Contact: contact@openstatera.org – security reports: see [SECURITY.md](SECURITY.md).

[Unreleased]: https://github.com/qmisoftAI/OpenStatera/compare/v0.5.0...HEAD
[0.5.0]: https://github.com/qmisoftAI/OpenStatera/releases/tag/v0.5.0
[0.4.0]: https://github.com/qmisoftAI/OpenStatera/releases/tag/v0.4.0
[0.3.0]: https://github.com/qmisoftAI/OpenStatera/releases/tag/v0.3.0
[0.2.0]: https://github.com/qmisoftAI/OpenStatera/releases/tag/v0.2.0
[0.1.0]: https://github.com/qmisoftAI/OpenStatera/releases/tag/v0.1.0
