# OpenStatera

[English](README.md) | 中文

**面向AI治理的开放架构 —— 覆盖欧盟与亚洲，本地部署，自主可控的运行环境，只使用本地AI模型。**

MCP（模型上下文协议）和 A2A 定义了AI智能体*如何*通信。OpenStatera 帮助回答它们*是否可以*这样做——依据欧盟《人工智能法》（EU AI Act）以及亚洲相关规定（例如中国关于AI生成合成内容标识的要求 GB 45438-2025）——并为每一项决定保留可审计的记录。

本项目以 [CISO Assistant](https://github.com/intuitem/ciso-assistant-community)（intuitem 开发的开源 GRC 平台，AGPL-3.0）作为**独立、未经修改**的核心，并在其之上增加：

- **基于 OSCAL 的AI治理扩展**（自有命名空间，不另造基础格式），
- **转换器**：OSCAL → CISO Assistant 库格式，
- **只读 MCP 服务器**：智能体可按法域、法律角色和义务类型查询要求，
- 免费的**欧盟《人工智能法》基础包**（OSCAL 格式），
- *（企业版）* 用于已签名法域内容包的**内容包管理器**（离线许可证密钥），以及**智能体网关**：按智能体设定权限、人工审批队列、哈希链审计日志。

状态：**v0.1，早期版本。** 本项目内容不构成法律意见。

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

## 快速开始
```bash
npm ci                       # 从自建 npm 镜像安装，见 .npmrc
npm test                     # 构建并运行全部测试
npm run check:headers && npm run check:boundaries
# 通过 MCP（stdio）查询免费的欧盟《人工智能法》基础包
OPENSTATERA_CATALOG_DIR=community/packs node community/packages/mcp-readonly/dist/src/main.js
# 将目录转换为 CISO Assistant 库格式
node community/packages/converter/dist/src/cli.js community/packs/eu-ai-act-basic.oscal.yaml eu-ai-act-basic.library.yaml eu-ai-act-basic
```

## 分层与许可证
| 层 | 路径 | 许可证 |
|---|---|---|
| L0 CISO Assistant | 不在本仓库中 | AGPL-3.0（intuitem） |
| L1 社区版 | `community/packages/`、`tools/` | AGPL-3.0-only **或** 商业许可证 |
| 开放内容 | `community/packs/`（所有亚洲内容包） | CC BY-SA 4.0 |
| L2 企业版 | `enterprise/` | Fair Core License 1.0（两年后转为 Apache-2.0） |
| L2 内容 | 单独分发的已签名内容包（持续维护的欧盟内容） | 内容订阅 |
| 规范 | `docs/oscal-profile.md`、`docs/ns/`、`schemas/` | CC BY 4.0 / Apache-2.0（模式文件） |

详情见 [LICENSING.cn.md](LICENSING.cn.md) · 贡献须签署 [CLA](CLA.cn.md)。

## 仓库结构
```
OpenStatera/
├── LICENSE, LICENSING.md, NOTICE, CLA.md, CONTRIBUTING.md, SECURITY.md, AGENTS.md
├── community/                   L1 – AGPL-3.0 或商业许可证
│   ├── packages/oscal-profile   命名空间定义 + 校验器
│   ├── packages/converter       OSCAL → CISO Assistant 库 YAML（命令：openstatera-convert）
│   ├── packages/l0-adapter      CISO Assistant 的 REST 客户端（仅 https，主机白名单）
│   ├── packages/mcp-readonly    只读 MCP 服务器（命令：openstatera-mcp）
│   └── packs/                   免费的欧盟《人工智能法》基础包（OSCAL）
├── enterprise/                  L2 – Fair Core License（enterprise/LICENSE）
│   ├── packages/pack-manager    已签名内容包、离线许可证密钥、导入（命令：openstatera-pack）
│   └── packages/gateway         智能体网关、审批队列、审计日志（命令：openstatera-gateway、openstatera-approve）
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
