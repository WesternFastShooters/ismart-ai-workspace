import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { db } from '../db/appDb'
import { useCanvasStore } from '../store/canvasStore'
import { useConversationStore } from '../store/conversationStore'
import { usePersonalWorkbenchStore } from '../store/personalWorkbenchStore'
import { useWorkspaceStore } from '../store/workspaceStore'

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

})
