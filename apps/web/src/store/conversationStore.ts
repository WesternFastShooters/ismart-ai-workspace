import { create } from 'zustand'
import type {
  ChatMessage,
  ConversationEntity,
  ConversationId,
  PendingApproval,
  ToolTrace,
} from '../shared/protocols'

interface ConversationState {
  conversations: ConversationEntity[]
  activeConversationId?: ConversationId
  messagesByConversation: Record<ConversationId, ChatMessage[]>
  tracesByConversation: Record<ConversationId, ToolTrace[]>
  pendingApprovalByConversation: Record<ConversationId, PendingApproval | null>
  gatewaySessionIdByConversation: Record<ConversationId, string | undefined>
  setConversations: (items: ConversationEntity[]) => void
  setActiveConversation: (conversationId: ConversationId) => void
  renameConversation: (conversationId: ConversationId, title: string) => void
  removeConversation: (conversationId: ConversationId) => void
  setMessages: (conversationId: ConversationId, items: ChatMessage[]) => void
  pushMessage: (message: ChatMessage) => void
  upsertMessage: (message: ChatMessage) => void
  setPendingApproval: (conversationId: ConversationId, approval: PendingApproval | null) => void
  addTraces: (conversationId: ConversationId, traces: ToolTrace[]) => void
  setGatewaySessionId: (conversationId: ConversationId, sessionId: string) => void
}

export const useConversationStore = create<ConversationState>((set) => ({
  conversations: [],
  activeConversationId: undefined,
  messagesByConversation: {},
  tracesByConversation: {},
  pendingApprovalByConversation: {},
  gatewaySessionIdByConversation: {},
  setConversations: (items) =>
    set(() => ({
      conversations: items,
      activeConversationId: items[0]?.id,
    })),
  setActiveConversation: (conversationId) => set(() => ({ activeConversationId: conversationId })),
  renameConversation: (conversationId, title) =>
    set((state) => ({
      conversations: state.conversations.map((item) =>
        item.id === conversationId ? { ...item, title } : item,
      ),
    })),
  removeConversation: (conversationId) =>
    set((state) => {
      const conversations = state.conversations.filter((item) => item.id !== conversationId)
      const nextMessages = { ...state.messagesByConversation }
      const nextTraces = { ...state.tracesByConversation }
      const nextApprovals = { ...state.pendingApprovalByConversation }
      const nextGatewaySessions = { ...state.gatewaySessionIdByConversation }
      delete nextMessages[conversationId]
      delete nextTraces[conversationId]
      delete nextApprovals[conversationId]
      delete nextGatewaySessions[conversationId]

      return {
        conversations,
        activeConversationId:
          state.activeConversationId === conversationId
            ? conversations[0]?.id
            : state.activeConversationId,
        messagesByConversation: nextMessages,
        tracesByConversation: nextTraces,
        pendingApprovalByConversation: nextApprovals,
        gatewaySessionIdByConversation: nextGatewaySessions,
      }
    }),
  setMessages: (conversationId, items) =>
    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: items,
      },
    })),
  pushMessage: (message) =>
    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [message.conversationId]: [
          ...(state.messagesByConversation[message.conversationId] ?? []),
          message,
        ],
      },
    })),
  upsertMessage: (message) =>
    set((state) => {
      const current = state.messagesByConversation[message.conversationId] ?? []
      const next = current.some((item) => item.id === message.id)
        ? current.map((item) => (item.id === message.id ? message : item))
        : [...current, message]
      return {
        messagesByConversation: {
          ...state.messagesByConversation,
          [message.conversationId]: next,
        },
      }
    }),
  setPendingApproval: (conversationId, approval) =>
    set((state) => ({
      pendingApprovalByConversation: {
        ...state.pendingApprovalByConversation,
        [conversationId]: approval,
      },
    })),
  addTraces: (conversationId, traces) =>
    set((state) => ({
      tracesByConversation: {
        ...state.tracesByConversation,
        [conversationId]: [...(state.tracesByConversation[conversationId] ?? []), ...traces],
      },
    })),
  setGatewaySessionId: (conversationId, sessionId) =>
    set((state) => ({
      gatewaySessionIdByConversation: {
        ...state.gatewaySessionIdByConversation,
        [conversationId]: sessionId,
      },
    })),
}))
