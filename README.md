# ismart AI Workspace Demo

一个面向 PMO / 项目管理场景的 `chat + workspace` GenUI demo。

- `apps/web`
  - UmiJS 前端
  - 左侧对话与会话历史，右侧临时 AI 工作台，外加持久化的 `我的工作台`
- `apps/api`
  - Go + chi + SQLite API
  - OpenAPI 合同、sqlc 查询、迁移、seed、DeepSeek 代理
- `packages/shared`
  - 前端运行时协议
  - 由后端 OpenAPI 生成的 TypeScript 合同

## 当前能力

- `bug`：查询列表，发起创建，审批后回写当前工作台
- `requirement`：需求池表格、甘特图、树形列表、图表、看板切片
- `revenue`：营收摘要后追问相关项目，并在同 topic 下增量追加
- `knowledge`：知识检索、引用、`knowledge_brief`
- `conversation`：消息、审批、trace、anchor、workspace 均按会话隔离
- `my workbench`：把临时 AI 工作台保存成个人持久工作台

## 仓库结构

```txt
apps/
  web/
  api/
packages/
  shared/
scripts/
  corpus/
openspec/
```

## 架构

```mermaid
flowchart LR
  User["用户输入"] --> Web["apps/web Umi shell"]
  Web --> Orch["browser orchestrator"]
  Orch --> Api["apps/api Go API"]
  Api --> DB["SQLite demo DB"]
  Api --> LLM["DeepSeek-compatible facade"]
  Orch --> Local["IndexedDB local UI state"]
  Local --> Web
```

关键边界：

- 业务真相来自 Go API 和 SQLite
- 浏览器本地只存 UI 本地态：
  - 会话
  - 消息
  - workspace event
  - anchor
  - retrieval hit
  - trace
  - pending approval
  - `我的工作台`
- 前端不会再把 bug、需求、营收、知识文档这些业务实体存进 IndexedDB

## 本地运行

```bash
npm install
npm run dev
```

`npm run dev` 会同时启动：

- Umi web
- Go API

默认访问：

- [http://127.0.0.1:8000/ai/workspace](http://127.0.0.1:8000/ai/workspace)

如果你在中国网络环境下安装依赖或运行需要联网的命令，可以先配置代理：

```bash
export https_proxy=http://127.0.0.1:7897
export http_proxy=http://127.0.0.1:7897
export all_proxy=socks5://127.0.0.1:7897
```

## 环境变量

后端环境变量参考 [apps/api/.env.example](/Users/mingrui/Project/AI%20workspace/apps/api/.env.example)：

- `API_DB_PATH`
- `AGENT_MODE=mock | hybrid | deepseek`
- `DEEPSEEK_BASE_URL`
- `DEEPSEEK_MODEL`
- `DEEPSEEK_API_KEY`

前端常用变量：

- `UMI_APP_API_BASE_URL`
- `VITE_AGENT_MODE`

推荐面试演示用：

- `AGENT_MODE=hybrid`

这样：

- 工作流仍然是确定性的
- 纯聊天和知识回答可以接真实模型

## 数据与知识语料

- 演示业务数据由 Go seed 写入 `apps/api/data/dev.db`
- 知识大语料由模板化流水线生成，不靠逐篇 LLM 产出

生成和校验 corpus：

```bash
npm run corpus:generate
npm run corpus:verify
```

当前 corpus 流水线会生成 1000+ 份多格式文档，覆盖：

- `md`
- `docx`
- `pptx`
- `xlsx`
- `png`
- `pdf`

输出位置：

- `scripts/corpus/output/manifest.json`
- `scripts/corpus/output/summary.json`

## 验证

```bash
npm run test
npm run build
npm run test:e2e
```

当前验证分层：

- Go unit / integration
- OpenAPI / generated contract drift checks
- Web integration tests
- Playwright 全链路测试
- Corpus deterministic verification

重点文件：

- [apps/api/internal/http/router/router_integration_test.go](/Users/mingrui/Project/AI%20workspace/apps/api/internal/http/router/router_integration_test.go)
- [apps/web/src/shell/App.integration.test.tsx](/Users/mingrui/Project/AI%20workspace/apps/web/src/shell/App.integration.test.tsx)
- [apps/web/tests/e2e/ai-workspace.spec.ts](/Users/mingrui/Project/AI%20workspace/apps/web/tests/e2e/ai-workspace.spec.ts)

## OpenSpec

当前后端迁移主变更：

- [openspec/changes/replace-node-backend-with-go-sqlite](/Users/mingrui/Project/AI%20workspace/openspec/changes/replace-node-backend-with-go-sqlite)

面向 agent 的代码导航入口：

- [openspec/README.md](/Users/mingrui/Project/AI%20workspace/openspec/README.md)
- [openspec/wiki/README.md](/Users/mingrui/Project/AI%20workspace/openspec/wiki/README.md)

这个变更定义了：

- Go API 替换 Node/Fastify/Prisma
- OpenAPI 合同归后端所有
- SQLite + sqlc + committed demo DB
- 前端保留现有交互模型
- 浏览器本地状态职责收敛
