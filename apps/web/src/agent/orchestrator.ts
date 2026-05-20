import { toolRegistry } from './toolRegistry'
import { llmRuntime } from './llmRuntime'
import { responseComposer } from './responseComposer'
import type {
  ActivityItem,
  ContextAnchor,
  OrchestratorContext,
  OrchestratorResult,
  PendingApproval,
  WorkspacePatchOperation,
} from '../shared/protocols'
import {
  createBugWorkspace,
  createKnowledgeWorkspace,
  createRelatedProjectsWidget,
  createRequirementChartWidget,
  createRequirementGanttWidget,
  createRequirementKanbanWidget,
  createRequirementTreeWidget,
  createRequirementWorkspace,
  createRevenueWorkspace,
} from '../workspace/factories'
import { makeId, nowIso } from '../shared/utils'

const activity = (title: string, description: string, status: ActivityItem['status']): ActivityItem => ({
  id: makeId('activity'),
  title,
  description,
  status,
})

const trace = (conversationId: string, title: string, detail: string, status: 'info' | 'success' | 'warning') => ({
  id: makeId('trace'),
  conversationId,
  title,
  detail,
  status,
  createdAt: nowIso(),
})

const buildAnchor = (params: {
  conversationId: string
  workspaceId: string
  domain: ContextAnchor['domain']
  entityIds: string[]
  metricKey?: string
  filters?: Record<string, string>
}): ContextAnchor => ({
  id: makeId('anchor'),
  conversationId: params.conversationId,
  workspaceId: params.workspaceId,
  domain: params.domain,
  entityIds: params.entityIds,
  metricKey: params.metricKey,
  filters: params.filters,
  createdAt: nowIso(),
})

const parseCreateBug = (input: string, conversationId: string): PendingApproval => {
  const assigneeMatch = input.match(/指派给(.+)/)
  const assigneeName = assigneeMatch?.[1]?.trim() || '张三'
  const title = input.includes('bug')
    ? input.replace(/.*创建/, '').replace(/并?指派给.*/, '').trim() || '新建高优先级 bug'
    : '新建高优先级 bug'

  return {
    id: makeId('approval'),
    conversationId,
    actionType: 'createBug',
    summary: `将创建一个高优先级 bug，并指派给 ${assigneeName}`,
    payload: {
      title,
      severity: 'high',
      assigneeName,
    },
  }
}

const isRequirementIntent = (input: string) =>
  input.includes('需求池') || (input.includes('需求') && !input.includes('bug') && !input.includes('Bug'))

const resolveRequirementInitialWidget = (input: string): 'table' | 'kanban' | 'gantt' | 'tree' | 'chart' => {
  if (input.includes('甘特')) return 'gantt'
  if (input.includes('看板')) return 'kanban'
  if (input.includes('树形')) return 'tree'
  if (input.includes('图表') || input.includes('报表') || input.includes('分布')) return 'chart'
  return 'table'
}

const resolveRequirementAppendWidget = (input: string) => {
  if (input.includes('甘特')) return 'gantt' as const
  if (input.includes('看板')) return 'kanban' as const
  if (input.includes('树形')) return 'tree' as const
  if (input.includes('图表') || input.includes('报表') || input.includes('分布')) return 'chart' as const
  return undefined
}

