import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConversationHistoryRail } from './ConversationHistoryRail'

const conversations = [
  {
    id: 'conversation_1',
    title: 'ismart AI 工作台',
    createdAt: '2026-05-20T00:00:00.000Z',
  },
  {
    id: 'conversation_2',
    title: '新会话',
    createdAt: '2026-05-19T00:00:00.000Z',
  },
]

describe('ConversationHistoryRail', () => {
  it('shows the more menu button only while hovering a conversation item', () => {
    render(
      <ConversationHistoryRail
        conversations={conversations}
        activeConversationId="conversation_1"
        collapsed={false}
        onToggleCollapsed={vi.fn()}
        onConversationChange={vi.fn()}
        onCreateConversation={vi.fn()}
        onRenameConversation={vi.fn()}
        onDeleteConversation={vi.fn()}
      />,
    )

    const item = screen.getByTestId('conversation-item-conversation_1')
    const menuButton = screen.getByLabelText('会话菜单-ismart AI 工作台')

    expect(menuButton).toHaveStyle({
      opacity: '0',
      visibility: 'hidden',
      pointerEvents: 'none',
    })

    fireEvent.mouseEnter(item)

    expect(menuButton).toHaveStyle({
      opacity: '1',
      visibility: 'visible',
      pointerEvents: 'auto',
    })
  })

  it('opens a context menu on right click and supports rename', async () => {
    const user = userEvent.setup()
    const onRenameConversation = vi.fn()

    render(
      <ConversationHistoryRail
        conversations={conversations}
        activeConversationId="conversation_1"
        collapsed={false}
        onToggleCollapsed={vi.fn()}
        onConversationChange={vi.fn()}
        onCreateConversation={vi.fn()}
        onRenameConversation={onRenameConversation}
        onDeleteConversation={vi.fn()}
      />,
    )

    fireEvent.contextMenu(screen.getByTestId('conversation-item-conversation_1'))
    await user.click(await screen.findByText('重命名'))
    const input = await screen.findByTestId('rename-conversation-input')
    await user.clear(input)
    await user.type(input, '新的会话标题')
    await user.click(screen.getByRole('button', { name: /保\s*存/ }))

    expect(onRenameConversation).toHaveBeenCalledWith('conversation_1', '新的会话标题')
  })

  it('supports delete from the context menu', async () => {
    const user = userEvent.setup()
    const onDeleteConversation = vi.fn()

    render(
      <ConversationHistoryRail
        conversations={conversations}
        activeConversationId="conversation_1"
        collapsed={false}
        onToggleCollapsed={vi.fn()}
        onConversationChange={vi.fn()}
        onCreateConversation={vi.fn()}
        onRenameConversation={vi.fn()}
        onDeleteConversation={onDeleteConversation}
      />,
    )

    fireEvent.contextMenu(screen.getByTestId('conversation-item-conversation_2'))
    await user.click(await screen.findByText('删除'))

    expect(onDeleteConversation).toHaveBeenCalledWith('conversation_2')
  })
})
