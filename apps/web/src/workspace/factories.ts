import type {
  ActivityItem,
  AnalyticChartDatum,
  BugTableItem,
  Citation,
  GanttTaskItem,
  MetricCardItem,
  RequirementListItem,
  RelatedProjectRow,
  RevenuePoint,
  TreeTableItem,
  WorkspaceSession,
} from '../shared/protocols'
import { makeId, nowIso } from '../shared/utils'

const emptyRegions = () => ({
  summary: [] as WorkspaceSession['widgetsByRegion']['summary'],
  main: [] as WorkspaceSession['widgetsByRegion']['main'],
  secondary: [] as WorkspaceSession['widgetsByRegion']['secondary'],
  activity: [] as WorkspaceSession['widgetsByRegion']['activity'],
})

const block = (order: number, span = 12, rowSpan = 8) => ({ role: 'block' as const, span, rowSpan, order })
const inlineBlock = (order: number, span = 6, rowSpan = 6) => ({
  role: 'inline-block' as const,
  span,
  rowSpan,
  order,
})

export const createBugWorkspace = (params: {
  conversationId: string
  rangeLabel: string
  metrics: MetricCardItem[]
  rows: BugTableItem[]
  activity: ActivityItem[]
}): WorkspaceSession => ({
  id: makeId('workspace'),
  conversationId: params.conversationId,
  domain: 'bug',
  topicKey: 'bug.query.active',
  title: `Bug 工作台 · ${params.rangeLabel}`,
  template: 'bug_dashboard',
  status: 'active',
  meta: { rangeLabel: params.rangeLabel },
  createdAt: nowIso(),
  updatedAt: nowIso(),
  widgetsByRegion: {
    ...emptyRegions(),
    summary: [{ id: 'widget_bug_metrics', type: 'metricCards', title: '缺陷指标', layout: inlineBlock(0, 6, 4), items: params.metrics }],
    main: [{ id: 'widget_bug_table', type: 'bugTable', title: '缺陷列表', layout: block(1, 12, 8), items: params.rows }],
    activity: [{ id: 'widget_bug_activity', type: 'activityTimeline', title: '执行轨迹', layout: inlineBlock(2, 6, 6), items: params.activity }],
  },
})

export const createKnowledgeWorkspace = (params: {
  conversationId: string
  title: string
  summary: string
  citations: Citation[]
}): WorkspaceSession => ({
  id: makeId('workspace'),
  conversationId: params.conversationId,
  domain: 'knowledge',
  topicKey: `knowledge.${params.title}`,
  title: params.title,
  template: 'knowledge_brief',
  status: 'active',
  meta: {},
  createdAt: nowIso(),
  updatedAt: nowIso(),
  widgetsByRegion: {
    ...emptyRegions(),
    main: [{ id: 'widget_knowledge_summary', type: 'knowledgeSummary', title: params.title, layout: block(0, 12, 6), summary: params.summary }],
    secondary: [{ id: 'widget_knowledge_citations', type: 'citationList', title: '引用来源', layout: inlineBlock(1, 6, 6), items: params.citations }],
  },
})

export const createRevenueWorkspace = (params: {
  conversationId: string
  orgName: string
  points: RevenuePoint[]
  latestRevenue: number
  latestTarget: number
  yoy: number
  activity: ActivityItem[]
}): WorkspaceSession => ({
  id: makeId('workspace'),
  conversationId: params.conversationId,
  domain: 'revenue',
  topicKey: `revenue.${params.orgName}.summary`,
  title: `${params.orgName} 营收工作台`,
  template: 'revenue_dashboard',
  status: 'active',
  meta: { orgName: params.orgName },
  createdAt: nowIso(),
  updatedAt: nowIso(),
  widgetsByRegion: {
    ...emptyRegions(),
    summary: [
      {
        id: 'widget_revenue_trend',
        type: 'revenueTrend',
        title: `${params.orgName} 营收趋势`,
        layout: block(0, 12, 8),
        orgName: params.orgName,
        items: params.points,
        latestRevenue: params.latestRevenue,
        latestTarget: params.latestTarget,
        yoy: params.yoy,
      },
    ],
    activity: [{ id: 'widget_revenue_activity', type: 'activityTimeline', title: '分析过程', layout: inlineBlock(1, 6, 6), items: params.activity }],
  },
})

