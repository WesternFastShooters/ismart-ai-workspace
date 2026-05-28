import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { message, Flex, Spin } from 'antd'
import { createConversationSeed, ensureLocalState } from '../db/seed'
import { conversationRepository } from '../db/repositories'
import { runOrchestrator } from '../agent/orchestrator'
import {
  buildAgentRunInput,
  createGatewayRunState,
  normalizeGatewayMode,
  reduceGatewayRunEvent,
  shouldUseGateway,
} from '../agent/gatewayRuntime'
import { useConversationStore } from '../store/conversationStore'
import { useWorkspaceStore } from '../store/workspaceStore'
import { makeId, nowIso } from '../shared/utils'
import type {
  AppSurface,
  AgentApprovalActionResponse,
  ChatMessage,
  PersonalWorkbenchId,
  ToolTrace,
  TurnRenderContract,
  WorkspaceEvent,
} from '../shared/protocols'
import { db } from '../db/appDb'
import { WorkspaceCanvas } from '../workspace/WorkspaceCanvas'
import { useCanvasStore } from '../store/canvasStore'
import { ChatPane } from '../chat/ChatPane'
import { ConversationHistoryRail } from '../chat/ConversationHistoryRail'
import { createTurnRenderContract } from '../workspace/turnRender'
import { GlobalNavigation } from '../layout/GlobalNavigation'
import { MyWorkbenchView } from '../workspace/MyWorkbenchView'
import { usePersonalWorkbenchStore } from '../store/personalWorkbenchStore'
import { blockRegistry } from '../blocks/registry'
import type { BlockAction, QuerySchema } from '../shared/protocols'
import { pmoApi } from '../api/pmoApi'
import { resolveWorkbenchQuery } from '../workbench/queryResolver'

interface AppShellProps {
  routeConversationId?: string
  onConversationRouteChange?: (conversationId: string) => void
}

