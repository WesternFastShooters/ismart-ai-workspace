import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ChatPane } from './ChatPane'
import type { PendingApproval, ToolTrace } from '../shared/protocols'

const pendingApproval: PendingApproval = {
  id: 'approval_1',
  conversationId: 'conversation_default',
  actionType: 'createBug',
  summary: '将创建一个高优先级 bug，并指派给张三',
  payload: {
    title: '支付页异常',
    severity: 'high',
    assigneeName: '张三',
  },
}

describe('ChatPane', () => {
  it('renders pending approval actions and invokes callbacks', async () => {
    const user = userEvent.setup()
    const onApprove = vi.fn()
    const onCancelApproval = vi.fn()

    render(
      <ChatPane
        conversationId="conversation_default"
        messages={[]}
        pendingApproval={pendingApproval}
        traces={[]}
        promptItems={['展示 5 月到 6 月的 bug 列表']}
        shellStage="chat_idle"
        onSubmit={vi.fn()}
        onApprove={onApprove}
        onCancelApproval={onCancelApproval}
        onPlayRender={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: '确认执行' }))
    await user.click(screen.getByRole('button', { name: /取\s*消/ }))

    expect(onApprove).toHaveBeenCalledTimes(1)
    expect(onCancelApproval).toHaveBeenCalledTimes(1)
  })

  it('clears sender content after submit completes', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <ChatPane
        conversationId="conversation_default"
        messages={[]}
        pendingApproval={null}
        traces={[]}
        promptItems={[]}
        shellStage="chat_idle"
        onSubmit={onSubmit}
        onApprove={vi.fn()}
        onCancelApproval={vi.fn()}
        onPlayRender={vi.fn()}
      />,
    )

    const input = screen.getByPlaceholderText('例如：展示 5 月到 6 月的 bug 列表')
    await user.type(input, '你好')
    await user.keyboard('{Enter}')

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith('你好'))
    await waitFor(() => expect(input).toHaveValue(''))
  })

  it('renders info traces as completed statuses instead of perpetual loading', () => {
    const traces: ToolTrace[] = [
      {
        id: 'trace_1',
        conversationId: 'conversation_default',
        title: '纯文本回答',
        detail: '当前未触发工作台，已调用 DeepSeek 回复',
        status: 'info',
        createdAt: '2026-05-19T00:00:00.000Z',
      },
    ]

    render(
      <ChatPane
        conversationId="conversation_default"
        messages={[]}
        pendingApproval={null}
        traces={traces}
        promptItems={[]}
        shellStage="chat_idle"
        onSubmit={vi.fn()}
        onApprove={vi.fn()}
        onCancelApproval={vi.fn()}
        onPlayRender={vi.fn()}
      />,
    )

    expect(screen.getByText('纯文本回答')).toBeInTheDocument()
    expect(screen.queryByLabelText('loading')).not.toBeInTheDocument()
  })

  it('supports dismissing the recommendation panel in empty state', async () => {
    const user = userEvent.setup()

    render(
      <ChatPane
        conversationId="conversation_default"
        messages={[]}
        pendingApproval={null}
        traces={[]}
        promptItems={['展示 5 月到 6 月的 bug 列表']}
        shellStage="chat_idle"
        onSubmit={vi.fn()}
        onApprove={vi.fn()}
        onCancelApproval={vi.fn()}
        onPlayRender={vi.fn()}
      />,
    )

    expect(screen.getByTestId('chat-prompt-panel')).toBeInTheDocument()
    await user.click(screen.getByTestId('dismiss-prompt-panel'))
    expect(screen.queryByTestId('chat-prompt-panel')).not.toBeInTheDocument()
    expect(screen.getByTestId('chat-composer-dock')).toBeInTheDocument()
  })
})
