# 许可证说明

[English](LICENSING.md) | 中文

OpenStatera 采用分层许可证模式。该模式在**首次公开发布前一次性确定**，对已发布的版本不会追溯更改（见"许可证稳定承诺"）。

| 层 | 路径 | 内容 | 许可证 |
|---|---|---|---|
| L0 | –（不在本仓库中） | intuitem 的 CISO Assistant，未经修改使用 | AGPL-3.0（intuitem）。其 `enterprise/` 目录为商业许可，绝不使用。 |
| L1 | `community/packages/`、`tools/`、根目录工具 | OpenStatera 社区版 | **AGPL-3.0-only**（`LICENSE`）**或** OpenStatera 商业许可证（`licenses/COMMERCIAL.md`） |
| L2 | `enterprise/` | OpenStatera 企业版代码 | **Fair Core License 1.0，ALv2 未来许可证**（`enterprise/LICENSE`）——每个版本在发布两年后转为 Apache-2.0 |
| 开放内容 | `community/packs/` | 开放的法域内容包——**所有亚洲内容包**（CN、HK、KR、VN、JP、SG 等）及其翻译和对照映射 | **CC BY-SA 4.0**（见文件头；欧盟《人工智能法》基础内容包 v0.1 按发布时的许可仍为 AGPL-3.0） |
| L2 内容 | 单独的私有仓库 / 已签名内容包 | 持续维护的欧盟内容（《人工智能法》深度内容包、CRA、EN 18286 / ISO 42001 对照映射）、翻译、法规更新订阅 | **OpenStatera 内容订阅协议**（`licenses/CONTENT-EULA.md`） |
| 规范与文档 | `docs/`、`schemas/` | OSCAL 扩展、命名空间定义、文档、JSON 模式 | **CC BY 4.0**（规范文本）/ Apache-2.0（模式文件）——见文件头 |

文件头中使用的 SPDX 标识：
- L1：`SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial`
- L2：`SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2`
- 规范：`SPDX-License-Identifier: CC-BY-4.0` / `Apache-2.0`
- 开放内容：`SPDX-License-Identifier: CC-BY-SA-4.0`

## 社区版与企业版的界限
**社区版（L1）提供完整功能；企业版（L2）提供应用层与便利性。**
组织治理其 AI 所需的一切均为开源，且可独立运行（命令行、MCP、文件）：OSCAL 配置文件与转换器、CISO Assistant 适配器、只读 MCP 服务器、AI 清单、带有效期的授权、四眼原则、委托、审批、强制执行的 MCP 代理、审计日志以及 CycloneDX 导出。
企业版负责便利与规模化：Web 控制台与审批收件箱、通知、仪表板与文档/报告生成器、多租户、目录/SSO 集成、主权安装程序、带签名包与许可证密钥的包管理器——以及持续维护的内容（L2 内容）。
功能永远不会从社区版移入企业版（参见许可证稳定承诺）。

## 分隔规则（使 L1/L2 不受 L0 的 AGPL 约束，使 L2 不受 L1 的 AGPL 约束）
1. L1 和 L2 作为独立进程/容器运行，只通过 REST API 或 MCP 与 L0 通信。不导入 L0 代码，不在 L0 内安装插件，不修改 L0 文件。
2. **`enterprise/` 绝不导入 `community/` 的代码。** L2 只以独立进程方式（命令行、HTTP、MCP）使用 L1。共用常量单独复制或来自规范。
3. 内容包是数据，由我们依据官方来源编写，单独分发，并通过 L0 API 导入。
4. 受许可保护的标准（ISO、EN、GB/T）：只引用编号和出处，绝不收录原文。

## 贡献
我们只在贡献者许可协议（`CLA.md`）下接受外部贡献。这样版权 100% 归许可方所有——这是 L1 双重许可和 L2 采用 FCL 的前提。

对开放内容（`community/packs/`，CC BY-SA 4.0）的贡献只需 DCO 签署（提交信息中的 `Signed-off-by:` 行），无需再许可权利。

开放内容包在本仓库中发布，可作为库文件导入 CISO Assistant。它们不会提交到其他项目的仓库。

## 许可证稳定承诺
某个版本一经以某一许可证发布，该版本将始终保持该许可证。未来版本只可能改为**更宽松**的条款。

## 免费许可
公共机构、教育机构和非营利组织可申请免费的商业许可和企业版许可——见 `licenses/FREE-LICENCE-POLICY.md`。

本文件仅解释许可模式，不构成法律意见。具有约束力的是上述各许可证文件的英文原文。
