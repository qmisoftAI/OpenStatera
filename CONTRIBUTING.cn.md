# 参与贡献

[English](CONTRIBUTING.md) | 中文

1. 请阅读 `LICENSING.md`。贡献按 **Developer Certificate of Origin**（DCO）接受：每次提交都须签署（`git commit -s` 会加入 `Signed-off-by: 姓名 <邮箱>`）。代码按 Apache-2.0 贡献，内容包按 CC BY-SA 4.0 贡献。无需 CLA。
2. 遵守边界：不包含 CISO Assistant 的代码；只通过 REST API 或 MCP 与其通信（`npm run check:boundaries`）。
3. 净室原则：不使用其他治理产品的代码、界面、模板或文本；不收录受版权保护的标准原文。
4. 自主可控：不得新增对美国云服务、遥测或自动更新检查的运行时依赖（见 `docs/sovereignty.md`）。新增 npm 依赖须在合并请求中简要说明理由（来源、许可证、网络行为）。
5. 新内容遵循 `docs/content-workflow.md` 和 OSCAL 扩展规则。
6. 每个源文件开头须带有 SPDX 文件头（`npm run check:headers`）。
7. `npm test` 必须通过。
8. 文档为中英双语：修改英文 `*.md` 文件时，须同时更新对应的中文译文 `*.cn.md`（简体中文）。以英文版为准。例外：`concepts/` 和 `boarding/` 中的工作笔记仅有英文版。
9. 对智能体集成标准（`docs/agent-integration.md`）的修改，须先以公开 issue 的形式提出和讨论。

> 本中文版为翻译，如有歧义以英文版为准。
