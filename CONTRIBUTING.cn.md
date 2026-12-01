# 参与贡献

[English](CONTRIBUTING.md) | 中文

1. 请阅读 `LICENSING.md`；贡献须签署 CLA（`CLA.md`）。
2. 遵守分隔规则：不包含 L0 代码，`enterprise/` 绝不导入 `community/`。
3. 净室原则：不使用 VerifyWise 的代码、界面、模板或文本；不收录受版权保护的标准原文。
4. 自主可控：不得新增对美国云服务、遥测或自动更新检查的运行时依赖（见 `docs/sovereignty.md`）。新增 npm 依赖须在合并请求中简要说明理由（来源、许可证、网络行为）。
5. 新内容遵循 `docs/content-workflow.md` 和 OSCAL 扩展规则。
6. 每个源文件开头须带有所属层的 SPDX 文件头。
7. `npm test` 必须通过。
8. 文档为中英双语：修改英文 `*.md` 文件时，须同时更新对应的中文译文 `*.cn.md`（简体中文）。以英文版为准。

> 本中文版为翻译，如有歧义以英文版为准。
