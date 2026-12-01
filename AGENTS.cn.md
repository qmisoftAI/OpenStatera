# AGENTS.md —— 给编程智能体的说明

[English](AGENTS.md) | 中文

项目：OpenStatera —— 面向AI治理的开放架构（欧盟《人工智能法》+ 亚洲相关要求）。
修改代码前请阅读 `LICENSING.md`、`docs/architecture.md` 和 `docs/sovereignty.md`。

## 硬性规则
1. **分层**：`community/` = L1（AGPL-3.0-only 或商业许可）。`enterprise/` = L2（FCL-1.0-ALv2）。`enterprise/` 绝不能从 `community/` 或 `@openstatera/*` 导入。运行 `npm run check:boundaries`。
2. **CISO Assistant（L0）** 是独立程序：只通过 REST API 或 MCP 与之通信。绝不复制、导入或修改其代码；绝不使用其 `enterprise/` 目录。
3. **净室原则**：绝不使用 VerifyWise 的代码、界面、模板或文本。不要读取同级文件夹 `../VerifyWise` 或 `../VerifyWise.7z`。
4. **自主可控**：运行时不使用美国云服务、模型 API、遥测、自动更新检查或 CDN。新增 npm 依赖须说明理由（来源、许可证、网络行为）。
5. **文件头**：每个源文件开头须带所属层的 SPDX 文件头（`npm run check:headers`）。
6. **内容**：使用带有我们命名空间 `https://openstatera.org/ns/oscal/1.0` 的 OSCAL 目录；只通过 props/parts/links 扩展；新名称须先写入 `docs/ns/oscal/1.0.md`。依据官方来源自行撰写措辞；绝不复制受许可保护的标准原文（ISO、EN、GB/T）。
7. 智能体提议，人工批准：任何功能都不得让智能体绕过审批队列修改治理数据。

## 命令
- `npm install`（从自建镜像）· `npm test` · `npm run check:headers` · `npm run check:boundaries`

## 风格
TypeScript（ESM，Node ≥ 22，strict）。小而无依赖的模块。使用 `node:test` 测试。
