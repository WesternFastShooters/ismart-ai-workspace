import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { db } from '../db/appDb'
import { AppShell } from './AppShell'
import { AppProviders } from './AppProviders'
import { useCanvasStore } from '../store/canvasStore'
import { useConversationStore } from '../store/conversationStore'
import { usePersonalWorkbenchStore } from '../store/personalWorkbenchStore'
import { useWorkspaceStore } from '../store/workspaceStore'
import { createRevenueWorkspace } from '../workspace/factories'
import { createBugWorkspace } from '../workspace/factories'

const clearDb = async () => {
  await db.transaction(
    'rw',
    [
      db.users,
      db.projects,
      db.bugs,
      db.requirements,
      db.revenueSnapshots,
      db.knowledgeDocs,
      db.conversations,
      db.messages,
      db.workspaces,
      db.workspaceEvents,
      db.anchors,
      db.retrievalHits,
      db.traces,
      db.approvals,
      db.personalWorkbenches,
    ],
    async () => {
      await db.users.clear()
      await db.projects.clear()
      await db.bugs.clear()
      await db.requirements.clear()
      await db.revenueSnapshots.clear()
      await db.knowledgeDocs.clear()
      await db.conversations.clear()
      await db.messages.clear()
      await db.workspaces.clear()
      await db.workspaceEvents.clear()
      await db.anchors.clear()
      await db.retrievalHits.clear()
      await db.traces.clear()
      await db.approvals.clear()
      await db.personalWorkbenches.clear()
    },
  )
}

const resetStores = () => {
  useConversationStore.setState({
    conversations: [],
    activeConversationId: undefined,
    messagesByConversation: {},
    tracesByConversation: {},
    pendingApprovalByConversation: {},
  })
  useWorkspaceStore.setState({
    workspacesByConversation: {},
  })
  usePersonalWorkbenchStore.setState({
    snapshots: [],
  })
  useCanvasStore.setState({
    uiByConversation: {},
  })
}

const submitMessage = async (user: ReturnType<typeof userEvent.setup>, value: string) => {
  const input = screen.getByPlaceholderText('例如：展示 5 月到 6 月的 bug 列表')
  await user.type(input, `${value}{enter}`)
}

describe('AppShell', { timeout: 60000 }, () => {
  beforeEach(async () => {
    vi.stubGlobal('alert', vi.fn())
    await clearDb()
    resetStores()
  })

  it('loads with history rail and centered chat, without a rendered workspace', async () => {
    render(<App />)

    await screen.findByTestId('assistant-panel')
    expect(screen.getByTestId('global-nav')).toBeInTheDocument()
    expect(screen.getByTestId('global-nav-item-ai')).toBeInTheDocument()
    expect(screen.getByTestId('global-nav-item-my_workbench')).toBeInTheDocument()
    const historyRail = screen.getByTestId('conversation-history-rail')
    expect(historyRail).toBeInTheDocument()
    expect(within(historyRail).getByText('AI助手')).toBeInTheDocument()
    expect(screen.getByTestId('chat-stage')).toHaveAttribute('data-stage', 'chat_idle')
    expect(screen.queryByTestId('workspace-canvas')).not.toBeInTheDocument()
  })

  it('saves the visible AI workbench into 我的工作台 without leaving the AI surface', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '展示 5 月到 6 月的 bug 列表')
    await user.click(await screen.findByRole('button', { name: /播放到工作台/ }))

    const saveButton = await screen.findByTestId('save-to-my-workbench')
    await user.click(saveButton)

    expect(screen.getByTestId('workspace-canvas')).toBeInTheDocument()

    await user.click(screen.getByTestId('global-nav-item-my_workbench'))
    const personalView = await screen.findByTestId('my-workbench-view')
    expect(personalView).toBeInTheDocument()
    expect(screen.getByTestId('my-workbench-tabs')).toBeInTheDocument()
    expect(screen.getByTestId('workbench-block-widget_bug_table')).toBeInTheDocument()
  })

  it('stages a renderable result first and only opens the workspace after play', async () => {
    const user = userEvent.setup()
    const workspace = createBugWorkspace({
      conversationId: 'conversation_bug',
      rangeLabel: '最近两个月',
      metrics: [
        { key: 'total', label: 'Bug 总数', value: '4' },
        { key: 'high', label: '高优先级', value: '2' },
      ],
      rows: [
        {
          id: 'bug_1',
          title: '支付页验证码重复发送',
          severity: 'high',
          assigneeName: '张三',
          createdAt: '2026-05-08',
          status: 'open',
        },
      ],
      activity: [
        {
          id: 'activity_1',
          title: '识别 bug 查询意图',
          description: '准备从本地索引中读取 bug 数据',
          status: 'info',
        },
      ],
    })

    await db.conversations.put({
      id: 'conversation_bug',
      title: 'Bug 会话',
      createdAt: '2026-05-18T00:00:00.000Z',
    })
    await db.messages.put({
      id: 'message_bug_render',
      conversationId: 'conversation_bug',
      role: 'assistant',
      content: '我已经展示最近两个月的 bug 列表，点击播放后会展开右侧工作台。',
      createdAt: '2026-05-18T00:01:00.000Z',
      renderContract: {
        id: 'render_bug',
        conversationId: 'conversation_bug',
        topicKey: workspace.topicKey,
        topicDomain: workspace.domain,
        workspaceOp: 'replace_topic',
        activationMode: 'manual_play',
        workspace,
      },
    })

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_bug" />
      </AppProviders>,
    )

    await screen.findByTestId('assistant-panel')
    const playButton = await screen.findByRole('button', { name: /播放到工作台/ })
    expect(screen.queryByTestId('workspace-canvas')).not.toBeInTheDocument()

    await user.click(playButton)

    const canvas = await screen.findByTestId('workspace-canvas')
    expect(canvas).toBeInTheDocument()
    expect(within(canvas).getByTestId('workspace-grid')).toBeInTheDocument()
  })

  it('resolves route-scoped conversation context during bootstrap without auto-opening the workspace', async () => {
    await db.conversations.put({
      id: 'conversation_revenue',
      title: '钱包营收会话',
      createdAt: '2026-05-18T00:00:00.000Z',
    })
    await db.workspaces.put(
      createRevenueWorkspace({
        conversationId: 'conversation_revenue',
        orgName: '钱包科技',
        points: [{ month: '2026-06', revenue: 1160, target: 1100 }],
        latestRevenue: 1160,
        latestTarget: 1100,
        yoy: 0.15,
        activity: [],
      }),
    )

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_revenue" />
      </AppProviders>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('assistant-panel')).toHaveAttribute(
        'data-conversation-id',
        'conversation_revenue',
      )
    })
    expect(screen.queryByTestId('workspace-canvas')).not.toBeInTheDocument()
    expect(screen.getByTestId('chat-stage')).toHaveAttribute('data-stage', 'chat_idle')
  })
})
