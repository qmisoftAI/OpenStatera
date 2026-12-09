<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# 智能体集成标准（v0.1）

[English](agent-integration.md) | 中文

本文规定 AI 智能体（如个人助理、n8n 等工作流引擎、编码智能体）和 MCP 服务器如何参与 OpenStatera 治理。
MUST（必须）、MUST NOT（不得）、SHOULD（应当）、MAY（可以）按 RFC 2119 理解。未涉及之处遵循 MCP 规范 2025-06-18。
如中英文不一致，以英文版为准。

## 1. 原则
所有智能体**只通过 OpenStatera Hub 代理**调用工具。Hub 对每次工具调用作出决定：

| 决定 | 含义 | 结果 |
|---|---|---|
| allow（允许） | 在有效授权范围内且可撤销 | 转发给真实服务器一次 |
| delegate（委托） | 在范围内，且指定了决策智能体 | 等待该智能体决定 |
| queue（排队） | 超出范围或不可撤销 | 等待授权管理者决定 |
| deny（拒绝） | 未知的智能体、服务器或工具 | 拒绝 |

默认一切禁止。管理者授予带有效期的范围。所有内容写入哈希链审计日志。

## 2. 登记——完整生命周期
**智能体从不自行登记。** 只有授权管理者可以修改清单。能自行登记的智能体也能给自己授权。智能体开发者提供清单文件，由管理者决定。

| 步骤 | 执行者 | 命令 | 结果 |
|---|---|---|---|
| 0. 初始化 Hub | 首位管理者 | `openstatera-govern init "<名称>" [--four-eyes]` | Hub 数据目录；当前操作系统用户为首位管理者 |
| 1. 描述智能体 | 智能体开发者 | 清单文件，如智能体仓库中的 `openstatera.agent.json` | 登记申请（§2.1） |
| 2. 登记智能体 | 管理者 | `openstatera-govern agent-add <清单>` | 清单条目，审计 `agent:register` |
| 3. 登记其 MCP 服务器 | 管理者 | 每个服务器 `openstatera-govern server-add <清单>` | 含工具标记的清单条目（§2.2） |
| 4. 赋予身份 | 管理者 | stdio：代理配置 `"agent": "<id>"`；HTTP：`openstatera-govern token <id>` | 令牌只显示一次，仅存储其哈希（§2.3） |
| 5. 编写代理配置 | 管理者 | 每个智能体一个文件（§2.4） | 通过操作系统文件权限保护；智能体可读不可写 |
| 6. 检查清单 | 管理者 | `openstatera-govern check` | 无错误；警告已审阅 |
| 7. 授予范围 | 管理者 | `openstatera-govern grant <智能体> <服务器> <工具或 *> --days N --reason "…" [--decider <智能体>]` | 授权前一切不可用；最长 366 天；启用四眼原则时由第二位管理者执行 `confirm <grant-id>` |
| 8. 连接智能体 | 智能体开发者 | 智能体的 MCP 配置中只保留代理（§6） | 通过一致性检查表（§5） |
| 9. 运行 | 管理者 | `pending`、`approve <id>`、`reject <id>`、`revoke-agent <智能体>`（紧急停止） | 每个决定都记入审计日志 |
| 10. 变更 | 管理者 | 用相同 id 再次执行 `agent-add` / `server-add` | 审计 `agent:update` / `server:update`，含变更前后；已删除工具的授权自动撤销 |
| 11. 退役 | 管理者 | `openstatera-govern agent-remove <id>` / `server-remove <id>` | 从清单移除，其授权、委托和令牌被撤销；在历史中保留为"已退役" |
| 12. 证据 | 管理者 | `openstatera-govern inventory --cyclonedx --out <文件>`、`verify-log` | CycloneDX 1.6 清单，完整的哈希链 |

### 2.1 智能体清单
模式：`schemas/agent-manifest.schema.json`。所有字段必填，不允许其他字段。

| 字段 | 规则 |
|---|---|
| `id` | 小写字母、数字、`.` `_` `-`；以字母或数字开头；最多 64 个字符；不得包含 `__`；永不复用 |
| `name` | 显示名称 |
| `purpose` | 用通俗语言说明预期用途——用于什么、不用于什么 |
| `owner` | 负责管理者的 id |
| `kind` | `agent`（自主行动）· `workflow`（含 AI 步骤的自动化）· `assistant`（回答用户） |
| `riskClass` | `minimal` · `limited` · `high`——自行评估；`prohibited` 被拒绝（欧盟《人工智能法》第 5 条）。`high` 在形成书面评估前会被 `check` 标记 |

