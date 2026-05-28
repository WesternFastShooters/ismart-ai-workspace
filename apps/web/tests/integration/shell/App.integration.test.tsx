import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

const openWorkspaceIfStaged = async (user: ReturnType<typeof userEvent.setup>) => {
  await waitFor(() => {
    expect(
      screen.queryByRole('button', { name: /播放到工作台/ }) ?? screen.queryByTestId('workspace-canvas'),
    ).toBeTruthy()
  }, { timeout: 5000 })
  const playButton = screen.queryByRole('button', { name: /播放到工作台/ })
  if (playButton) {
    await user.click(playButton)
  }
  return await screen.findByTestId('workspace-canvas')
}

const expectVisibleValueByLabel = async (label: string, value: string) => {
  await waitFor(() => {
    const input = screen.getByLabelText(label) as HTMLInputElement
    expect(input.value).toBe(value)
  })
}

describe('App integration journeys', { timeout: 60000 }, () => {
  beforeEach(async () => {
    vi.stubGlobal('alert', vi.fn())
    await clearDb()
    resetStores()
  })

  it('requires play before the first workspace opens, then applies same-topic updates immediately', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '展示 5 月到 6 月的 bug 列表')
    const playButton = await screen.findByRole('button', { name: /播放到工作台/ })

    expect(screen.queryByTestId('workspace-canvas')).not.toBeInTheDocument()

    await user.click(playButton)
    expect(within(await screen.findByTestId('workspace-canvas')).getByTestId('workspace-grid')).toBeInTheDocument()

    await submitMessage(user, '帮我创建一个高优先级 bug 并指派给张三')
    await screen.findByTestId('pending-approval-card')
    await user.click(screen.getByRole('button', { name: '确认执行' }))

    await screen.findByText(/已创建 bug/)
    const workspaceCanvas = await screen.findByTestId('workspace-canvas')
    expect(
      within(workspaceCanvas).getAllByDisplayValue('一个高优先级 bug').length,
    ).toBeGreaterThan(0)
  })

  it('renders the requirement pool through the local web-to-Go query-resolution path', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '展示需求池')
    const workspaceCanvas = await openWorkspaceIfStaged(user)
    expect(within(workspaceCanvas).getByTestId('workspace-grid')).toBeInTheDocument()
    expect(within(workspaceCanvas).getAllByDisplayValue('统一需求池入口').length).toBeGreaterThan(0)
  })

  it('persists requirement table edits through the local web-to-Go delta and requery path', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '展示需求池')
    const workspaceCanvas = await openWorkspaceIfStaged(user)
    expect(within(workspaceCanvas).getByTestId('workspace-grid')).toBeInTheDocument()

    const titleInput = await screen.findByLabelText('requirement.title-req_1')
    fireEvent.change(titleInput, { target: { value: '统一需求池入口-已联调' } })

    await expectVisibleValueByLabel('requirement.title-req_1', '统一需求池入口-已联调')
  })

  it('renders task, milestone, risk, and issue protocol widgets through the local web-to-Go path', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')

    await submitMessage(user, '展示任务列表')
    let workspaceCanvas = await openWorkspaceIfStaged(user)
    expect(within(workspaceCanvas).getByText('梳理需求池字段与权限边界')).toBeInTheDocument()

    await submitMessage(user, '展示里程碑列表')
    workspaceCanvas = await screen.findByTestId('workspace-canvas')
    await waitFor(() => {
      expect(within(workspaceCanvas).getByText('需求池 v1 上线')).toBeInTheDocument()
    })

    await submitMessage(user, '展示风险列表')
    workspaceCanvas = await screen.findByTestId('workspace-canvas')
    await waitFor(() => {
      expect(within(workspaceCanvas).getByText('埋点 SDK 发布时间不稳定')).toBeInTheDocument()
    })

    await submitMessage(user, '展示问题列表')
    workspaceCanvas = await screen.findByTestId('workspace-canvas')
    await waitFor(() => {
      expect(within(workspaceCanvas).getByText('漏斗报表口径不一致')).toBeInTheDocument()
    })
  })

})
