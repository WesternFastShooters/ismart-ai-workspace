import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../../src/shell/App'
import { db } from '../../../src/db/appDb'
import { useCanvasStore } from '../../../src/store/canvasStore'
import { useConversationStore } from '../../../src/store/conversationStore'
import { usePersonalWorkbenchStore } from '../../../src/store/personalWorkbenchStore'
import { useWorkspaceStore } from '../../../src/store/workspaceStore'

const clearDb = async () => {
  await db.transaction(
    'rw',
    [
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
    gatewaySessionIdByConversation: {},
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

describe('Agent gateway integration', { timeout: 60000 }, () => {
  beforeEach(async () => {
    vi.stubGlobal('alert', vi.fn())
    await clearDb()
    resetStores()
  })

  afterEach(() => {
    delete process.env.VITE_AGENT_GATEWAY_MODE
    delete process.env.UMI_APP_AGENT_GATEWAY_MODE
  })

  it('streams natural-language gateway output into a staged requirement workspace and renders backend data', async () => {
    process.env.VITE_AGENT_GATEWAY_MODE = 'all'
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '/show-requirements')

    await screen.findByText(/我正在读取需求池并生成工作台/)

    const playButton = await screen.findByRole('button', { name: /播放到工作台/ })
    await user.click(playButton)

    const workspaceCanvas = await screen.findByTestId('workspace-canvas')
    expect(within(workspaceCanvas).getByTestId('workspace-grid')).toBeInTheDocument()
    await waitFor(() => {
      const conversationId = useConversationStore.getState().activeConversationId
      expect(conversationId).toBeTruthy()
      const activeWorkspace = conversationId
        ? useWorkspaceStore.getState().getActiveWorkspace(conversationId)
        : undefined
      const mainWidgets = activeWorkspace?.widgetsByRegion.main ?? []
      const gridWidget = mainWidgets[0]
      const rows =
        gridWidget && 'protocol' in gridWidget
          ? ((gridWidget.protocol?.slicePayload?.data?.rows ?? []) as Array<{ values: Record<string, unknown> }>)
          : []
      expect(rows.length).toBeGreaterThan(0)
      expect(String(rows[0]?.values['requirement.title'] ?? '')).not.toBe('')
    })
  })

  it('executes gateway slash-command approval flow and shows the backend-created bug after confirmation', async () => {
    process.env.VITE_AGENT_GATEWAY_MODE = 'commands'
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '/create-bug 支付链路回归失败')

    await screen.findByText(/等待你确认执行/)
    await screen.findByTestId('pending-approval-card')
    await user.click(screen.getByRole('button', { name: '确认执行' }))

    await screen.findByText(/已创建 bug/)
    const workspaceCanvas = await screen.findByTestId('workspace-canvas')
    await waitFor(() => {
      expect(within(workspaceCanvas).getAllByDisplayValue('支付链路回归失败').length).toBeGreaterThan(0)
    })
  })

  it('requeries backend truth after editing a gateway-rendered requirement workspace cell', async () => {
    process.env.VITE_AGENT_GATEWAY_MODE = 'all'
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '/show-requirements')

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /播放到工作台/ }) ?? screen.queryByTestId('workspace-canvas'),
      ).toBeTruthy()
    })
    const playButton = screen.queryByRole('button', { name: /播放到工作台/ })
    if (playButton) {
      await user.click(playButton)
    }
    await screen.findByTestId('workspace-canvas')

    const conversationId = useConversationStore.getState().activeConversationId
    const activeWorkspace = conversationId
      ? useWorkspaceStore.getState().getActiveWorkspace(conversationId)
      : undefined
    const gridWidget = activeWorkspace?.widgetsByRegion.main[0]
    const firstRow =
      gridWidget && 'protocol' in gridWidget
        ? ((gridWidget.protocol?.slicePayload?.data?.rows ?? []) as Array<{ id: string; values: Record<string, unknown> }>)[0]
        : undefined
    expect(firstRow?.id).toBeTruthy()

    const input = await screen.findByLabelText(`requirement.title-${firstRow?.id}`) as HTMLInputElement
    fireEvent.change(input, { target: { value: '需求标题-网关联调' } })

    await waitFor(() => {
      const nextWorkspace = conversationId
        ? useWorkspaceStore.getState().getActiveWorkspace(conversationId)
        : undefined
      const nextGridWidget = nextWorkspace?.widgetsByRegion.main[0]
      const nextRows =
        nextGridWidget && 'protocol' in nextGridWidget
          ? ((nextGridWidget.protocol?.slicePayload?.data?.rows ?? []) as Array<{ values: Record<string, unknown> }> )
          : []
      expect(nextRows[0]?.values['requirement.title']).toBe('需求标题-网关联调')
    })
  })

  it('executes assign-requirement command through approval and refreshes requirement owner from backend truth', async () => {
    process.env.VITE_AGENT_GATEWAY_MODE = 'commands'
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '/assign-requirement req_1 李四')

    await screen.findByTestId('pending-approval-card')
    await user.click(screen.getByRole('button', { name: '确认执行' }))

    await screen.findByText(/已将需求/)
    const conversationId = useConversationStore.getState().activeConversationId
    await waitFor(() => {
      const activeWorkspace = conversationId
        ? useWorkspaceStore.getState().getActiveWorkspace(conversationId)
        : undefined
      const gridWidget = activeWorkspace?.widgetsByRegion.main[0]
      const rows =
        gridWidget && 'protocol' in gridWidget
          ? ((gridWidget.protocol?.slicePayload?.data?.rows ?? []) as Array<{
              id: string
              values: Record<string, unknown>
            }>)
          : []
      const updatedRow = rows.find((row) => row.id === 'req_1')
      expect(updatedRow?.values['requirement.owner.displayName']).toBe('李四')
    })
  })

  it('shows controlled stream failure and enforces one pending approval at a time', async () => {
    process.env.VITE_AGENT_GATEWAY_MODE = 'commands'
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '/create-bug 第一个待审批 bug')
    await screen.findByTestId('pending-approval-card')
    const conversationId = useConversationStore.getState().activeConversationId
    expect(conversationId).toBeTruthy()
    const pendingApproval = conversationId
      ? useConversationStore.getState().pendingApprovalByConversation[conversationId] ?? null
      : null
    expect(pendingApproval?.sessionId).toBeTruthy()
    expect(pendingApproval?.approvalId).toBeTruthy()

    await submitMessage(user, '/create-bug 第二个待审批 bug')
    await screen.findByText(/当前会话已有待审批写操作/)

    await user.click(screen.getByRole('button', { name: /取\s*消/ }))
    await screen.findByText(/已取消待审批写操作/)
    await waitFor(() => {
      const nextConversationId = useConversationStore.getState().activeConversationId
      const nextPendingApproval = nextConversationId
        ? useConversationStore.getState().pendingApprovalByConversation[nextConversationId] ?? null
        : null
      expect(nextPendingApproval).toBeNull()
    })

    await submitMessage(user, '/unknown-command whatever')
    await screen.findByText(/unsupported command/)
  })
})
