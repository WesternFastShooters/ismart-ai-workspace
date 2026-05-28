import {
  BOARD_BLOCK_KIND,
  BOARD_DATA_SHAPE,
  BOARD_WIDGET_KIND,
  GRID_BLOCK_KIND,
  GRID_DATA_SHAPE,
  GRID_WIDGET_KIND,
  PRIMARY_DOMAIN,
  PRIMARY_FIELD_MAPPING,
  PRIMARY_TEMPLATE,
  PROTOCOL_GRID_WIDGET_KIND,
  PROTOCOL_TEMPLATE,
  TIMELINE_BLOCK_KIND,
  TIMELINE_DATA_SHAPE,
  TIMELINE_WIDGET_KIND,
  TREE_WIDGET_KIND,
} from '../shared/protocols'
import type {
  ActivityItem,
  AnalyticChartDatum,
  BugTableItem,
  Citation,
  GanttTaskItem,
  MetricCardItem,
  PrimaryListItem,
  QuerySchema,
  RelatedProjectRow,
  RevenuePoint,
  SlicePayload,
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

const createProtocolWidget = <T extends WorkspaceSession['widgetsByRegion']['main'][number]>(params: {
  widget: T
  blockType: string
  rendererType: string
  dataShape: string
  slicePayload?: SlicePayload
  querySchema?: QuerySchema
  fieldMapping?: typeof PRIMARY_FIELD_MAPPING
}) => ({
  ...params.widget,
  items: params.slicePayload ? [] : params.widget.items,
  protocol: params.slicePayload
    ? {
        blockType: params.blockType,
        rendererType: params.rendererType,
        dataShape: params.dataShape,
        querySchemaId: params.slicePayload.meta?.querySchemaId,
        slicePayload: params.slicePayload,
        capabilities: params.slicePayload.capabilities,
        fieldMapping: params.fieldMapping,
      }
    : undefined,
  legacy: params.querySchema ? { querySchema: params.querySchema } : undefined,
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

export const createWorkspace = (params: {
  conversationId: string
  title?: string
  items: PrimaryListItem[]
  querySchema?: QuerySchema
  slicePayload?: SlicePayload
  activity?: ActivityItem[]
  chartItems?: AnalyticChartDatum[]
  initialWidget?: 'table' | 'kanban' | 'gantt' | 'tree' | 'chart'
}): WorkspaceSession => {
  const initialWidget = params.initialWidget ?? 'table'
  const baseTitle = params.title ?? '需求池工作台'

  const mainWidget =
    initialWidget === 'kanban'
      ? createProtocolWidget({
          widget: {
            id: 'widget_primary_board',
            type: BOARD_WIDGET_KIND,
            title: '需求池看板',
            layout: block(0, 12, 9),
            items: params.items,
          },
          blockType: BOARD_BLOCK_KIND,
          rendererType: 'kanban/v1',
          dataShape: BOARD_DATA_SHAPE,
          slicePayload: params.slicePayload,
          querySchema: params.querySchema,
          fieldMapping: PRIMARY_FIELD_MAPPING,
        })
      : initialWidget === 'gantt'
        ? createProtocolWidget({
            widget: {
              id: 'widget_primary_timeline',
              type: TIMELINE_WIDGET_KIND,
              title: '需求池甘特图',
              layout: block(0, 12, 10),
              items: params.items.map(toTimelineItem),
            },
            blockType: TIMELINE_BLOCK_KIND,
            rendererType: 'gantt/v1',
            dataShape: TIMELINE_DATA_SHAPE,
            slicePayload: params.slicePayload,
            querySchema: params.querySchema,
            fieldMapping: PRIMARY_FIELD_MAPPING,
          })
        : createProtocolWidget({
            widget: {
              id: 'widget_primary_grid',
              type: GRID_WIDGET_KIND,
              title: '需求池列表',
              layout: block(0, 12, 8),
              items: params.items,
            },
            blockType: GRID_BLOCK_KIND,
            rendererType: 'data-grid/v1',
            dataShape: GRID_DATA_SHAPE,
            slicePayload: params.slicePayload,
            querySchema: params.querySchema,
            fieldMapping: PRIMARY_FIELD_MAPPING,
          })

  const widgetsByRegion = {
    ...emptyRegions(),
    main:
      initialWidget === 'tree'
        ? [createTreeWidget(buildTree(params.items), 0)]
        : initialWidget === 'chart'
          ? [createChartWidget(params.chartItems ?? deriveStatusChart(params.items), 0)]
          : [mainWidget],
    activity:
      params.activity?.length
        ? [{ id: 'widget_primary_activity', type: 'activityTimeline' as const, title: '执行轨迹', layout: inlineBlock(1, 6, 6), items: params.activity }]
        : [],
  }

  return {
    id: makeId('workspace'),
    conversationId: params.conversationId,
    domain: PRIMARY_DOMAIN,
    topicKey: `${PRIMARY_DOMAIN}.pool.active`,
    title: baseTitle,
    template: PRIMARY_TEMPLATE,
    status: 'active',
    meta: {},
    createdAt: nowIso(),
    updatedAt: nowIso(),
    widgetsByRegion,
  }
}

export const createProtocolDataGridWorkspace = (params: {
  conversationId: string
  domain: WorkspaceSession['domain']
  title: string
  blockType: string
  dataShape: string
  querySchema: QuerySchema
  slicePayload: SlicePayload
  activity?: ActivityItem[]
}): WorkspaceSession => ({
  id: makeId('workspace'),
  conversationId: params.conversationId,
  domain: params.domain,
  topicKey: `${params.domain}.query.active`,
  title: params.title,
  template: PROTOCOL_TEMPLATE,
  status: 'active',
  meta: {},
  createdAt: nowIso(),
  updatedAt: nowIso(),
  widgetsByRegion: {
    ...emptyRegions(),
    main: [
      createProtocolWidget({
        widget: {
          id: `widget_${params.domain}_grid`,
          type: PROTOCOL_GRID_WIDGET_KIND,
          title: params.title,
          layout: block(0, 12, 8),
          items: [],
        },
        blockType: params.blockType,
        rendererType: 'data-grid/v1',
        dataShape: params.dataShape,
        slicePayload: params.slicePayload,
        querySchema: params.querySchema,
      }),
    ],
    activity:
      params.activity?.length
        ? [{ id: `widget_${params.domain}_activity`, type: 'activityTimeline' as const, title: '执行轨迹', layout: inlineBlock(1, 6, 6), items: params.activity }]
        : [],
  },
})

export const createRelatedProjectsWidget = (items: RelatedProjectRow[]) => ({
  id: 'widget_related_projects',
  type: 'relatedProjectsTable' as const,
  title: '相关项目',
  layout: { role: 'block' as const, span: 12, rowSpan: 7, order: 99 },
  items,
})

export const createBoardWidget = (items: PrimaryListItem[], order = 99) => ({
  id: `widget_primary_board_${order}`,
  type: BOARD_WIDGET_KIND,
  title: '需求池看板',
  layout: { role: 'block' as const, span: 12, rowSpan: 9, order },
  items,
})

export const createTimelineWidget = (items: GanttTaskItem[], order = 99) => ({
  id: `widget_primary_timeline_${order}`,
  type: TIMELINE_WIDGET_KIND,
  title: '需求池甘特图',
  layout: { role: 'block' as const, span: 12, rowSpan: 10, order },
  items,
})

export const createTreeWidget = (items: TreeTableItem[], order = 99) => ({
  id: `widget_primary_tree_${order}`,
  type: TREE_WIDGET_KIND,
  title: '需求池树形列表',
  layout: { role: 'block' as const, span: 12, rowSpan: 9, order },
  items,
})

export const createChartWidget = (items: AnalyticChartDatum[], order = 99) => ({
  id: `widget_primary_chart_${order}`,
  type: 'analyticChart' as const,
  title: '需求状态分布',
  chartType: 'column' as const,
  layout: { role: 'inline-block' as const, span: 6, rowSpan: 7, order },
  items,
})

export const deriveStatusChart = (items: PrimaryListItem[]): AnalyticChartDatum[] => [
  { label: '规划中', value: items.filter((item) => item.status === 'planned').length },
  { label: '进行中', value: items.filter((item) => item.status === 'in_progress').length },
  { label: '评审中', value: items.filter((item) => item.status === 'review').length },
  { label: '已完成', value: items.filter((item) => item.status === 'done').length },
]

const toTimelineItem = (item: PrimaryListItem): GanttTaskItem => ({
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

const buildTree = (items: PrimaryListItem[]): TreeTableItem[] => {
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
