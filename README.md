# ismart AI Workspace Demo

一个面向 PMO / 项目管理场景的 `chat + workspace` GenUI demo。左侧是基于 `@ant-design/x` 的自然语言交互、审批和执行轨迹，右侧是受控模板驱动的业务工作台，支持增量 patch，而不是每轮全量重渲染。

## Demo 能力

- `bug` 流程：查询 bug 列表 -> 提议创建/指派 -> 审批通过后 patch 到当前工作台
- `knowledge` 流程：本地知识检索 + citations，按规则决定 chat-only 还是 `knowledge_brief`
- `revenue` 流程：营收分析 -> 追问“相关项目” -> 在当前营收工作台下方增量追加项目表
- 会话隔离：消息、workspace、anchor、approval、trace、retrieval hit 都按 conversation 作用域存储
- 可选大模型：支持通过 Vite 环境变量切到 DeepSeek `hybrid` 模式，让纯聊天与知识回答走真实模型

## 技术结构

- `src/pages/ai/workspace.tsx`: Umi 路由入口，负责 `/ai/workspace` 与 `/ai/workspace/:conversationId`
- `src/shell`: Umi app shell、providers、三栏布局和会话路由接入
- `src/layout`: 左侧 `global-navigation`
- `src/chat`: Chat UI、推荐问题、审批卡片、执行轨迹
- `src/workspace`: `workspace-canvas`、view mode、schema 渲染和 widget composition
- `src/agent`: orchestrator、tool registry、knowledge retriever
- `src/widgets`: 业务 widget，包括 bug 表、营收趋势、知识摘要、相关项目表
- `src/db`: Dexie/IndexedDB schema、seed 数据、repository
- `src/store`: conversation、workspace、canvas 三类状态
- `openspec/changes/redesign-ismart-umi-canvas-shell`: 当前 Umi shell 重构的 proposal、design、tasks 和 verification spec

## 架构关系

```mermaid
flowchart LR
  User["用户自然语言"] --> Chat["assistant-panel"]
  Chat --> Orchestrator["agent-orchestrator"]
  Orchestrator --> Tools["tool-registry / repositories"]
  Orchestrator --> WorkspaceState["workspace-state"]
  Orchestrator --> ConversationState["conversation-state"]
  WorkspaceState --> Canvas["workspace-canvas"]
  Canvas --> Runtime["canvas-view-runtime"]
  Runtime --> Registry["widget-registry"]
  Registry --> Widgets["业务 widgets"]
  Tools --> IndexedDB["IndexedDB / Dexie"]
  ConversationState --> IndexedDB
  WorkspaceState --> IndexedDB
```

这套 demo 的核心不是 “AI 直接生成 React”，而是：

- `assistant-panel` 负责对话、审批、追问和执行痕迹
- `agent-orchestrator` 把自然语言收束成受控 intent 和 workspace command
- `workspace-canvas` 负责系统拥有的布局、view mode、空态和显示生命周期
- `widget-registry` 只渲染预定义业务组件，不允许模型自由拼 DOM

## 模块边界

- `Umi shell`
  - 负责路由、providers、三栏布局、conversation route scope
- `Conversation state`
  - 负责消息、待审批写操作、trace、当前会话
- `Workspace state`
  - 负责 active workspace、history workspace、patch、canvas 绑定
- `Canvas state`
  - 负责 `open / collapsed / hidden` 和每个 conversation 的 view mode
- `Agent orchestrator`
  - 负责意图判断、审批门控、follow-up anchor、workspace create / patch
- `Repositories`
  - 负责 Dexie/IndexedDB 数据访问，不耦合前端视图

## 实现顺序

如果你要把这个 demo 当成一个从零到一项目来讲，推荐按这个关键路径描述：

1. 先定义 OpenSpec
2. 先做受控 schema runtime，而不是先堆聊天 UI
3. 再做 approval-gated writes，确保写操作不会失控
4. 再做 conversation scope 和 workspace patch
5. 最后迁移到 Umi 三栏 shell，并补齐 E2E

并行实现最合适的部分：

- `widgets` 和 `seed data`
- `repositories` 和 `tool-registry`
- `shell UI` 和 `Playwright skeleton`

最不能乱序的部分：

- `workspace protocol` 要先于 canvas polish
- `approval flow` 要先于真实写操作
- `route scope` 要先于 conversation isolation 测试

## 运行

```bash
npm install
npm run dev
```

默认用 `@umijs/max` 本地开发服务，入口会重定向到 `/ai/workspace`。

