# 部署（自主可控、离线）

[English](README.md) | 中文

1. 将镜像同步到自建镜像仓库：`boarding/scripts/mirror-images.sh <仓库地址> <版本>`
   （CISO Assistant 的 backend、frontend、mcp；Qdrant；Caddy——仅限社区版镜像）。
2. 将 `.env.example` 复制为 `.env`，设置 `REGISTRY` 和固定的 `L0_VERSION`。
3. 使用上游 compose 文件加上 `compose.sovereign.yml` 启动 L0。
4. 运行 `boarding/scripts/offline-check.sh` —— 任何容器都不得访问互联网。
5. 从自建 npm 镜像构建 OpenStatera（`npm ci && npm run build`）。
6. 智能体通过 MCP 接入（`docs/chen-mcp.md`）；使用 `openstatera-approve` 进行审批。

`policy.example.json` 及各适配器中的 API 路径参照 CISO Assistant REST API，须根据您安装的版本进行核实。
