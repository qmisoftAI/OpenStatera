<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# 自主可控原则 —— 运行时不依赖美国服务

[English](sovereignty.md) | 中文

**A 级 —— 运行时禁止：** 美国云服务/SaaS/模型 API、遥测、自动更新检查、运行时从镜像仓库（Docker Hub、npm、GitHub）拉取、美国 CDN/字体/统计分析，以及可随时更改条款的美国公司所拥有的组件。

**B 级 —— 待定：** 源自美国的开源代码（Node.js、构建时使用的 TypeScript 编译器、Angular、Ollama）。建议：仅在自托管、已镜像、不向原作者发起网络连接、且可替换的前提下允许使用。

**规范不算依赖：** OSCAL（NIST）、MCP 和 A2A（AAIF / Linux基金会）仅作为格式/协议使用。

## 本仓库的做法
- 运行时依赖：Node.js 内置模块和 `yaml`（ISC 许可证，由芬兰开发者维护）。
- MCP 不依赖 SDK 自行实现。除已配置的 L0 主机（白名单）外不发起任何 HTTP 调用。
- `.npmrc` 已预留自建镜像仓库配置；`deploy/` 使用自建容器镜像仓库和无互联网路由的内部 Docker 网络。
- 只使用本地模型（llama.cpp server / LocalAI，通过兼容 OpenAI 接口的本地端点）。
