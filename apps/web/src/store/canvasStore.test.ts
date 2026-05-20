import { beforeEach, describe, expect, it } from 'vitest'
import { useCanvasStore } from './canvasStore'

describe('canvasStore', () => {
  beforeEach(() => {
    useCanvasStore.setState({
      uiByConversation: {},
    })
  })

  it('creates a chat-idle UI state for a new conversation', () => {
    useCanvasStore.getState().ensureConversationUi('conversation_default')

    expect(useCanvasStore.getState().getUi('conversation_default')).toEqual({
      stage: 'chat_idle',
      historyCollapsed: false,
      stagedRendersByMessageId: {},
      selectedWidgetId: undefined,
      configuringWidgetId: undefined,
    })
  })

  it('stages renders and keeps the state scoped per conversation', () => {
    useCanvasStore.getState().ensureConversationUi('conversation_default')
    useCanvasStore.getState().stageRender('conversation_default', 'msg_1', {
      id: 'render_1',
      conversationId: 'conversation_default',
      topicKey: 'bug.query.active',
      topicDomain: 'bug',
      workspaceOp: 'replace_topic',
      activationMode: 'manual_play',
    })

    expect(useCanvasStore.getState().getUi('conversation_default').stage).toBe('chat_staged')
    expect(
      useCanvasStore.getState().getUi('conversation_default').stagedRendersByMessageId.msg_1?.topicKey,
    ).toBe('bug.query.active')
  })
})