export const runOrchestrator = async (
  input: string,
  context: OrchestratorContext,
): Promise<OrchestratorResult> => {
  const normalized = input.trim()

  if (normalized === '') {
    return {
      reply: '请输入一个想让我帮你完成的任务。',
      intent: 'pure_chat',
      planSteps: [],
      traces: [],
    }
  }

  if ((normalized.includes('取消') || normalized.includes('驳回')) && context.pendingApproval) {
    return {
      reply: '已取消待审批的写操作，本轮不会落库，也不会改动右侧工作台。',
      intent: 'action',
      planSteps: [
        { id: makeId('plan'), title: '取消待审批写操作', status: 'done' },
      ],
      traces: [trace(context.conversationId, '审批已取消', context.pendingApproval.summary, 'warning')],
      pendingApproval: null,
    }
  }

  if ((normalized.includes('确认') || normalized.includes('批准')) && context.pendingApproval) {
    const created = await toolRegistry.createBug(context.pendingApproval.payload)
    const patchOps: WorkspacePatchOperation[] = []
    if (context.activeWorkspace?.domain === 'bug') {
      patchOps.push({
        op: 'appendWidgetItems',
        workspaceId: context.activeWorkspace.id,
        widgetId: 'widget_bug_table',
        items: [created.item],
      })
    }

    const anchor =
      context.activeWorkspace?.domain === 'bug'
        ? buildAnchor({
            conversationId: context.conversationId,
            workspaceId: context.activeWorkspace.id,
            domain: 'bug',
            entityIds: [created.bug.id],
          })
        : undefined

    return {
      reply: `已创建 bug「${created.bug.title}」，并指派给 ${created.item.assigneeName}。`,
      intent: 'action',
      planSteps: [
        { id: makeId('plan'), title: '执行已批准的 bug 创建与指派', status: 'done' },
      ],
      traces: [trace(context.conversationId, '执行写操作', '已完成 bug 创建并更新工作台', 'success')],
      patches: patchOps,
      pendingApproval: null,
      anchors: anchor ? [anchor] : [],
    }
  }

  if (context.pendingApproval) {
    return {
      reply: '当前有一个待审批写操作，请先确认执行或取消，再发起新的写操作。',
      intent: 'action',
      planSteps: [
        { id: makeId('plan'), title: '等待当前待审批操作处理完成', status: 'running' },
      ],
      traces: [trace(context.conversationId, '存在待审批操作', context.pendingApproval.summary, 'warning')],
    }
  }

  if (normalized.includes('bug') && normalized.includes('创建')) {
    const approval = parseCreateBug(normalized, context.conversationId)
    return {
      reply: `我已经整理好写操作，请确认是否执行：${approval.summary}`,
      intent: 'action',
      planSteps: [
        { id: makeId('plan'), title: '解析 bug 创建参数', status: 'done' },
        { id: makeId('plan'), title: '进入待审批状态', status: 'done' },
      ],
      traces: [trace(context.conversationId, '待审批写操作', approval.summary, 'info')],
      pendingApproval: approval,
    }
  }

  if (
    normalized.includes('营收') ||
    (normalized.includes('钱包科技') && normalized.includes('经理'))
  ) {
    const data = await toolRegistry.revenueSummary('钱包科技')
    const workspace = createRevenueWorkspace({
      conversationId: context.conversationId,
      orgName: data.orgName,
      points: data.points,
      latestRevenue: data.latestRevenue,
      latestTarget: data.latestTarget,
      yoy: data.yoy,
      activity: [
        activity('识别经营分析意图', '定位到钱包科技营收查询', 'info'),
        activity('查询本地营收快照', '汇总近 6 个月营收与目标', 'success'),
      ],
    })

    return {
      reply: `钱包科技当前最新月营收为 ${data.latestRevenue} 万，目标完成度约 ${Math.round((data.latestRevenue / data.latestTarget) * 100)}%，同比 ${Math.round(data.yoy * 100)}%。`,
      intent: 'query',
      planSteps: [
        { id: makeId('plan'), title: '查询钱包科技营收快照', status: 'done' },
        { id: makeId('plan'), title: '生成 revenue workspace', status: 'done' },
      ],
      traces: [trace(context.conversationId, '营收分析已完成', '已生成 revenue dashboard', 'success')],
      workspace,
      anchors: [
        buildAnchor({
          conversationId: context.conversationId,
          workspaceId: workspace.id,
          domain: 'revenue',
          entityIds: data.relatedProjectIds,
          metricKey: 'wallet_revenue',
        }),
      ],
    }
  }

  if (normalized.includes('相关项目') || normalized.includes('相关的项目')) {
    const latestAnchor = [...context.anchors].reverse().find((anchor) => anchor.domain === 'revenue')
    if (!latestAnchor || context.activeWorkspace?.domain !== 'revenue') {
      return {
        reply: '我还没有可复用的营收上下文。你可以先让我展示钱包科技的营收情况，再继续追问相关项目。',
        intent: 'followup_query',
        planSteps: [
          { id: makeId('plan'), title: '检查 revenue anchor', status: 'done' },
        ],
        traces: [trace(context.conversationId, '缺少 follow-up anchor', '当前没有可复用的 revenue workspace', 'warning')],
      }
    }

    const rows = await toolRegistry.relatedProjects('钱包科技')
    return {
      reply: '有的，我已经把和当前营收表现相关的项目追加到了右侧报表下面。',
      intent: 'followup_query',
      planSteps: [
        { id: makeId('plan'), title: '复用最新 revenue anchor', status: 'done' },
        { id: makeId('plan'), title: '追加相关项目列表', status: 'done' },
      ],
      traces: [trace(context.conversationId, '追加相关项目', '已对当前 revenue workspace 进行 patch', 'success')],
      patches: [
        {
          op: 'appendRegionWidget',
          workspaceId: context.activeWorkspace.id,
          region: 'main',
          widget: createRelatedProjectsWidget(rows),
        },
      ],
    }
  }

  if (normalized.includes('实习生') || normalized.includes('PMO') || normalized.includes('领导') || normalized.includes('看法')) {
    const result = await toolRegistry.retrieveKnowledge(normalized, context.conversationId)
    const shouldRenderWorkspace =
      result.citations.length >= 2 ||
      ['步骤', '总结', 'checklist', 'learning path', '看法'].some((keyword) => normalized.includes(keyword))
    const reply = await responseComposer.composeKnowledgeReply(normalized, result.summary, result.citations)

    const workspace = shouldRenderWorkspace
      ? createKnowledgeWorkspace({
          conversationId: context.conversationId,
          title: normalized.includes('实习生') ? 'PMO 转岗建议' : '项目观点摘要',
          summary: reply,
          citations: result.citations,
        })
      : undefined

    return {
      reply,
      intent: 'knowledge',
      planSteps: [
        { id: makeId('plan'), title: '检索本地知识条目', status: 'done' },
        {
          id: makeId('plan'),
          title: llmRuntime.isEnabled ? '调用 DeepSeek 组织知识回答' : shouldRenderWorkspace ? '生成 knowledge brief' : '输出 chat-only 回答',
          status: 'done',
        },
      ],
      traces: [
        trace(
          context.conversationId,
          '知识问答完成',
          `${llmRuntime.isEnabled ? 'DeepSeek + 本地检索' : '本地检索'} 命中 ${result.citations.length} 条知识引用`,
          'success',
        ),
      ],
      workspace,
      assistantCitations: result.citations,
      retrievalHits: result.retrievalHit ? [result.retrievalHit] : [],
    }
  }

  if (context.activeWorkspace?.domain === 'requirement') {
    const appendWidgetType = resolveRequirementAppendWidget(normalized)
    if (appendWidgetType) {
      const data = await toolRegistry.requirementPool()
      const orderBase = context.activeWorkspace.widgetsByRegion.main.length + context.activeWorkspace.widgetsByRegion.secondary.length + 10
      const widget =
        appendWidgetType === 'gantt'
          ? createRequirementGanttWidget(data.ganttItems, orderBase)
          : appendWidgetType === 'kanban'
            ? createRequirementKanbanWidget(data.items, orderBase)
            : appendWidgetType === 'tree'
              ? createRequirementTreeWidget(data.treeItems, orderBase)
              : createRequirementChartWidget(data.chartItems, orderBase)

      return {
        reply:
          appendWidgetType === 'gantt'
            ? '我已经在当前需求池下面追加了甘特图视图。'
            : appendWidgetType === 'kanban'
              ? '我已经在当前需求池下面追加了看板视图。'
              : appendWidgetType === 'tree'
                ? '我已经在当前需求池下面追加了树形列表视图。'
                : '我已经在当前需求池下面追加了数据报表视图。',
        intent: 'followup_query',
        planSteps: [
          { id: makeId('plan'), title: '复用需求池上下文', status: 'done' },
          { id: makeId('plan'), title: '增量追加需求池切片', status: 'done' },
        ],
        traces: [trace(context.conversationId, '追加需求池视图', `已追加 ${appendWidgetType} 切片`, 'success')],
        patches: [
          {
            op: 'appendRegionWidget',
            workspaceId: context.activeWorkspace.id,
            region: appendWidgetType === 'chart' ? 'secondary' : 'main',
            widget,
          },
        ],
      }
    }
  }

  if (isRequirementIntent(normalized)) {
    const data = await toolRegistry.requirementPool()
    const initialWidget = resolveRequirementInitialWidget(normalized)
    const workspace = createRequirementWorkspace({
      conversationId: context.conversationId,
      title: initialWidget === 'gantt' ? '需求池 · 甘特视图' : '需求池工作台',
      items: data.items,
      chartItems: data.chartItems,
      initialWidget,
      activity: [
        activity('识别需求池查询意图', '准备读取本地需求池与项目数据', 'info'),
        activity('编排需求池视图', `已生成 ${initialWidget} 切片`, 'success'),
      ],
    })

    return {
      reply:
        initialWidget === 'gantt'
          ? '我已经把需求池按甘特图方式展开，便于从时间维度看排期。'
          : initialWidget === 'kanban'
            ? '我已经把需求池按看板方式展开，便于按状态查看推进情况。'
            : initialWidget === 'tree'
              ? '我已经把需求池按树形列表展开，便于查看父子需求关系。'
              : initialWidget === 'chart'
                ? '我已经把需求池的状态分布整理成数据报表。'
                : '我已经展示需求池列表，你可以继续让我追加甘特图、看板、树形列表或数据报表。',
      intent: 'query',
      planSteps: [
        { id: makeId('plan'), title: '查询需求池数据', status: 'done' },
        { id: makeId('plan'), title: '生成需求池工作台', status: 'done' },
      ],
      traces: [trace(context.conversationId, '需求池查询完成', `已生成 ${initialWidget} 工作台`, 'success')],
      workspace,
      anchors: [
        buildAnchor({
          conversationId: context.conversationId,
          workspaceId: workspace.id,
          domain: 'requirement',
          entityIds: data.items.map((item) => item.id),
        }),
      ],
    }
  }

  if (normalized.includes('bug') || normalized.includes('Bug')) {
    const result = await toolRegistry.queryBugs(normalized)
    const workspace = createBugWorkspace({
      conversationId: context.conversationId,
      rangeLabel: result.rangeLabel,
      metrics: [
        { key: 'total', label: 'Bug 总数', value: String(result.total) },
        { key: 'high', label: '高优先级', value: String(result.highCount) },
        { key: 'open', label: '未关闭', value: String(result.openCount) },
      ],
      rows: result.items,
      activity: [
        activity('识别 bug 查询意图', '准备从本地索引中读取 bug 数据', 'info'),
        activity('生成 bug dashboard', `已返回 ${result.items.length} 条 bug 记录`, 'success'),
      ],
    })

    return {
      reply: `我已经展示 ${result.rangeLabel} 的 bug 列表，右侧工作台里可以继续基于这批数据做创建、审批和增量刷新。`,
      intent: 'query',
      planSteps: [
        { id: makeId('plan'), title: '查询 bug 列表', status: 'done' },
        { id: makeId('plan'), title: '渲染 bug 工作台', status: 'done' },
      ],
      traces: [trace(context.conversationId, 'Bug 查询完成', `${result.rangeLabel} 共 ${result.items.length} 条`, 'success')],
      workspace,
      anchors: [
        buildAnchor({
          conversationId: context.conversationId,
          workspaceId: workspace.id,
          domain: 'bug',
          entityIds: result.items.map((item) => item.id),
          filters: { range: result.rangeLabel },
        }),
      ],
    }
  }

  const pureChatReply = await responseComposer.composePureChatReply(normalized)
  return {
    reply: pureChatReply,
    intent: 'pure_chat',
    planSteps: [
      {
        id: makeId('plan'),
        title: llmRuntime.isEnabled ? '调用 DeepSeek 输出纯文本答复' : '提供纯文本答复',
        status: 'done',
      },
    ],
    traces: [
      trace(
        context.conversationId,
        '纯文本回答',
        llmRuntime.isEnabled ? '当前未触发工作台，已调用 DeepSeek 回复' : '当前未触发工具或工作台生成',
        'info',
      ),
    ],
  }
}
