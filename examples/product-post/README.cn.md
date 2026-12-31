# 示例：面向欧盟和中国的产品文案

[English](README.md) | 中文

一个小型 AI 智能体为两个市场撰写产品文案、添加 AI 标识，并且必须先征得您的同意才能发布。
一切都在您的计算机上运行，"发布"只是把文件写入 `published/`。

## 试一试
需要 Node.js 22 或更高版本。

```bash
git clone https://github.com/qmisoftAI/OpenStatera.git
cd OpenStatera/examples/product-post
npx openstatera protect      # 选择以 product-post/.mcp.json 结尾的条目
node agent.mjs --sample      # 使用现成文本，无需 AI 模型
```

`protect` 会要求您设置新的审批口令。智能体想要发布时，审批页面会自动打开：批准一篇、拒绝另一篇，看看会发生什么。

如果想让真正的本地模型撰写文案，请启动 [Ollama](https://ollama.com)，下载一个模型并运行 `node agent.mjs`。
它会使用第一个已安装的模型，或 `OLLAMA_MODEL` 指定的模型。

您也可以在 Claude Code 中打开此文件夹并输入：*"写一篇面向中国的产品文案并发布。"* Claude 的模型不在本地运行，其内置工具也不经过 OpenStatera。

结束后运行 `npx openstatera unprotect`。它会恢复您保护过的**所有** AI 应用，而不仅是本示例。

## 会发生什么
| 步骤 | 欧盟 | 中国 |
|---|---|---|
| 智能体查询规则 | `eu-aia-art50-2`、`eu-aia-art50-4` | `cn-lbl-explicit-text`、`cn-lbl-user-declare` |
| 由代码添加的可见提示 | "This text was written with AI." | 本文由人工智能生成。 |
| 发布前检查，不使用 AI | 是 | 是 |
| 由您决定 | 在审批页面上 | 在审批页面上 |

## 规则的要求
- **中国：** 在标识规定适用的情形下，AI 生成的文本需要带有可见提示，其中包含人工智能要素和生成要素。在网络上发布者还应向平台主动声明。
- **欧盟：** 普通产品文案通常不需要提示。第 50 条第 4 款针对深度伪造以及就公共利益事项向公众提供信息的文本，并对经过人工审查且有人承担编辑责任的情形设有例外。
  第 50 条第 2 款适用于 AI 系统的提供者。本示例对欧盟文案添加提示，是自行采用的更严格的内部规则。

文件还带有 `AIGC` 标识，包含 `cn-lbl-implicit-metadata` 所列的五个要素。标识应放在何处取决于文件格式；此 HTML 文件中的位置仅作示意。

规则包为草案，法律审查尚未完成，本示例不构成法律意见。

## 用于您自己的工作
- `product.json`：您的产品信息。
- `publisher.mjs`：把 `publish()` 替换为对您的商店或社交媒体账号的调用。每次发布仍会等待您的决定。
- `agent.mjs`：步骤、语言和提示。
- `.mcp.json`：智能体可以看到的工具。添加后请再次运行 `npx openstatera protect`。

保护的局限见 [docs/protect.cn.md](../../docs/protect.cn.md#无法防范的情况)。

> 本中文版为翻译，如有歧义以英文版为准。
