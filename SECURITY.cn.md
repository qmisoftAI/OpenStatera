# 安全策略

[English](SECURITY.md) | 中文

## 报告漏洞
请通过非公开方式将漏洞报告至 **contact@openstatera.org**（主题："Security"），或使用本仓库的 GitHub 私密漏洞报告功能。
请注明受影响的版本、问题描述和复现步骤。
我们将在 5 个工作日内确认收到，并力争在 90 天内提供修复或缓解措施。我们倾向于协调披露。

## 已知限制
在管理者自己的用户账户下拥有 shell 的智能体可以绕过网关。请设置审批口令并分开使用账户，见
[docs/protect.cn.md](docs/protect.cn.md#无法防范的情况)。

## 支持的版本
最新的次要版本会获得安全修复。<!-- TODO: 规定支持期限（CRA） -->

## 《网络弹性法案》（CRA）
被积极利用的漏洞和严重事件将按照欧盟《网络弹性法案》的要求进行报告。每次发布都会附带软件物料清单（SBOM，CycloneDX 格式）。

`/.well-known/security.txt` 模板见 `docs/security.txt.example`。

> 本中文版为翻译，如有歧义以英文版为准。
