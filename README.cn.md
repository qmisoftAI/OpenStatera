# OpenStatera

[English](README.md) | 中文

**掌控您的 AI 智能体可以做什么。**

OpenStatera 检查经由其网关发出的每一次 MCP 工具调用，在需要时请人工决定，并记录每一项决定。
它以开放数据的形式包含欧盟《人工智能法》和中国的 AI 生成内容标识规则，并在您自己的环境中运行。

[![test](https://github.com/qmisoftAI/OpenStatera/actions/workflows/test.yml/badge.svg)](https://github.com/qmisoftAI/OpenStatera/actions/workflows/test.yml)
[![OpenStatera MCP server](https://glama.ai/mcp/servers/qmisoftAI/OpenStatera/badges/score.svg)](https://glama.ai/mcp/servers/qmisoftAI/OpenStatera)

![终端演示：智能体的工具调用被转交人工、允许或拒绝，被篡改的日志会被发现](docs/assets/demo.gif)

## 立即试用
需要 Node.js 22 或更高版本。演示使用模拟智能体，任何数据都不会离开您的计算机。

```bash
npx openstatera demo                # 查看调用如何被允许、转交人工或拒绝
npx openstatera rules labelling     # 搜索规则；加上 EU 或 CN 可缩小范围
```

**保护您正在使用的 AI 应用**（Claude Desktop、Claude Code、Cursor、VS Code、Windsurf）：

```bash
npx openstatera protect             # 请您本人在终端中运行，它会要求设置新的审批口令
```

只读工具照常运行，其他操作会等待您在本地审批页面上点击批准。
可用 `npx openstatera unprotect` 撤销。[工作原理及其无法阻止的情况](docs/protect.cn.md)

**在实际任务中查看：** 在[产品文案示例](examples/product-post/README.cn.md)中，智能体为欧盟和中国撰写文案、添加 AI 提示，并且只发布您批准的内容。

让您自己的智能体查询规则（适用于任何 MCP 客户端）：

```json
{ "mcpServers": { "openstatera": { "command": "npx", "args": ["-y", "openstatera", "mcp"] } } }
```

然后可以问它：*“在欧盟和中国，AI 生成的图片分别有哪些标识义务？”*

要手动设置网关或接入您自己的智能体，请参阅[智能体集成标准](docs/agent-integration.cn.md)。

## 主要内容
- **智能体网关**：带有效期的权限、对不可撤销操作的人工审批、紧急停止，以及哈希链审计日志。
- **[防范隐藏指令](docs/untrusted-content.cn.md)**：智能体读取外部网页或邮件后，其操作由人工决定。适用于哪些工具由您声明。
- **[欧盟《人工智能法》规则](docs/pack-eu-ai-act.cn.md)**：55 项要求，附来源，并包含数字综合法案修订后的新日期。
- **[中国标识规则](docs/pack-cn-labelling.cn.md)**：25 项要求（GB 45438-2025），中英双语，并与欧盟规则相互关联。
- **[测试证据](docs/evidence-import.cn.md)**：导入 AI Verify Moonshot 等测试工具的结果。
- **开放格式**：规则采用 [OSCAL](docs/oscal-profile.cn.md)，可转换为
  [CISO Assistant](https://github.com/intuitem/ciso-assistant-community) 格式；后者始终是独立、未经修改的程序。现成的库文件见 [`community/ciso-assistant`](community/ciso-assistant/README.cn.md)。

全部以 **Apache-2.0** 开源（规则包：CC BY-SA 4.0）——没有企业版，没有收费核心。

状态：**早期预览版**，见[更新日志](CHANGELOG.md)。规则包的法律审查尚未完成。本项目内容不构成法律意见。

## 为什么有这个项目
AI 规则的增加速度已经超过了团队的跟进能力。欧盟《人工智能法》、中国的标识规定、韩国《人工智能基本法》、越南《人工智能法》——每一部都有自己的条文、期限和角色，而同一项义务往往以不同的措辞出现在多个地方。

大多数治理工具把这些知识保存在封闭的格式中、放在云端，并且一次只覆盖一个地区。需要同时在欧洲和亚洲开展业务的组织——或者不能把数据发送到云服务的组织——只能依靠电子表格。

OpenStatera 就是为改变这一点而存在：
- **一种开放格式**描述 AI 治理要求（基于 OSCAL），让不同法域的规则可以相互比较和关联，
- **开放、由社区审校的内容**，尤其是亚洲法规——这方面可靠的英文资料很少，
- **在数据所在之处运行的治理**——部署在您自己的环境中，使用本地 AI，
- **为 AI 智能体清楚回答"我可以这样做吗？"**，并记录每一项决定。

## 您可以如何参与
- **审校法律措辞**（中文、韩文或越南文）——每个内容包都会署名审校者。
- **新增或完善内容包**，覆盖您熟悉的法规——哪怕一次只贡献一条要求也非常欢迎。
- **接入工具**——例如标识检查工具或 AI 测试工具，其结果可以作为证据。
- **分享您的使用方式**——您的问题和使用场景将决定我们下一步的方向。

对内容包的贡献只需签署（`Signed-off-by:`）；详见 `CONTRIBUTING.md`。

## 参与开发
```bash
npm ci                       # 从自建 npm 镜像安装，见 .npmrc
npm test                     # 构建并运行全部测试
npm run demo                 # 从本地工作副本运行演示
npm run check:headers && npm run check:boundaries
# 将目录转换为 CISO Assistant 库格式
node community/packages/converter/dist/src/cli.js community/packs/eu-ai-act.oscal.yaml eu-ai-act.library.yaml eu-ai-act
```

## 许可证
| 组成部分 | 路径 | 许可证 |
|---|---|---|
| 代码 | `community/packages/`、`tools/` | Apache-2.0 |
| 开放规则包 | `community/packs/`（欧盟基础包、全部亚洲包） | CC BY-SA 4.0 |
| 标准与文档 | `docs/` | CC BY 4.0 |
| 模式文件 | `schemas/` | Apache-2.0 |
| CISO Assistant | 不在本仓库中，独立程序 | AGPL-3.0（intuitem） |

详情见 [LICENSING.cn.md](LICENSING.cn.md) · 贡献须带 DCO 签署（`git commit -s`），见 [CONTRIBUTING.cn.md](CONTRIBUTING.cn.md)。
企业可围绕 OpenStatera 提供服务和独立的商业模块；它们绝不会从项目中拿走任何功能。

## 仓库结构
```
OpenStatera/
├── LICENSE, LICENSING.md, NOTICE, CONTRIBUTING.md, SECURITY.md, AGENTS.md
├── community/                   全部代码（Apache-2.0）和开放内容包（CC BY-SA 4.0）
│   ├── packages/cli             `openstatera` 命令：demo、rules、mcp
│   ├── packages/oscal-profile   命名空间定义 + 校验器
│   ├── packages/converter       OSCAL → CISO Assistant 库 YAML（命令：openstatera-convert）
│   ├── packages/l0-adapter      CISO Assistant 的 REST 客户端（仅 https，主机白名单）
│   ├── packages/mcp-readonly    只读 MCP 服务器（命令：openstatera-mcp）
│   ├── packages/gateway         治理 Hub、MCP 代理、审批、审计日志（命令：openstatera-govern、openstatera-hub-proxy 等）
│   ├── packages/pack-manager    校验已签名内容包并导入（命令：openstatera-pack）
│   ├── packages/evidence-import 任何工具的测试结果 -> OSCAL 评估结果（命令：openstatera-evidence）
│   └── packs/                   开放内容包（OSCAL）：欧盟《人工智能法》（综合法案）、基础包、中国标识包（草案）
├── schemas/                     机器可读的命名空间定义
├── docs/                        架构、OSCAL 扩展、命名空间页面、自主可控、内容流程、MCP 配置
├── deploy/                      自主可控部署的 compose 叠加文件、环境变量与策略示例
├── tools/                       许可证文件头与分层边界检查
├── boarding/                    CISO Assistant 核心的实践测试记录
└── concepts/                    公开的概念说明：法规、主权与亚洲要求、标准化路径
```

## 设计原则
1. **自主可控的运行环境：** 运行时不依赖美国云服务、模型 API、遥测或自动更新检查（见 [docs/sovereignty.cn.md](docs/sovereignty.cn.md)）。
2. **多法域：** 欧盟《人工智能法》及亚洲内容包，以数据形式映射到同一套控制项。
3. **智能体提议，人工批准：** 只用本地AI，合规决定须经人工签核。智能体按照[智能体集成标准](docs/agent-integration.cn.md)通过 Hub 代理连接。
4. **净室原则：** 不使用其他治理产品的代码、模板或文本；不收录受版权保护的标准原文。

## 概念说明
`concepts/` 包含公开的概念说明（法规与认证、主权与亚洲要求、标准化路径）。商业规划不在本仓库中。

## 名称的使用
"Open" 代表开放架构，"Statera" 为拉丁语，意为"天平、平衡"。

欢迎您使用 OpenStatera 这个名称来介绍、撰写和讲授本项目，也欢迎您说明自己的工作是"用于 OpenStatera"或"与 OpenStatera 兼容"。非常欢迎基于本项目开发的内容包和工具。

如果您发布了修改过的代码或内容包，请为其另取一个名称，并说明您做了哪些修改——这样用户始终能分清不同的版本。

> 本中文版为翻译，如有歧义以英文版为准。
