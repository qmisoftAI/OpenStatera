# 证据导入

[English](evidence-import.md) | 中文

`openstatera-evidence` 将任何测试工具的结果，作为 **OSCAL Assessment Results（评估结果）** 导入到 AI 清单中的某个系统。OpenStatera 本身不测试模型，而是把测试工具的结果纳入治理决策（决定 D-10.26）。

## 原则
- **对所有工具开放。** 每个工具一个小型适配器，各自独立成文件。没有适配器的工具可直接导出中立格式 `openstatera-evidence/v1`。不偏向任何工具。
- **只读取文件。** 适配器只读取导出的结果文件。不使用、不分发任何工具的代码，运行时不依赖任何工具。
- **记录测量，不作判断。** 导入的结果是证据。某结果是否满足某控制项，只由人工维护的控制映射决定，每个发现项都注明需经人工确认。
- **可复现。** 标识符是确定性的（UUID v5）：再次导入同一次运行会得到相同的文档。
- **经过校验。** 输出符合官方 OSCAL 1.1.2 评估结果模式；每个文档都带有本命名空间的 `evidence-source` 属性。

## 适配器
| 适配器 | 工具 | 输入 |
|---|---|---|
| `generic` | 任何工具 | `openstatera-evidence/v1` JSON |
| `moonshot` | Project Moonshot（AI Verify Foundation，Apache-2.0） | 基准测试结果 JSON（`metadata` + `results.cookbooks` 或 `results.recipes`） |

欢迎贡献新的适配器：在 `community/packages/evidence-import/src/adapters/` 中新增一个文件，在 `ADAPTERS` 中注册，并附测试样例。

## 中立格式 `openstatera-evidence/v1`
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
`outcome` 取值为 `pass`、`fail`、`error` 或 `info`。每项测试可选：`value`、`grade`、`details`。

## 控制映射
```yaml
rules:
  - test: "my-safety-cookbook/my-toxicity-recipe"   # 精确 id，或以 * 结尾的前缀
    controls: [eu-aia-art15-robustness]
    pass-grades: [A, B]                              # 可选；否则使用工具自身的通过/失败结果
```
示例：`deploy/examples/evidence/control-map.example.yaml`。没有匹配规则时，结果保持为待人工审阅的观察项。

## 使用
```
openstatera-evidence adapters
openstatera-evidence import results.json --system chen --map control-map.yaml --out evidence/chen-run1.json
openstatera-govern evidence chen evidence/chen-run1.json
```
最后一条命令将此次导入记录到 Hub 的审计日志：系统、文件、SHA-256 及统计数。只有管理者可以记录证据，且仅限清单中已登记的系统。

> 本中文版为翻译，如有歧义以英文版为准。
