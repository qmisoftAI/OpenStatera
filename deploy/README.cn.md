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

## 隔离的本地原型
在工作站上做首次测试时，将 `compose.prototype.yml` 作为第三个文件叠加：独立的 compose 项目
`openstatera-proto`、独立的容器名称（`osp-…`）、独立的数据目录，以及仅绑定到 127.0.0.1 的非标准端口
（界面 18443，镜像仓库 15000）。配置位于 `prototype.env`；步骤见 `boarding/06_local_prototype.md`，
辅助脚本为 `boarding/scripts/prototype.ps1`。