export const createRequirementWorkspace = (params: {
  conversationId: string
  title?: string
  items: RequirementListItem[]
  activity?: ActivityItem[]
  chartItems?: AnalyticChartDatum[]
  initialWidget?: 'table' | 'kanban' | 'gantt' | 'tree' | 'chart'
}): WorkspaceSession => {
  const initialWidget = params.initialWidget ?? 'table'
  const baseTitle = params.title ?? '需求池工作台'

  const tableWidget = {
    id: 'widget_requirement_table',
    type: 'requirementTable' as const,
    title: '需求池列表',
    layout: block(0, 12, 8),
    items: params.items,
  }

  const widgetsByRegion = {
    ...emptyRegions(),
    main:
      initialWidget === 'kanban'
        ? [createRequirementKanbanWidget(params.items, 0)]
        : initialWidget === 'gantt'
          ? [createRequirementGanttWidget(params.items.map(toGanttTask), 0)]
          : initialWidget === 'tree'
            ? [createRequirementTreeWidget(buildRequirementTree(params.items), 0)]
            : initialWidget === 'chart'
              ? [createRequirementChartWidget(params.chartItems ?? deriveRequirementStatusChart(params.items), 0)]
              : [tableWidget],
    activity:
      params.activity?.length
        ? [{ id: 'widget_requirement_activity', type: 'activityTimeline' as const, title: '执行轨迹', layout: inlineBlock(1, 6, 6), items: params.activity }]
        : [],
  }

  return {
    id: makeId('workspace'),
    conversationId: params.conversationId,
    domain: 'requirement',
    topicKey: 'requirement.pool.active',
    title: baseTitle,
    template: 'requirement_workspace',
    status: 'active',
    meta: {},
    createdAt: nowIso(),
    updatedAt: nowIso(),
    widgetsByRegion,
  }
}

export const createRelatedProjectsWidget = (items: RelatedProjectRow[]) => ({
  id: 'widget_related_projects',
  type: 'relatedProjectsTable' as const,
  title: '相关项目',
  layout: { role: 'block' as const, span: 12, rowSpan: 7, order: 99 },
  items,
})

export const createRequirementKanbanWidget = (items: RequirementListItem[], order = 99) => ({
  id: `widget_requirement_kanban_${order}`,
  type: 'requirementKanban' as const,
  title: '需求池看板',
  layout: { role: 'block' as const, span: 12, rowSpan: 9, order },
  items,
})

export const createRequirementGanttWidget = (items: GanttTaskItem[], order = 99) => ({
  id: `widget_requirement_gantt_${order}`,
  type: 'requirementGantt' as const,
  title: '需求池甘特图',
  layout: { role: 'block' as const, span: 12, rowSpan: 10, order },
  items,
})

export const createRequirementTreeWidget = (items: TreeTableItem[], order = 99) => ({
  id: `widget_requirement_tree_${order}`,
  type: 'requirementTreeTable' as const,
  title: '需求池树形列表',
  layout: { role: 'block' as const, span: 12, rowSpan: 9, order },
  items,
})

export const createRequirementChartWidget = (items: AnalyticChartDatum[], order = 99) => ({
  id: `widget_requirement_chart_${order}`,
  type: 'analyticChart' as const,
  title: '需求状态分布',
  chartType: 'column' as const,
  layout: { role: 'inline-block' as const, span: 6, rowSpan: 7, order },
  items,
})

export const deriveRequirementStatusChart = (items: RequirementListItem[]): AnalyticChartDatum[] => [
  { label: '规划中', value: items.filter((item) => item.status === 'planned').length },
  { label: '进行中', value: items.filter((item) => item.status === 'in_progress').length },
  { label: '评审中', value: items.filter((item) => item.status === 'review').length },
  { label: '已完成', value: items.filter((item) => item.status === 'done').length },
]

const toGanttTask = (item: RequirementListItem): GanttTaskItem => ({
  id: item.id,
  title: item.title,
  ownerName: item.ownerName,
  projectName: item.projectName,
  startDate: item.startDate,
  endDate: item.endDate,
  status: item.status,
  progress: item.progress,
  parentId: item.parentId,
})

const buildRequirementTree = (items: RequirementListItem[]): TreeTableItem[] => {
  const nodeMap = new Map<string, TreeTableItem>()
  items.forEach((item) => {
    nodeMap.set(item.id, { ...item, children: [] })
  })

  const roots: TreeTableItem[] = []
  nodeMap.forEach((node) => {
    if (node.parentId) {
      const parent = nodeMap.get(node.parentId)
      if (parent) {
        parent.children = [...(parent.children ?? []), node]
        return
      }
    }

    roots.push(node)
  })

  return roots
}