export const AppShell = ({ routeConversationId, onConversationRouteChange }: AppShellProps) => {
  const shellEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {}
  const shellProcessEnv =
    typeof process !== 'undefined' && process.env
      ? (process.env as Record<string, string | undefined>)
      : {}
  const gatewayMode = normalizeGatewayMode(
    shellEnv.VITE_AGENT_GATEWAY_MODE ??
      shellEnv.UMI_APP_AGENT_GATEWAY_MODE ??
      shellProcessEnv.VITE_AGENT_GATEWAY_MODE ??
      shellProcessEnv.UMI_APP_AGENT_GATEWAY_MODE,
  )
  const bootstrappedRef = useRef(false)
  const [booting, setBooting] = useState(true)
  const [activeSurface, setActiveSurface] = useState<AppSurface>('ai')
  const conversations = useConversationStore((state) => state.conversations)
  const activeConversationId = useConversationStore((state) => state.activeConversationId)
  const messagesByConversation = useConversationStore((state) => state.messagesByConversation)
  const pendingApprovalByConversation = useConversationStore((state) => state.pendingApprovalByConversation)
  const tracesByConversation = useConversationStore((state) => state.tracesByConversation)
  const gatewaySessionIdByConversation = useConversationStore((state) => state.gatewaySessionIdByConversation)
  const setConversations = useConversationStore((state) => state.setConversations)
  const renameConversation = useConversationStore((state) => state.renameConversation)
  const removeConversation = useConversationStore((state) => state.removeConversation)
  const pushMessage = useConversationStore((state) => state.pushMessage)
  const upsertMessage = useConversationStore((state) => state.upsertMessage)
  const addTraces = useConversationStore((state) => state.addTraces)
  const setPendingApproval = useConversationStore((state) => state.setPendingApproval)
  const setGatewaySessionId = useConversationStore((state) => state.setGatewaySessionId)
  const setActiveConversation = useConversationStore((state) => state.setActiveConversation)
  const setMessages = useConversationStore((state) => state.setMessages)
  const workspacesByConversation = useWorkspaceStore((state) => state.workspacesByConversation)
  const setConversationWorkspaces = useWorkspaceStore((state) => state.setConversationWorkspaces)
  const upsertWorkspace = useWorkspaceStore((state) => state.upsertWorkspace)
  const applyPatches = useWorkspaceStore((state) => state.applyPatches)
  const applyRefreshPolicy = useWorkspaceStore((state) => state.applyRefreshPolicy)
  const updateWidget = useWorkspaceStore((state) => state.updateWidget)
  const uiByConversation = useCanvasStore((state) => state.uiByConversation)
  const ensureConversationUi = useCanvasStore((state) => state.ensureConversationUi)
  const setStage = useCanvasStore((state) => state.setStage)
  const toggleHistoryCollapsed = useCanvasStore((state) => state.toggleHistoryCollapsed)
  const stageRender = useCanvasStore((state) => state.stageRender)
  const clearStagedRender = useCanvasStore((state) => state.clearStagedRender)
  const setSelectedWidget = useCanvasStore((state) => state.setSelectedWidget)
  const setConfiguringWidget = useCanvasStore((state) => state.setConfiguringWidget)
  const personalSnapshots = usePersonalWorkbenchStore((state) => state.snapshots)
  const setPersonalSnapshots = usePersonalWorkbenchStore((state) => state.setSnapshots)
  const createSnapshotFromWorkspace = usePersonalWorkbenchStore((state) => state.createSnapshotFromWorkspace)
  const setActiveSnapshot = usePersonalWorkbenchStore((state) => state.setActiveSnapshot)
  const setSnapshotMode = usePersonalWorkbenchStore((state) => state.setSnapshotMode)
  const duplicateSnapshotWidget = usePersonalWorkbenchStore((state) => state.duplicateWidget)
  const removeSnapshotWidget = usePersonalWorkbenchStore((state) => state.removeWidget)
  const updateSnapshotWidget = usePersonalWorkbenchStore((state) => state.updateWidget)
  const reorderSnapshotWidget = usePersonalWorkbenchStore((state) => state.reorderWidget)
  const moveSnapshotWidgetToIndex = usePersonalWorkbenchStore((state) => state.moveWidgetToIndex)

  useEffect(() => {
    if (bootstrappedRef.current) {
      return
    }
    bootstrappedRef.current = true
    let disposed = false

    const bootstrap = async () => {
      await ensureLocalState()
      if (disposed) {
        return
      }
      const conversationList = await conversationRepository.list()
      if (disposed) {
        return
      }
      setConversations(conversationList)
      if (conversationList[0]?.id) {
        setActiveConversation(conversationList[0].id)
      }
      for (const conversation of conversationList) {
        const messageRows = await db.messages.where('conversationId').equals(conversation.id).sortBy('createdAt')
        if (disposed) {
          return
        }
        setMessages(conversation.id, messageRows)
        const workspaceRows = await db.workspaces
          .where('conversationId')
          .equals(conversation.id)
          .sortBy('updatedAt')
        if (disposed) {
          return
        }
        setConversationWorkspaces(conversation.id, workspaceRows)
        const traceRows = await db.traces.where('conversationId').equals(conversation.id).sortBy('createdAt')
        if (disposed) {
          return
        }
        addTraces(conversation.id, traceRows)
        const approval = await db.approvals.where('conversationId').equals(conversation.id).first()
        if (disposed) {
          return
        }
        setPendingApproval(conversation.id, approval ?? null)
        ensureConversationUi(conversation.id)
      }
      const personalWorkbenchRows = await db.personalWorkbenches.orderBy('updatedAt').reverse().sortBy('updatedAt')
      if (disposed) {
        return
      }
      setPersonalSnapshots(personalWorkbenchRows)
      setBooting(false)
    }

    void bootstrap()

    return () => {
      disposed = true
    }
  }, [
    addTraces,
    ensureConversationUi,
    setConversationWorkspaces,
    setConversations,
    setMessages,
    setPendingApproval,
    setPersonalSnapshots,
    setActiveConversation,
  ])

  useEffect(() => {
    if (!booting && routeConversationId && conversations.length > 0) {
      const match = conversations.find((item) => item.id === routeConversationId)
      if (match && activeConversationId !== match.id) {
        setActiveConversation(match.id)
      }
    }
  }, [activeConversationId, booting, conversations, routeConversationId, setActiveConversation])

  useEffect(() => {
    if (booting) {
      return
    }

    const persistSnapshots = async () => {
      await db.transaction('rw', [db.personalWorkbenches], async () => {
        await db.personalWorkbenches.clear()
        if (personalSnapshots.length) {
          await db.personalWorkbenches.bulkPut(personalSnapshots)
        }
      })
    }

    void persistSnapshots()
  }, [booting, personalSnapshots])

  const activeMessages = activeConversationId ? messagesByConversation[activeConversationId] ?? [] : []
  const activePendingApproval = activeConversationId
    ? pendingApprovalByConversation[activeConversationId] ?? null
    : null
  const activeTraces = activeConversationId ? tracesByConversation[activeConversationId] ?? [] : []
  const workspaces = activeConversationId ? workspacesByConversation[activeConversationId] ?? [] : []
  const activeWorkspace = workspaces.find((workspace) => workspace.status === 'active')

  useEffect(() => {
    if (activeConversationId) {
      ensureConversationUi(activeConversationId)
    }
  }, [activeConversationId, ensureConversationUi])

  const ui = activeConversationId
    ? uiByConversation[activeConversationId] ?? useCanvasStore.getState().getUi(activeConversationId)
    : useCanvasStore.getState().getUi()
  const activeSnapshot = personalSnapshots.find((snapshot) => snapshot.active)

  const promptItems = useMemo(
    () => [
      '展示 5 月到 6 月的 bug 列表',
      '展示需求池',
      '把需求池直接按甘特图展示',
      '给当前需求池追加一个看板视图',
      '给当前需求池追加一个树形列表',
      '给当前需求池追加一个状态分布图表',
      '帮我创建一个高优先级 bug 并指派给张三',
      '我是一个实习生要转为 PMO 我要做什么',
      '我是钱包科技的经理我想知道钱包科技目前的营收情况',
      '有没有相关的项目呢',
    ],
    [],
  )

  const persistMessage = async (message: ChatMessage) => {
    pushMessage(message)
    await db.messages.put(message)
  }

  const persistUpsertMessage = async (message: ChatMessage) => {
    upsertMessage(message)
    await db.messages.put(message)
  }

  const persistTraceBatch = async (conversationId: string, traces: ToolTrace[]) => {
    addTraces(conversationId, traces)
    if (traces.length) {
      await db.traces.bulkPut(traces)
    }
  }

  const persistCurrentConversationWorkspaces = async (conversationId: string) => {
    const nextWorkspaces = useWorkspaceStore.getState().workspacesByConversation[conversationId] ?? []
    if (nextWorkspaces.length) {
      await db.workspaces.bulkPut(nextWorkspaces)
    }
  }

  const applyRenderContract = async (renderContract: TurnRenderContract) => {
    if (renderContract.workspace) {
      upsertWorkspace(renderContract.workspace)
      await persistCurrentConversationWorkspaces(renderContract.conversationId)
      const workspaceEvent: WorkspaceEvent = {
        id: makeId('workspace_event'),
        conversationId: renderContract.conversationId,
        workspaceId: renderContract.workspace.id,
        type: 'create',
        detail: renderContract.workspaceOp,
        createdAt: nowIso(),
      }
      await db.workspaceEvents.put(workspaceEvent)
    }

    if (renderContract.patches?.length) {
      applyPatches(renderContract.patches)
      await persistCurrentConversationWorkspaces(renderContract.conversationId)
      await db.workspaceEvents.bulkPut(
        renderContract.patches.map((patch) => ({
          id: makeId('workspace_event'),
          conversationId: renderContract.conversationId,
          workspaceId: patch.workspaceId,
          type: 'patch' as const,
          detail: patch.op,
          createdAt: nowIso(),
        })),
      )
    }
  }

  const ensureGatewaySession = async (conversationId: string) => {
    const existing = gatewaySessionIdByConversation[conversationId]
    if (existing) {
      return existing
    }
    const session = await pmoApi.createAgentSession()
    setGatewaySessionId(conversationId, session.id)
    return session.id
  }

  const applyGatewayApprovalResponse = async (
    conversationId: string,
    response: AgentApprovalActionResponse,
  ) => {
    setPendingApproval(conversationId, null)
    await db.approvals.where('conversationId').equals(conversationId).delete()

    if (response.renderContract) {
      if (response.renderContract.activationMode === 'immediate_apply') {
        await applyRenderContract(response.renderContract)
        setStage(conversationId, 'workbench_open')
      } else {
        const stagedMessageId = makeId('msg')
        const stagedMessage: ChatMessage = {
          id: stagedMessageId,
          conversationId,
          role: 'assistant',
          content: response.assistantMessage ?? '已生成新的工作台结果。',
          createdAt: nowIso(),
          kind: 'text',
          renderContract: response.renderContract,
        }
        await persistMessage(stagedMessage)
        stageRender(conversationId, stagedMessageId, response.renderContract)
        return
      }
    }

    if (response.assistantMessage) {
      await persistMessage({
        id: makeId('msg'),
        conversationId,
        role: 'assistant',
        content: response.assistantMessage,
        createdAt: nowIso(),
        kind: 'text',
      })
    }
  }

  const handleConversationChange = (conversationId: string) => {
    setActiveConversation(conversationId)
    onConversationRouteChange?.(conversationId)
  }

  const handleRenameConversation = async (conversationId: string, title: string) => {
    await conversationRepository.rename(conversationId, title)
    renameConversation(conversationId, title)
  }

  const handleDeleteConversation = async (conversationId: string) => {
    await conversationRepository.remove(conversationId)
    removeConversation(conversationId)

    useWorkspaceStore.setState((state) => {
      const next = { ...state.workspacesByConversation }
      delete next[conversationId]
      return { workspacesByConversation: next }
    })

    useCanvasStore.setState((state) => {
      const next = { ...state.uiByConversation }
      delete next[conversationId]
      return { uiByConversation: next }
    })

    const nextSnapshots = usePersonalWorkbenchStore
      .getState()
      .snapshots.filter((snapshot) => snapshot.sourceConversationId !== conversationId)

    setPersonalSnapshots(nextSnapshots)

    const remainingConversations = useConversationStore.getState().conversations
    if (remainingConversations.length === 0) {
      const conversation = createConversationSeed()
      await db.conversations.put(conversation)
      setConversations([conversation])
      setActiveConversation(conversation.id)
      setMessages(conversation.id, [])
      setPendingApproval(conversation.id, null)
      useWorkspaceStore.getState().setConversationWorkspaces(conversation.id, [])
      ensureConversationUi(conversation.id)
      onConversationRouteChange?.(conversation.id)
      return
    }

    if (activeConversationId === conversationId) {
      const nextConversationId = remainingConversations[0]?.id
      if (nextConversationId) {
        setActiveConversation(nextConversationId)
        onConversationRouteChange?.(nextConversationId)
      }
    }
  }

  const handleSubmit = async (value: string) => {
    if (!activeConversationId) return

    const userMessage: ChatMessage = {
      id: makeId('msg'),
      conversationId: activeConversationId,
      role: 'user',
      content: value,
      createdAt: nowIso(),
    }
    await persistMessage(userMessage)

    if (shouldUseGateway(value, gatewayMode)) {
      const assistantMessageId = makeId('msg')
      const assistantCreatedAt = nowIso()
      let streamState = createGatewayRunState(activeConversationId)
      const baseAssistantMessage: ChatMessage = {
        id: assistantMessageId,
        conversationId: activeConversationId,
        role: 'assistant',
        content: '',
        createdAt: assistantCreatedAt,
        kind: 'text',
      }
      await persistMessage(baseAssistantMessage)

      try {
        const sessionId = await ensureGatewaySession(activeConversationId)
        const { input } = buildAgentRunInput(value)
        let appliedTraceCount = 0

        await pmoApi.streamAgentRun(
          sessionId,
          {
            conversationId: activeConversationId,
            messageId: userMessage.id,
            input,
          },
          async (event) => {
            streamState = reduceGatewayRunEvent(streamState, event)

            const nextAssistantMessage: ChatMessage = {
              ...baseAssistantMessage,
              content: streamState.content,
              kind: streamState.kind ?? 'text',
              renderContract: streamState.renderContract,
            }
            await persistUpsertMessage(nextAssistantMessage)

            if (streamState.traces.length > appliedTraceCount) {
              const nextTraces = streamState.traces.slice(appliedTraceCount)
              appliedTraceCount = streamState.traces.length
              await persistTraceBatch(activeConversationId, nextTraces)
            }

            if (event.type === 'approval_requested') {
              setPendingApproval(activeConversationId, event.approval)
              await db.approvals.put(event.approval)
            }
            if (event.type === 'approval_resolved') {
              setPendingApproval(activeConversationId, null)
              await db.approvals.where('conversationId').equals(activeConversationId).delete()
            }
            if (event.type === 'render_contract_emitted' && event.renderContract.activationMode === 'manual_play') {
              stageRender(activeConversationId, assistantMessageId, event.renderContract)
            }
            if (event.type === 'render_contract_emitted' && event.renderContract.activationMode === 'immediate_apply') {
              await applyRenderContract(event.renderContract)
              setStage(activeConversationId, 'workbench_open')
            }
          },
        )
      } catch (error) {
        const errorText = error instanceof Error ? error.message : 'agent gateway 调用失败'
        await persistUpsertMessage({
          ...baseAssistantMessage,
          content: errorText,
          kind: 'text',
        })
        message.error(errorText)
      }
      return
    }

    const anchors = await db.anchors.where('conversationId').equals(activeConversationId).sortBy('createdAt')
    const result = await runOrchestrator(value, {
      conversationId: activeConversationId,
      activeWorkspace,
      pendingApproval: activePendingApproval,
      anchors,
    })

    if (result.pendingApproval !== undefined) {
      setPendingApproval(activeConversationId, result.pendingApproval ?? null)
      if (result.pendingApproval) {
        await db.approvals.put(result.pendingApproval)
      } else {
        await db.approvals.where('conversationId').equals(activeConversationId).delete()
      }
    }

    if (result.anchors?.length) {
      await db.anchors.bulkPut(result.anchors)
    }

    if (result.retrievalHits?.length) {
      await db.retrievalHits.bulkPut(result.retrievalHits)
    }

    await persistTraceBatch(activeConversationId, result.traces)

    const activationMode = ui.stage === 'workbench_open' ? 'immediate_apply' : 'manual_play'
    const renderContract = createTurnRenderContract({
      conversationId: activeConversationId,
      activeWorkspace,
      result,
      activationMode,
    })

    if (renderContract && activationMode === 'immediate_apply') {
      await applyRenderContract(renderContract)
      setStage(activeConversationId, 'workbench_open')
    }

    const assistantMessage: ChatMessage = {
      id: makeId('msg'),
      conversationId: activeConversationId,
      role: 'assistant',
      content: result.reply,
      createdAt: nowIso(),
      kind: result.pendingApproval ? 'approval' : 'text',
      renderContract,
    }
    await persistMessage(assistantMessage)

    if (renderContract && activationMode === 'manual_play') {
      stageRender(activeConversationId, assistantMessage.id, renderContract)
    }

    if (result.assistantCitations?.length) {
      const citationMessage: ChatMessage = {
        id: makeId('msg'),
        conversationId: activeConversationId,
        role: 'tool',
        content: result.assistantCitations.map((item) => `${item.title}：${item.snippet}`).join('\n'),
        createdAt: nowIso(),
        kind: 'tool',
      }
      await persistMessage(citationMessage)
    }
  }

  const handlePlayRender = async (messageId: string) => {
    if (!activeConversationId) return
    const message = (messagesByConversation[activeConversationId] ?? []).find((item) => item.id === messageId)
    if (!message?.renderContract) return

    await applyRenderContract(message.renderContract)
    clearStagedRender(activeConversationId, messageId)
    setStage(activeConversationId, 'workbench_open')
  }

  const handleApprovePending = async () => {
    if (!activeConversationId || !activePendingApproval) {
      return
    }

    if (activePendingApproval.source === 'gateway' && activePendingApproval.sessionId && activePendingApproval.approvalId) {
      try {
        const response = await pmoApi.confirmAgentApproval(
          activePendingApproval.sessionId,
          activePendingApproval.approvalId,
        )
        await applyGatewayApprovalResponse(activeConversationId, response)
      } catch (error) {
        message.error(error instanceof Error ? error.message : '审批确认失败')
      }
      return
    }

    await handleSubmit('确认执行')
  }

  const handleCancelPending = async () => {
    if (!activeConversationId || !activePendingApproval) {
      return
    }

    if (activePendingApproval.source === 'gateway' && activePendingApproval.sessionId && activePendingApproval.approvalId) {
      try {
        const response = await pmoApi.cancelAgentApproval(
          activePendingApproval.sessionId,
          activePendingApproval.approvalId,
        )
        await applyGatewayApprovalResponse(activeConversationId, response)
      } catch (error) {
        message.error(error instanceof Error ? error.message : '审批取消失败')
      }
      return
    }

    await handleSubmit('取消')
  }

  const handleCreateConversation = async () => {
    const conversation = createConversationSeed()
    await db.conversations.put(conversation)
    setConversations([conversation, ...conversations])
    setActiveConversation(conversation.id)
    setMessages(conversation.id, [])
    setPendingApproval(conversation.id, null)
    useWorkspaceStore.getState().setConversationWorkspaces(conversation.id, [])
    ensureConversationUi(conversation.id)
    onConversationRouteChange?.(conversation.id)
  }

  const handleWidgetMutation = async (mutate: () => void) => {
    if (!activeConversationId) return
    mutate()
    await persistCurrentConversationWorkspaces(activeConversationId)
  }

  const handleBlockAction = async (action: BlockAction) => {
    if (!activeWorkspace || !activeConversationId) return
    const widget = Object.values(activeWorkspace.widgetsByRegion)
      .flat()
      .find((item) => item.id === action.widgetId)

    try {
      const catalog = await pmoApi.getWorkbenchCatalog()
      const blockDefinition = blockRegistry.getByWidget(catalog, widget)
      if (!widget || !blockDefinition) {
        return
      }
      const delta = blockDefinition.buildDelta({
        action,
        catalog,
        context: {
          widget,
          workspaceId: activeWorkspace.id,
          querySchemaId: widget.protocol?.querySchemaId,
        },
      })
      if (!delta) {
        return
      }

      const preview = await pmoApi.previewWorkbenchDelta({ delta })
      const execute = await pmoApi.executeWorkbenchDelta({
        delta,
        previewToken: preview.previewToken,
        idempotencyKey: `${action.widgetId}:${delta.target.ids.join(',')}:${Date.now()}`,
      })

      if (execute.refreshPolicy.mode === 'replace_slice' && execute.refreshPolicy.slicePayload) {
        applyRefreshPolicy(execute.refreshPolicy)
        await persistCurrentConversationWorkspaces(activeConversationId)
        return
      }

      if (execute.refreshPolicy.mode === 'requery') {
        const nextQuerySchema = (widget.legacy?.querySchema as QuerySchema | undefined) ?? undefined
        if (!nextQuerySchema) {
          throw new Error('active protocol widget is missing querySchema context for requery')
        }
        const resolution = await resolveWorkbenchQuery({
          catalog,
          blockDefinition,
          input: '',
          candidateSchema: {
            ...nextQuerySchema,
            id: execute.refreshPolicy.querySchemaId ?? nextQuerySchema.id,
          },
          context: {
            widgetId: widget.id,
            workspaceId: activeWorkspace.id,
            querySchemaId: execute.refreshPolicy.querySchemaId ?? nextQuerySchema.id,
            visibleFieldKeys: (nextQuerySchema.fields ?? []).map((field) => field.key),
          },
          queryFn: pmoApi.queryWorkbench,
        })
        if (!resolution.ok) {
          throw new Error('协议 requery 未解析成功，已保留原有工作台数据')
        }
        applyRefreshPolicy(
          {
            ...execute.refreshPolicy,
            slicePayload: resolution.slicePayload,
          },
          {
            slicePayload: resolution.slicePayload,
            querySchema: resolution.querySchema,
          },
        )
        await persistCurrentConversationWorkspaces(activeConversationId)
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : '协议写入失败')
    }
  }

  const handleSaveToMyWorkbench = async () => {
    if (!activeWorkspace) {
      message.warning('当前没有可保存的工作台')
      return
    }

    const snapshot = createSnapshotFromWorkspace(activeWorkspace)
    message.success(`已保存到我的工作台：${snapshot.title}`)
  }

  const handlePersonalSnapshotMutation = (mutate: () => void) => {
    mutate()
  }

  const clearSelectedWidget = () => {
    if (!activeConversationId) return
    setSelectedWidget(activeConversationId, undefined)
  }

  const handleShellPointerDownCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isWorkbenchOpen || !ui.selectedWidgetId) {
      return
    }

    const target = event.target
    if (!(target instanceof Element)) {
      return
    }

    if (target.closest('[data-testid^="workbench-block-"]')) {
      return
    }

    clearSelectedWidget()
  }

  if (booting || (conversations.length > 0 && !activeConversationId)) {
    return (
      <Flex align="center" justify="center" style={{ height: '100vh', overflow: 'hidden' }}>
        <Spin size="large" />
      </Flex>
    )
  }

  const isWorkbenchOpen = ui.stage === 'workbench_open' && Boolean(activeWorkspace)

  return (
    <Flex style={{ height: '100vh', background: '#eef3f9', overflow: 'hidden' }}>
      <GlobalNavigation activeSurface={activeSurface} onSurfaceChange={setActiveSurface} />

      {activeSurface === 'ai' ? (
        <>
          <ConversationHistoryRail
            conversations={conversations}
            activeConversationId={activeConversationId}
            collapsed={ui.historyCollapsed}
            onToggleCollapsed={() => activeConversationId && toggleHistoryCollapsed(activeConversationId)}
            onConversationChange={handleConversationChange}
            onCreateConversation={handleCreateConversation}
            onRenameConversation={(conversationId, title) =>
              void handleRenameConversation(conversationId, title)
            }
            onDeleteConversation={(conversationId) => void handleDeleteConversation(conversationId)}
          />

          <div style={{ flex: 1, minWidth: 0, minHeight: 0, padding: 20, overflow: 'hidden' }}>
            <Flex
              style={{ height: '100%', minHeight: 0 }}
              gap={20}
              align={isWorkbenchOpen ? 'stretch' : 'center'}
              onPointerDownCapture={handleShellPointerDownCapture}
            >
              <div
                data-testid="chat-stage"
                data-stage={ui.stage}
                style={{
                  width: isWorkbenchOpen ? 460 : '100%',
                  maxWidth: isWorkbenchOpen ? 460 : 880,
                  margin: isWorkbenchOpen ? '0' : '0 auto',
                  transition:
                    'width 320ms ease, max-width 320ms ease, margin 320ms ease, transform 320ms ease',
                  transform: 'translateX(0)',
                  height: '100%',
                  minHeight: 0,
                }}
              >
                <div
                  data-testid="assistant-panel"
                  data-conversation-id={activeConversationId ?? ''}
                  style={{
                    height: '100%',
                    minHeight: 0,
                    padding: 18,
                    borderRadius: 28,
                    background: 'rgba(255,255,255,0.78)',
                    backdropFilter: 'blur(18px)',
                    boxShadow: '0 24px 48px rgba(15, 76, 129, 0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  <ChatPane
                    conversationId={activeConversationId}
                    messages={activeMessages}
                    pendingApproval={activePendingApproval}
                    traces={activeTraces}
                    promptItems={promptItems}
                    shellStage={ui.stage}
                    onSubmit={handleSubmit}
                    onApprove={() => void handleApprovePending()}
                    onCancelApproval={() => void handleCancelPending()}
                    onPlayRender={handlePlayRender}
                  />
                </div>
              </div>

              {isWorkbenchOpen && activeWorkspace ? (
                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: 0,
                    transition: 'opacity 320ms ease, transform 320ms ease',
                    opacity: 1,
                    transform: 'translateX(0)',
                  }}
                >
                  <WorkspaceCanvas
                    workspace={activeWorkspace}
                    onHide={() => {
                      if (!activeConversationId) return
                      setStage(activeConversationId, 'workbench_hidden')
                      clearSelectedWidget()
                      setConfiguringWidget(activeConversationId, undefined)
                    }}
                    onSaveToMyWorkbench={() => void handleSaveToMyWorkbench()}
                    onWidgetChange={(widgetId, nextWidget) =>
                      void handleWidgetMutation(() =>
                        updateWidget(activeWorkspace.id, widgetId, () => nextWidget),
                      )
                    }
                    onBlockAction={(action) => void handleBlockAction(action)}
                  />
                </div>
              ) : null}
            </Flex>
          </div>
        </>
      ) : (
        <div style={{ flex: 1, minWidth: 0, minHeight: 0, padding: 20, overflow: 'hidden' }}>
          <MyWorkbenchView
            snapshots={personalSnapshots}
            activeSnapshot={activeSnapshot}
            onActivateSnapshot={(snapshotId) => setActiveSnapshot(snapshotId as PersonalWorkbenchId)}
            onModeChange={(snapshotId, mode) =>
              handlePersonalSnapshotMutation(() => setSnapshotMode(snapshotId as PersonalWorkbenchId, mode))
            }
            onDuplicateWidget={(snapshotId, widgetId) =>
              handlePersonalSnapshotMutation(() =>
                duplicateSnapshotWidget(snapshotId as PersonalWorkbenchId, widgetId),
              )
            }
            onDeleteWidget={(snapshotId, widgetId) =>
              handlePersonalSnapshotMutation(() =>
                removeSnapshotWidget(snapshotId as PersonalWorkbenchId, widgetId),
              )
            }
            onMoveWidget={(snapshotId, widgetId, direction) =>
              handlePersonalSnapshotMutation(() =>
                reorderSnapshotWidget(snapshotId as PersonalWorkbenchId, widgetId, direction),
              )
            }
            onMoveWidgetToIndex={(snapshotId, widgetId, targetIndex) =>
              handlePersonalSnapshotMutation(() =>
                moveSnapshotWidgetToIndex(snapshotId as PersonalWorkbenchId, widgetId, targetIndex),
              )
            }
            onSpanChange={(snapshotId, widgetId, span) =>
              handlePersonalSnapshotMutation(() =>
                updateSnapshotWidget(snapshotId as PersonalWorkbenchId, widgetId, (widget) => ({
                  ...widget,
                  layout: {
                    role: widget.layout?.role ?? (span < 12 ? 'inline-block' : 'block'),
                    span,
                    rowSpan: widget.layout?.rowSpan,
                    order: widget.layout?.order,
                    colStart: widget.layout?.colStart,
                    rowStart: widget.layout?.rowStart,
                  },
                })),
              )
            }
            onRowSpanChange={(snapshotId, widgetId, rowSpan) =>
              handlePersonalSnapshotMutation(() =>
                updateSnapshotWidget(snapshotId as PersonalWorkbenchId, widgetId, (widget) => ({
                  ...widget,
                  layout: {
                    role: widget.layout?.role ?? 'block',
                    span: widget.layout?.span ?? 12,
                    rowSpan,
                    order: widget.layout?.order,
                    colStart: widget.layout?.colStart,
                    rowStart: widget.layout?.rowStart,
                  },
                })),
              )
            }
            onWidgetChange={(snapshotId, widgetId, nextWidget) =>
              handlePersonalSnapshotMutation(() =>
                updateSnapshotWidget(snapshotId as PersonalWorkbenchId, widgetId, () => nextWidget),
              )
            }
          />
        </div>
      )}
    </Flex>
  )
}
