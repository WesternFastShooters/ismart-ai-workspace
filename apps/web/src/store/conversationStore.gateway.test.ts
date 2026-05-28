import { describe, expect, it } from 'vitest'
import { useConversationStore } from './conversationStore'

describe('conversationStore gateway session mapping', () => {
  it('preserves per-conversation gateway session ids and clears them on delete', () => {
    useConversationStore.setState({
      conversations: [
        { id: 'conversation_1', title: '会话 1', createdAt: '2026-05-28T00:00:00Z' },
        { id: 'conversation_2', title: '会话 2', createdAt: '2026-05-28T00:00:00Z' },
      ],
      activeConversationId: 'conversation_1',
      messagesByConversation: {},
      tracesByConversation: {},
      pendingApprovalByConversation: {},
      gatewaySessionIdByConversation: {},
    })

    useConversationStore.getState().setGatewaySessionId('conversation_1', 'session_1')
    useConversationStore.getState().setGatewaySessionId('conversation_2', 'session_2')

    expect(useConversationStore.getState().gatewaySessionIdByConversation).toEqual({
      conversation_1: 'session_1',
      conversation_2: 'session_2',
    })

    useConversationStore.getState().removeConversation('conversation_1')
    expect(useConversationStore.getState().gatewaySessionIdByConversation).toEqual({
      conversation_2: 'session_2',
    })
  })
})
