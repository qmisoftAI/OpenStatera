<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# 内容流程（新增法域内容包）

[English](content-workflow.md) | 中文

1. 选定官方来源；记录出处（`source-ref`、日期、版本）。
2. 以 OSCAL 目录 YAML 编写控制项，并带上命名空间属性（见 `oscal-profile.md`）；中英双语文本，中文/韩文/越南文的法律措辞须由母语人士审核。
3. 对照映射（欧盟《人工智能法》、ISO 42001 编号、EN 18286）以 OSCAL Mapping 表达。
4. 校验：官方 OSCAL 模式 + `openstatera-convert`（会运行扩展校验器）。
5. 转换：`openstatera-convert pack.oscal.yaml pack.library.yaml <library-id>`。
6. 仅 L2：在私有内容仓库中对内容包目录签名（`signPack`），通过更新订阅发布；客户使用 `openstatera-pack import` 导入。
7. 新的命名空间名称 → `docs/ns/oscal/1.0.md` + `schemas/openstatera-ns-1.0.json` + 校验器。

开放内容位于 `community/packs/`（CC BY-SA 4.0；包括所有亚洲内容包）。付费的欧盟内容绝不进入本仓库。
