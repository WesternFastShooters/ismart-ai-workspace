import { describe, expect, it } from 'vitest'
import { runOrchestrator } from './orchestrator'
import { ensureSeedData } from '../db/seed'

describe('runOrchestrator', () => {
  it('returns a requirement workspace for requirement pool requests', async () => {
    await ensureSeedData()

    const result = await runOrchestrator('展示需求池', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    expect(result.intent).toBe('query')
    expect(result.workspace?.domain).toBe('requirement')
    expect(result.workspace?.widgetsByRegion.main[0]?.type).toBe('requirementTable')
  })

  it('appends a gantt slice when following up inside an active requirement workspace', async () => {
    await ensureSeedData()
    const firstTurn = await runOrchestrator('展示需求池', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    const result = await runOrchestrator('再加一个甘特图展示', {
      conversationId: 'conversation_default',
      anchors: firstTurn.anchors ?? [],
      pendingApproval: null,
      activeWorkspace: firstTurn.workspace,
    })

    expect(result.intent).toBe('followup_query')
    expect(result.patches?.[0]).toMatchObject({
      op: 'appendRegionWidget',
      region: 'main',
    })
    expect(result.patches?.[0] && 'widget' in result.patches[0] ? result.patches[0].widget.type : undefined).toBe(
      'requirementGantt',
    )
  })

  it('can open requirement pool directly as a chart workspace', async () => {
    await ensureSeedData()

    const result = await runOrchestrator('给我一个需求池状态分布图表', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    expect(result.workspace?.widgetsByRegion.main[0]?.type).toBe('analyticChart')
  })

  it('can append kanban and tree slices inside the requirement workspace', async () => {
    await ensureSeedData()
    const firstTurn = await runOrchestrator('展示需求池', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    const kanban = await runOrchestrator('给当前需求池追加一个看板视图', {
      conversationId: 'conversation_default',
      anchors: firstTurn.anchors ?? [],
      pendingApproval: null,
      activeWorkspace: firstTurn.workspace,
    })
    const tree = await runOrchestrator('给当前需求池追加一个树形列表', {
      conversationId: 'conversation_default',
      anchors: firstTurn.anchors ?? [],
      pendingApproval: null,
      activeWorkspace: firstTurn.workspace,
    })

    expect(kanban.patches?.[0] && 'widget' in kanban.patches[0] ? kanban.patches[0].widget.type : undefined).toBe(
      'requirementKanban',
    )
    expect(tree.patches?.[0] && 'widget' in tree.patches[0] ? tree.patches[0].widget.type : undefined).toBe(
      'requirementTreeTable',
    )
  })

  it('returns a pending approval for create bug requests', async () => {
    const result = await runOrchestrator('帮我创建一个高优先级 bug 并指派给张三', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    expect(result.intent).toBe('action')
    expect(result.pendingApproval?.actionType).toBe('createBug')
    expect(result.reply).toContain('确认是否执行')
  })

  it('blocks a second write request while approval is pending', async () => {
    const result = await runOrchestrator('再创建一个 bug', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: {
        id: 'approval_1',
        conversationId: 'conversation_default',
        actionType: 'createBug',
        summary: '将创建一个高优先级 bug，并指派给张三',
        payload: {
          title: '支付页异常',
          severity: 'high',
          assigneeName: '张三',
        },
      },
    })

    expect(result.reply).toContain('待审批写操作')
    expect(result.traces[0]?.status).toBe('warning')
  })

  it('fails safely when related projects are requested without a revenue anchor', async () => {
    const result = await runOrchestrator('有没有相关的项目呢', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    expect(result.intent).toBe('followup_query')
    expect(result.reply).toContain('先让我展示钱包科技的营收情况')
  })

  it('returns retrieval hits for knowledge questions', async () => {
    await ensureSeedData()

    const result = await runOrchestrator('我是一个实习生要转为 PMO 我要做什么', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    expect(result.intent).toBe('knowledge')
    expect(result.assistantCitations?.length).toBeGreaterThan(0)
    expect(result.retrievalHits?.[0]?.matchedDocumentIds.length).toBeGreaterThan(0)
  })
})