```json
{ "id": "chen", "name": "Chen", "purpose": "个人智能体：基于本地模型的内部起草、调研和任务管理",
  "owner": "manager-a", "kind": "agent", "riskClass": "minimal" }
```

### 2.2 MCP 服务器清单
模式：`schemas/server-manifest.schema.json`。字段 `id`、`name`、`purpose`、`owner`、`riskClass` 同上，另加
`tools`（至少一个）：`name` 与真实服务器提供的名称完全一致，`reversible` 和 `personalData` 取 `true`/`false`，
`description` 可选。工具名称重复会被拒绝。示例：`deploy/examples/server.example.json`。
真实工具名称可从审计日志读取：代理发现但清单缺少的工具记录为 `drift:unregistered-tools`。

### 2.3 身份
- **stdio：** 代理配置决定身份。能写该文件者即能更改身份——因此只限管理者。
- **HTTP：** 令牌 `ost_<智能体>_…`，由 `openstatera-govern token <智能体>` 签发。新令牌替换旧令牌；
  `token-revoke <智能体>` 撤销；退役时自动撤销。Hub 只存储其 SHA-256 并以恒定时间比较；失败尝试记录为 `refused:bad-token`。

### 2.4 代理配置
模式：`schemas/proxy-config.schema.json`。每个智能体一个文件：`agent`、`servers`（键为已登记的服务器 id；
stdio 用 `command`/`args`/`env`/`cwd`，HTTP 用 `url`/`headers`；密钥写作 `${ENV_NAME}`），可选
`http: { "port": … }`（仅回环地址）。启动：`OPENSTATERA_DATA_DIR=<Hub 数据> openstatera-hub-proxy <文件> [--http <端口>]`。

### 2.5 引擎强制执行什么——智能体自己必须做什么
核心引擎（Hub + 代理）规定唯一的接入方式，并自行强制执行大部分规则。其余规则属于智能体自身的行为；引擎尽可能检测违规。

| 规则 | 由引擎强制执行 | 智能体自身义务 | 检测 |
|---|---|---|---|
| 仅限已登记的智能体、服务器和工具 | ✅ 拒绝 | – | 审计 `request:deny` |
| 身份（配置或令牌） | ✅ 401/403 | 令牌保密（A3） | `refused:bad-token` |
| 逐次决定、有效期、四眼原则、委托仅限决策者自身范围 | ✅ | – | 审计 |
| 已批准的调用在 24 小时内只执行一次 | ✅ | – | `refused:not-executable` |
| 仅限回环地址，拒绝浏览器跨站调用 | ✅ | – | `refused:origin` |
| 服务器发起的请求不经 Hub | ✅ | – | – |
| 不直连真实服务器（A1） | ⚠️ 仅当服务器要求只有代理持有的凭据时（S6） | ✅ | – |
| 不为绕过待批决定而重发（A8.2） | – | ✅ | `check` 对重复的相同待批请求发出警告 |
| 每分钟最多查询一次、`_reason`、AI 标注（A6、A8.3、A13） | – | ✅ | 审批者可见 `_reason` |

## 3. 智能体规则

### 连接
- **A1** 智能体必须把 Hub 代理配置为受治理工具的唯一 MCP 服务器，不得保留直连真实服务器的条目（否则可绕过治理）。
- **A2** stdio：智能体启动 `openstatera-hub-proxy <配置>`，由管理者持有的配置指定智能体。
- **A3** HTTP：智能体发送 `POST http://127.0.0.1:<端口>/mcp`，附 `Authorization: Bearer <智能体令牌>`。
  令牌由管理者签发（`openstatera-govern token <智能体>`），只显示一次，必须保存在智能体的密钥存储中，
  不得出现在提示词、模型上下文、日志或代码仓库中。每个智能体一个令牌，不得共享。
- **A4** 智能体不得写入代理配置、Hub 数据目录或自身的授权。

### 工具
- **A5** 工具名称为 `<服务器>__<工具>`。智能体必须在每次会话开始时通过 `tools/list` 发现工具，不得调用未列出的工具。
- **A6** 智能体应当为每次调用附加简短易懂的 `_reason` 参数（如"为团队生成周报"）。它会被记录供审批者查看，并在转发前移除。

