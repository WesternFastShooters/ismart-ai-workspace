import { create } from 'zustand'
import type {
  ConversationId,
  ShellStage,
  TurnRenderContract,
  WidgetId,
} from '../shared/protocols'

interface ConversationUiState {
  stage: ShellStage
  historyCollapsed: boolean
  stagedRendersByMessageId: Record<string, TurnRenderContract>
  selectedWidgetId?: WidgetId
  configuringWidgetId?: WidgetId
}

interface CanvasState {
  uiByConversation: Record<ConversationId, ConversationUiState>
  ensureConversationUi: (conversationId: ConversationId) => void
  setStage: (conversationId: ConversationId, stage: ShellStage) => void
  toggleHistoryCollapsed: (conversationId: ConversationId) => void
  stageRender: (conversationId: ConversationId, messageId: string, render: TurnRenderContract) => void
  clearStagedRender: (conversationId: ConversationId, messageId: string) => void
  clearAllStagedRenders: (conversationId: ConversationId) => void
  setSelectedWidget: (conversationId: ConversationId, widgetId?: WidgetId) => void
  setConfiguringWidget: (conversationId: ConversationId, widgetId?: WidgetId) => void
  getUi: (conversationId?: ConversationId) => ConversationUiState
}

const makeDefaultUi = (): ConversationUiState => ({
  stage: 'chat_idle',
  historyCollapsed: false,
  stagedRendersByMessageId: {},
  selectedWidgetId: undefined,
  configuringWidgetId: undefined,
})

export const useCanvasStore = create<CanvasState>((set, get) => ({
  uiByConversation: {},
  ensureConversationUi: (conversationId) =>
    set((state) => {
      if (state.uiByConversation[conversationId]) {
        return state
      }

      return {
        uiByConversation: {
          ...state.uiByConversation,
          [conversationId]: makeDefaultUi(),
        },
      }
    }),
  setStage: (conversationId, stage) =>
    set((state) => ({
      uiByConversation: {
        ...state.uiByConversation,
        [conversationId]: {
          ...(state.uiByConversation[conversationId] ?? makeDefaultUi()),
          stage,
        },
      },
    })),
  toggleHistoryCollapsed: (conversationId) =>
    set((state) => {
      const current = state.uiByConversation[conversationId] ?? makeDefaultUi()
      return {
        uiByConversation: {
          ...state.uiByConversation,
          [conversationId]: {
            ...current,
            historyCollapsed: !current.historyCollapsed,
          },
        },
      }
    }),
  stageRender: (conversationId, messageId, render) =>
    set((state) => {
      const current = state.uiByConversation[conversationId] ?? makeDefaultUi()
      return {
        uiByConversation: {
          ...state.uiByConversation,
          [conversationId]: {
            ...current,
            stage: current.stage === 'workbench_open' ? 'workbench_open' : 'chat_staged',
            stagedRendersByMessageId: {
              ...current.stagedRendersByMessageId,
              [messageId]: render,
            },
          },
        },
      }
    }),
  clearStagedRender: (conversationId, messageId) =>
    set((state) => {
      const current = state.uiByConversation[conversationId] ?? makeDefaultUi()
      const nextStaged = { ...current.stagedRendersByMessageId }
      delete nextStaged[messageId]
      return {
        uiByConversation: {
          ...state.uiByConversation,
          [conversationId]: {
            ...current,
            stagedRendersByMessageId: nextStaged,
            stage:
              current.stage === 'workbench_open'
                ? 'workbench_open'
                : Object.keys(nextStaged).length > 0
                  ? 'chat_staged'
                  : 'chat_idle',
          },
        },
      }
    }),
  clearAllStagedRenders: (conversationId) =>
    set((state) => {
      const current = state.uiByConversation[conversationId] ?? makeDefaultUi()
      return {
        uiByConversation: {
          ...state.uiByConversation,
          [conversationId]: {
            ...current,
            stagedRendersByMessageId: {},
            stage: current.stage === 'workbench_open' ? 'workbench_open' : 'chat_idle',
          },
        },
      }
    }),
  setSelectedWidget: (conversationId, widgetId) =>
    set((state) => ({
      uiByConversation: {
        ...state.uiByConversation,
        [conversationId]: {
          ...(state.uiByConversation[conversationId] ?? makeDefaultUi()),
          selectedWidgetId: widgetId,
        },
      },
    })),
  setConfiguringWidget: (conversationId, widgetId) =>
    set((state) => ({
      uiByConversation: {
        ...state.uiByConversation,
        [conversationId]: {
          ...(state.uiByConversation[conversationId] ?? makeDefaultUi()),
          configuringWidgetId: widgetId,
        },
      },
    })),
  getUi: (conversationId) => {
    if (!conversationId) {
      return makeDefaultUi()
    }

    return get().uiByConversation[conversationId] ?? makeDefaultUi()
  },
}))
