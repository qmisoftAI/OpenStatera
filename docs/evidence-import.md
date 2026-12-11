# Evidence import

English | [中文](evidence-import.cn.md)

`openstatera-evidence` imports the results of any testing tool as **OSCAL Assessment Results** for a
system in the AI inventory. OpenStatera does not test models itself; it brings the results of testing
tools into governance decisions (decision D-10.26).

## Principles
- **Open to every tool.** One small adapter per tool, each in its own file. Tools without an adapter
  export the neutral format `openstatera-evidence/v1` directly. No tool is privileged.
- **Files only.** Adapters read exported result files. No tool code is used or shipped, and there is no
  runtime dependency on any tool.
- **Measured, not judged.** Imported results are evidence. Whether a result satisfies a control is set
  only by a human-maintained control map, and every finding says it needs human confirmation.
- **Reproducible.** IDs are deterministic (UUID v5): importing the same run again gives the same document.
- **Validated.** The output follows the official OSCAL 1.1.2 Assessment Results schema; each document
  carries the `evidence-source` property of our namespace.

## Adapters
| Adapter | Tool | Input |
|---|---|---|
| `generic` | any tool | `openstatera-evidence/v1` JSON |
| `moonshot` | Project Moonshot (AI Verify Foundation, Apache-2.0) | benchmark result JSON (`metadata` + `results.cookbooks` or `results.recipes`) |

New adapters are welcome: one file in `community/packages/evidence-import/src/adapters/`, registered in
`ADAPTERS`, with a test fixture.

## Neutral format `openstatera-evidence/v1`
```json
{
  "format": "openstatera-evidence/v1",
  "tool": { "name": "label-check", "version": "0.3.0" },
  "run": { "id": "lc-2026-12-10", "start": "2026-12-10T10:00:00Z", "end": "2026-12-10T10:05:00Z" },
  "tests": [
    { "id": "image-explicit-label", "title": "Explicit label visible", "target": "image-service", "outcome": "pass" }
  ]
}
```
`outcome` is `pass`, `fail`, `error` or `info`. Optional per test: `value`, `grade`, `details`.

## Control map
```yaml
rules:
  - test: "my-safety-cookbook/my-toxicity-recipe"   # exact id, or prefix ending in *
    controls: [eu-aia-art15-robustness]
    pass-grades: [A, B]                              # optional; otherwise the tool's pass/fail is used
```
Example: `deploy/examples/evidence/control-map.example.yaml`. Without a matching rule a result stays an
observation for human review.

## Use
```
openstatera-evidence adapters
openstatera-evidence import results.json --system chen --map control-map.yaml --out evidence/chen-run1.json
openstatera-govern evidence chen evidence/chen-run1.json
```
The last command records the import in the hub's audit log: system, file, SHA-256 and counts. Only
managers can record evidence, and only for systems that are registered in the inventory.