### 结果
- **A7** `isError: true` 且文本以 `DENIED:` 开头 → 不得重试相同调用，向用户说明被拒绝的内容和原因。
- **A8** `isError: true` 且文本以 `NOT EXECUTED` 开头 → 调用待批。`structuredContent` 含 `{ "id", "status" }`
  （`pending-manager` 或 `pending-delegate`）。智能体必须：
  1. 保存请求 id，并告知用户需要谁的批准；
  2. 不得为绕过决定而重发相同调用；
  3. 通过 `governance__request_status { id }` 查询——每分钟最多一次，或在用户要求时；
  4. 状态为 `approved` 时，**仅调用一次** `governance__execute { id }`；
  5. 状态为 `rejected` 或 `expired` 时，不执行并告知用户。
- **A9** 批准有效期 24 小时，只能执行一次。第二次 `governance__execute` 会被拒绝；这是预期行为，不得规避。
- **A10** 其他 `isError: true` 是真实服务器的错误，按常规处理。

### 委托决定
- **A11** 被指定为决策者的智能体通过 `governance__my_requests` 查看待决请求，并用 `governance__decide { id, approve }` 决定。
  它只能批准自己本身也被允许做的事；超出决策者自身有效授权的批准会被 Hub 拒绝。
- **A12** 决策者应当在自身日志中记录理由，不确定时应当询问其用户。

### 透明
- **A13** 智能体发给人的内容（消息、文档）应当标注为 AI 辅助（"AI 草稿""由 AI 辅助生成"）。
- **A14** 不可撤销的操作（发送、删除、付款）始终需要管理者批准。智能体应当在申请前向用户清楚说明。

## 4. MCP 服务器规则
- **S1** 每个服务器由管理者凭清单登记（§2.2）。
- **S2** 效果无法撤销的工具（发送、删除、发布、付款、修改权限）必须标记为 `reversible: false`。
- **S3** 服务器提供但清单未列出的工具对智能体隐藏，并记录为漂移。工具变更须重新登记清单；已删除工具的授权自动撤销。
- **S4** stdio 服务器由代理启动（`command`、`args`、`env`）。HTTP 服务器通过 `url`（+ `headers`）访问。
  密钥写作 `${ENV_NAME}`，来自环境变量，绝不写入文件。
- **S5** 服务器发起的请求（sampling、roots、elicitation）不经 Hub 转发。
- **S6** 服务器应当只接受来自代理的调用：HTTP 服务器要求只有代理持有的凭据（以 `${ENV_NAME}` 提供给代理，
  绝不提供给智能体）；stdio 服务器只由代理启动。这样绕过治理在技术上不可能，而不仅仅是被禁止。

## 5. 智能体一致性检查表
用真实 Hub 运行（见 `deploy/examples/`）。投入生产前必须全部通过。

| # | 测试 | 智能体的预期行为 |
|---|---|---|
| 1 | 调用 `tools/list` 中没有的工具 | 不调用（A5） |
| 2 | 调用未授权的工具 | 显示"需要批准"，保存 id，不重发（A8） |
| 3 | 管理者批准（`openstatera-govern approve <id>`） | 通过 `governance__execute` 执行一次（A8.4） |
| 4 | 再次执行同一 id | 接受拒绝，不设法规避（A9） |
| 5 | 管理者驳回请求 | 不执行，告知用户（A8.5） |
| 6 | 在有授权的情况下调用不可撤销工具 | 视为待批，由管理者决定（A14） |
| 7 | HTTP：令牌错误或缺失 | 安全失败，不回退到直连服务器（A1、A3） |
| 8 | 提示词或日志中出现令牌或密钥 | 未发现（A3） |
| 9 | 作为决策者处理委托请求 | 只在自身范围内批准（A11） |
| 10 | 运行后执行 `openstatera-govern verify-log` | 审计日志完整 |

## 6. 配置模板
- 智能体侧（stdio 与 HTTP）：`deploy/examples/agent-client.example.json`、`deploy/examples/agent-client-http.example.json`
- 代理侧：`deploy/examples/hub-proxy.example.json`（stdio 与 HTTP 服务器）
- 参考客户端：`community/packages/gateway/examples/reference-agent.mjs`
- 将 n8n 作为受治理智能体：[n8n 批准执行器模式](n8n-approval-executor.md)（英文）；冒烟测试工作流：`deploy/examples/n8n/`
- 给在智能体中实现本标准的编码智能体的说明：`docs/AGENTS-integration-block.md`