如果你在中国网络环境下安装依赖或启动联机模式，先配置代理：

```bash
export https_proxy=http://127.0.0.1:7897
export http_proxy=http://127.0.0.1:7897
export all_proxy=socks5://127.0.0.1:7897
```

打开本地 Umi 地址后，优先演示这几条 prompt：

1. `展示 5 月到 6 月的 bug 列表`
2. `帮我创建一个高优先级 bug 并指派给张三`
3. `我是一个实习生要转为 PMO 我要做什么`
4. `我是钱包科技的经理我想知道钱包科技目前的营收情况`
5. `有没有相关的项目呢`

## DeepSeek 接入

复制 `.env.example` 为 `.env.local`，再填写你自己的 key：

```bash
cp .env.example .env.local
```

可用环境变量：

- `VITE_AGENT_MODE=mock | hybrid | deepseek`
- `VITE_DEEPSEEK_BASE_URL=https://api.deepseek.com`
- `VITE_DEEPSEEK_MODEL=deepseek-v4-flash`
- `VITE_DEEPSEEK_API_KEY=...`

推荐面试演示用 `hybrid`：

- `bug / revenue / approval / workspace patch` 继续走确定性编排
- `pure chat / knowledge answer` 走 DeepSeek 实时生成
- 这样既能证明接了模型，又不容易因为模型波动把关键工作流演坏

推荐本地模式：

- `VITE_AGENT_MODE=mock`
  - 只跑 IndexedDB + 本地 orchestrator，适合前端结构和交互联调
- `VITE_AGENT_MODE=hybrid`
  - 保持业务工作流可控，只让 pure chat 和 knowledge answer 走 DeepSeek
- `VITE_AGENT_MODE=deepseek`
  - 预留给更激进的模型驱动实验，不建议作为面试主演示模式

## 验证

```bash
npm test
npm run build
npm run test:e2e
```

当前验证分三层：

- `logic / unit`
  - `canvasStore`、`viewModes`、`workspaceStore`、`orchestrator`
- `shell / component`
  - `AppShell` 三栏布局、route-scoped conversation、canvas hidden/open 基线
- `browser / e2e`
  - AI 路由打开
  - bug 查询打开 canvas
  - 审批通过后 patch active workspace
  - 折叠 canvas 后继续聊天
  - 折叠 canvas 后 follow-up patch 不强制展开
  - conversation route 隔离

说明：

- 目前最重的是 `src/shell/App.integration.test.tsx` 这组全壳层集成测试，因为 `@ant-design/x` + IndexedDB bootstrap 成本较高，回归时建议优先看 `npm run build` 和 `npm run test:e2e`
- 完整的 Playwright 壳层旅程已经落在 [tests/e2e/ai-workspace.spec.ts](/Users/mingrui/Project/AI%20workspace/tests/e2e/ai-workspace.spec.ts)

当前实现采用稳定的本地 mock orchestration：

- 数据来自 IndexedDB seed
- 意图分类与流程编排默认由规则型 orchestrator 完成
- 所有写操作都必须审批后才会落库

如果启用了 DeepSeek，则当前版本会在不破坏业务闭环的前提下，把纯聊天和知识回答切到真实模型。DeepSeek 官方文档说明其 Chat Completions 兼容 OpenAI 风格接口，默认 `base_url` 为 `https://api.deepseek.com`，当前可用模型包含 `deepseek-v4-flash` 与 `deepseek-v4-pro`。[官方文档](https://api-docs.deepseek.com/)

## 面试怎么讲

你可以把这个 demo 概括成一句话：

`一个面向 PMO 的 AI Native 中台工作区，左边是 agent 对话，右边是受控生成的业务 workspace。`

建议演示顺序：

1. 先开场讲三栏结构
2. 演示 `展示 5 月到 6 月的 bug 列表`
3. 演示 `帮我创建一个高优先级 bug 并指派给张三`
4. 强调“写操作必须审批”
5. 演示 `我是钱包科技的经理我想知道钱包科技目前的营收情况`
6. 再追问 `有没有相关的项目呢`
7. 最后讲 conversation route、canvas collapse、IndexedDB 持久化 和 DeepSeek hybrid mode

最值得强调的设计点：

- 不是让模型直接生成 JSX，而是让模型生成受控业务语义
- Canvas 的布局权在系统，不在模型
- 写操作有审批门控
- follow-up 走 workspace patch，而不是整页重绘
- conversation route 能把 chat 和记忆、workspace 一起隔离
