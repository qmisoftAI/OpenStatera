<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# OpenStatera 基于 OSCAL 的AI治理扩展（v0.1，草案）

[English](oscal-profile.md) | 中文

OpenStatera 不定义新格式。它使用 OSCAL，并且只通过官方扩展机制（`prop`、`part`、`link`）以自有命名空间进行扩展：

`https://openstatera.org/ns/oscal/1.0`

| 需求 | OSCAL 模型 |
|---|---|
| 法律、标准、内容包中的要求 | Catalog / Profile |
| 对照映射 | Mapping（关系类型依据 NIST IR 8477） |
| 评估、证据、发现项 | Assessment Plan / Assessment Results / POA&M |
| AI 资产清单 | CycloneDX ML-BOM 或 SPDX 3.0 AI profile |

## 规则
1. 只用 `prop`、`part`、`link` —— 不新增键（文件必须通过官方 OSCAL 模式校验）。
2. 每个 OpenStatera prop 都带有 `ns: https://openstatera.org/ns/oscal/1.0`。
3. 名称和取值定义在 `docs/ns/oscal/1.0.md` 和 `schemas/openstatera-ns-1.0.json` 中；`@openstatera/oscal-profile` 中的校验器强制执行这些定义。
4. 两次校验：官方 OSCAL 模式 + OpenStatera 扩展。
5. 控制项 id：`<法域>-<来源>-<简称>`，全部小写。
6. 依据官方文本自行撰写措辞；受许可保护的标准只引用编号。

## 示例
```yaml
- id: cn-gb45438-explicit-label
  title: Explicit label on AI-generated content
  props:
    - { name: jurisdiction,    ns: https://openstatera.org/ns/oscal/1.0, value: CN }
    - { name: legal-role,      ns: https://openstatera.org/ns/oscal/1.0, value: generation-service-provider }
    - { name: obligation-type, ns: https://openstatera.org/ns/oscal/1.0, value: labelling }
    - { name: in-force-from,   ns: https://openstatera.org/ns/oscal/1.0, value: "2025-09-01" }
    - { name: source-ref,      ns: https://openstatera.org/ns/oscal/1.0, value: "CAC labelling measures; GB 45438-2025" }
  links:
    - { href: "#eu-aia-art50", rel: related }
  parts:
    - name: statement
      prose: "Providers add a visible label to AI-generated text, images, audio, video and virtual scenes."
```
（示例中的 `title` 和 `prose` 可同时提供中英文版本，中文文本用 `translation-of` 标注其原文。）
