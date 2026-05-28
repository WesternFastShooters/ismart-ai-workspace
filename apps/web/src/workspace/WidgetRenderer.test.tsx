import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  BOARD_DATA_SHAPE,
  BOARD_WIDGET_KIND,
  GRID_DATA_SHAPE,
  GRID_WIDGET_KIND,
  PRIMARY_DOMAIN,
  PRIMARY_TITLE_FIELD,
  PROTOCOL_GRID_WIDGET_KIND,
  TIMELINE_DATA_SHAPE,
  TIMELINE_WIDGET_KIND,
  TREE_WIDGET_KIND,
  type AnalyticChartDatum,
  type DataGridSlicePayload,
  type GanttSlicePayload,
  type KanbanSlicePayload,
  type TreeTableItem,
  type WidgetSchema,
} from '../shared/protocols'
import { WidgetRenderer } from './WidgetRenderer'

vi.mock('@ant-design/charts', () => ({
  Column: ({ data }: { data: unknown[] }) => <div data-testid="antv-column">{JSON.stringify(data)}</div>,
  Line: ({ data }: { data: unknown[] }) => <div data-testid="antv-line">{JSON.stringify(data)}</div>,
  Pie: ({ data }: { data: unknown[] }) => <div data-testid="antv-pie">{JSON.stringify(data)}</div>,
}))

const chartItems: AnalyticChartDatum[] = [
  { label: '规划中', value: 2 },
  { label: '进行中', value: 3 },
]

const sparseChartItems: AnalyticChartDatum[] = [{ label: '单点', value: 1 }]

const treeItems: TreeTableItem[] = [
  {
    id: 'node_parent',
    title: '父节点',
    priority: 'P0',
    ownerName: '张三',
    projectName: '星图平台',
    startDate: '2026-06-01',
    endDate: '2026-06-10',
    status: 'in_progress',
    progress: 70,
    children: [
      {
        id: 'node_child',
        title: '子节点',
        priority: 'P1',
        ownerName: '李四',
        projectName: '星图平台',
        startDate: '2026-06-02',
        endDate: '2026-06-08',
        status: 'planned',
        progress: 20,
      },
    ],
  },
]

const gridPayload: DataGridSlicePayload = {
  rendererType: 'data-grid/v1',
  dataShape: GRID_DATA_SHAPE,
  schema: {
    columns: [
      {
        key: PRIMARY_TITLE_FIELD,
        label: '名称',
        valueType: 'string',
        editable: true,
        editor: { type: 'text' },
      },
      {
        key: 'progress',
        label: '进度',
        valueType: 'integer',
        editable: true,
        editor: { type: 'text' },
      },
    ],
  },
  data: {
    rows: [
      {
        id: 'row_grid_1',
        version: 3,
        values: {
          [PRIMARY_TITLE_FIELD]: '协议列表项',
          progress: 66,
        },
      },
    ],
  },
  capabilities: { editable: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId: 'qs_grid' },
}

const timelinePayload: GanttSlicePayload = {
  rendererType: 'gantt/v1',
  dataShape: TIMELINE_DATA_SHAPE,
  schema: {
    fields: ['title', 'plannedStartDate', 'plannedEndDate'],
  },
  data: {
    items: [
      {
        id: 'row_timeline_1',
        version: 4,
        title: '协议时间项',
        startDate: '2026-06-01',
        endDate: '2026-06-08',
        status: 'planned',
        ownerName: '张三',
        projectName: '星图平台',
        progress: 10,
      },
    ],
    dependencies: [],
  },
  capabilities: { editable: true, reschedule: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId: 'qs_timeline' },
}

const boardPayload: KanbanSlicePayload = {
  rendererType: 'kanban/v1',
  dataShape: BOARD_DATA_SHAPE,
  schema: {
    lanes: [
      { key: 'planned', title: '规划中', statuses: ['planned'] },
      { key: 'in_progress', title: '进行中', statuses: ['in_progress'] },
    ],
  },
  data: {
    cards: [
      {
        id: 'row_board_1',
        version: 5,
        lane: 'planned',
        title: '协议卡片',
        priority: 'P1',
        ownerName: '王五',
        projectName: '星图平台',
        endDate: '2026-06-09',
        progress: 45,
      },
    ],
  },
  capabilities: { editable: true, laneMove: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId: 'qs_board' },
}

const makeGridWidget = (): WidgetSchema => ({
  id: 'widget_grid_main',
  type: GRID_WIDGET_KIND,
  title: '列表',
  items: [],
  protocol: {
    blockType: 'primary-table',
    rendererType: 'data-grid/v1',
    dataShape: GRID_DATA_SHAPE,
    querySchemaId: 'qs_grid',
    slicePayload: gridPayload,
  },
})

const makeMatrixGridWidget = (payload: DataGridSlicePayload): WidgetSchema => ({
  id: 'widget_grid_matrix',
  type: GRID_WIDGET_KIND,
  title: '列表矩阵',
  items: [],
  protocol: {
    blockType: 'primary-table',
    rendererType: 'data-grid/v1',
    dataShape: payload.dataShape,
    querySchemaId: String(payload.meta?.querySchemaId ?? 'qs_grid_matrix'),
    slicePayload: payload,
  },
})

const makeProtocolGridWidget = (): WidgetSchema => ({
  id: 'widget_protocol_grid_main',
  type: PROTOCOL_GRID_WIDGET_KIND,
  title: '协议列表',
  items: [],
  protocol: {
    blockType: 'task-table',
    rendererType: 'data-grid/v1',
    dataShape: 'task-records',
    querySchemaId: 'qs_task_grid',
    slicePayload: {
      ...gridPayload,
      dataShape: 'task-records',
      meta: { entity: 'task', querySchemaId: 'qs_task_grid' },
    },
  },
})

const makeTimelineWidget = (): WidgetSchema => ({
  id: 'widget_timeline_main',
  type: TIMELINE_WIDGET_KIND,
  title: '甘特图',
  items: [],
  protocol: {
    blockType: 'primary-timeline',
    rendererType: 'gantt/v1',
    dataShape: TIMELINE_DATA_SHAPE,
    querySchemaId: 'qs_timeline',
    slicePayload: timelinePayload,
  },
})

const makeBoardWidget = (): WidgetSchema => ({
  id: 'widget_board_main',
  type: BOARD_WIDGET_KIND,
  title: '看板',
  items: [],
  protocol: {
    blockType: 'primary-board',
    rendererType: 'kanban/v1',
    dataShape: BOARD_DATA_SHAPE,
    querySchemaId: 'qs_board',
    slicePayload: boardPayload,
  },
})

const makeMatrixBoardWidget = (payload: KanbanSlicePayload): WidgetSchema => ({
  id: 'widget_board_matrix',
  type: BOARD_WIDGET_KIND,
  title: '看板矩阵',
  items: [],
  protocol: {
    blockType: 'primary-board',
    rendererType: 'kanban/v1',
    dataShape: BOARD_DATA_SHAPE,
    querySchemaId: String(payload.meta?.querySchemaId ?? 'qs_board_matrix'),
    slicePayload: payload,
  },
})

const makeMatrixTimelineWidget = (payload: GanttSlicePayload): WidgetSchema => ({
  id: 'widget_timeline_matrix',
  type: TIMELINE_WIDGET_KIND,
  title: '甘特图矩阵',
  items: [],
  protocol: {
    blockType: 'primary-timeline',
    rendererType: 'gantt/v1',
    dataShape: TIMELINE_DATA_SHAPE,
    querySchemaId: String(payload.meta?.querySchemaId ?? 'qs_timeline_matrix'),
    slicePayload: payload,
  },
})

const buildGridPayload = (params: {
  columns: Array<{ key: string; label: string; editable?: boolean; valueType?: string }>
  rows: Array<{ id: string; version?: number; values: Record<string, unknown> }>
  entity?: string
  dataShape?: string
  querySchemaId?: string
}): DataGridSlicePayload => ({
  rendererType: 'data-grid/v1',
  dataShape: params.dataShape ?? GRID_DATA_SHAPE,
  schema: {
    columns: params.columns.map((column) => ({
      key: column.key,
      label: column.label,
      valueType: column.valueType ?? 'string',
      editable: column.editable ?? false,
      editor: { type: column.editable ? 'text' : 'readonly' },
    })),
  },
  data: { rows: params.rows },
  capabilities: { editable: params.columns.some((column) => column.editable) },
  meta: {
    entity: params.entity ?? PRIMARY_DOMAIN,
    querySchemaId: params.querySchemaId ?? 'qs_grid_matrix',
  },
})

const buildGanttPayload = (items: GanttSlicePayload['data']['items']): GanttSlicePayload => ({
  rendererType: 'gantt/v1',
  dataShape: TIMELINE_DATA_SHAPE,
  schema: { fields: ['title', 'plannedStartDate', 'plannedEndDate'] },
  data: { items, dependencies: [] },
  capabilities: { editable: true, reschedule: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId: 'qs_timeline_matrix' },
})

const buildKanbanMatrixPayload = (params: {
  lanes: KanbanSlicePayload['schema']['lanes']
  cards: KanbanSlicePayload['data']['cards']
}): KanbanSlicePayload => ({
  rendererType: 'kanban/v1',
  dataShape: BOARD_DATA_SHAPE,
  schema: { lanes: params.lanes },
  data: { cards: params.cards },
  capabilities: { editable: true, laneMove: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId: 'qs_board_matrix' },
})

const followsInDom = (left: HTMLElement, right: HTMLElement) =>
  Boolean(left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING)

const expectRenderedCellValue = (table: HTMLElement, value: unknown) => {
  const textValue = String(value)
  const displayNode = within(table).queryByDisplayValue(textValue)
  const textNodes = within(table).queryAllByText(textValue)
  expect(displayNode ?? textNodes[0]).toBeInTheDocument()
}

const shortTextMatrixScenarios = [1, 2, 4, 8].flatMap((columnCount) =>
  ['canonical', 'reordered'].flatMap((order) =>
    [0, 1, 5].map((rowCount) => {
      const columns = Array.from({ length: columnCount }, (_, index) => ({
        key: `field_${index + 1}`,
        label: `列${index + 1}`,
      }))
      const orderedColumns = order === 'reordered' ? [...columns].reverse() : columns
      const rows = Array.from({ length: rowCount }, (_, rowIndex) => ({
        id: `row_${columnCount}_${order}_${rowCount}_${rowIndex}`,
        values: Object.fromEntries(
          orderedColumns.map((column, columnIndex) => [
            column.key,
            `${column.label}-值${rowIndex + 1}-${columnIndex + 1}`,
          ]),
        ),
      }))
      return {
        name: `DG-R shortText ${columnCount}c ${order} ${rowCount}r`,
        columnCount,
        order,
        rowCount,
        payload: buildGridPayload({
          columns: orderedColumns,
          rows,
          querySchemaId: `qs_short_${columnCount}_${order}_${rowCount}`,
        }),
      }
    }),
  ),
)

const primitiveValueFor = (kind: 'string' | 'integer' | 'date' | 'enum', rowIndex: number, columnIndex: number) => {
  if (kind === 'integer') return rowIndex * 10 + columnIndex + 1
  if (kind === 'date') return `2026-06-${String(((rowIndex + columnIndex) % 9) + 1).padStart(2, '0')}`
  if (kind === 'enum') return ['planned', 'in_progress', 'done'][(rowIndex + columnIndex) % 3]
  return `文本-${rowIndex + 1}-${columnIndex + 1}`
}

const mixedPrimitiveMatrixScenarios = [1, 2, 4, 8].flatMap((columnCount) =>
  ['canonical', 'reordered'].flatMap((order) =>
    [0, 1, 5].map((rowCount) => {
      const valueTypes = ['string', 'integer', 'date', 'enum'] as const
      const columns = Array.from({ length: columnCount }, (_, index) => ({
        key: `mixed_${index + 1}`,
        label: `混合列${index + 1}`,
        valueType: valueTypes[index % valueTypes.length],
      }))
      const orderedColumns = order === 'reordered' ? [...columns].reverse() : columns
      const rows = Array.from({ length: rowCount }, (_, rowIndex) => ({
        id: `row_mixed_${columnCount}_${order}_${rowCount}_${rowIndex}`,
        values: Object.fromEntries(
          orderedColumns.map((column, columnIndex) => [
            column.key,
            primitiveValueFor(column.valueType, rowIndex, columnIndex),
          ]),
        ),
      }))
      return {
        name: `DG-R mixed ${columnCount}c ${order} ${rowCount}r`,
        payload: buildGridPayload({
          columns: orderedColumns,
          rows,
          querySchemaId: `qs_mixed_${columnCount}_${order}_${rowCount}`,
        }),
        firstHeader: orderedColumns[0]?.label,
        firstValue: rows[0]?.values[orderedColumns[0]!.key],
      }
    }),
  ),
)

const sparseNullMatrixScenarios = [1, 2, 4, 8].flatMap((columnCount) =>
  ['canonical', 'reordered'].flatMap((order) =>
    [0, 1, 5].map((rowCount) => {
      const columns = Array.from({ length: columnCount }, (_, index) => ({
        key: `sparse_${index + 1}`,
        label: `稀疏列${index + 1}`,
      }))
      const orderedColumns = order === 'reordered' ? [...columns].reverse() : columns
      const rows = Array.from({ length: rowCount }, (_, rowIndex) => ({
        id: `row_sparse_${columnCount}_${order}_${rowCount}_${rowIndex}`,
        values: Object.fromEntries(
          orderedColumns.map((column, columnIndex) => [
            column.key,
            (rowIndex + columnIndex) % 2 === 0 ? '' : `值-${rowIndex + 1}-${columnIndex + 1}`,
          ]),
        ),
      }))
      return {
        name: `DG-R sparse ${columnCount}c ${order} ${rowCount}r`,
        payload: buildGridPayload({
          columns: orderedColumns,
          rows,
          querySchemaId: `qs_sparse_${columnCount}_${order}_${rowCount}`,
        }),
        nonEmptyValue: rowCount > 0 ? rows[0]?.values[orderedColumns.find((_, index) => index % 2 === 1)?.key ?? orderedColumns[0]!.key] : undefined,
      }
    }),
  ),
)

const longTextMatrixScenarios = [1, 2, 4, 8].flatMap((columnCount) =>
  ['canonical', 'reordered'].flatMap((order) =>
    [0, 1, 5].map((rowCount) => {
      const columns = Array.from({ length: columnCount }, (_, index) => ({
        key: `long_${index + 1}`,
        label: `长文本列${index + 1}`,
      }))
      const orderedColumns = order === 'reordered' ? [...columns].reverse() : columns
      const rows = Array.from({ length: rowCount }, (_, rowIndex) => ({
        id: `row_long_${columnCount}_${order}_${rowCount}_${rowIndex}`,
        values: Object.fromEntries(
          orderedColumns.map((column, columnIndex) => [
            column.key,
            `这是一个很长的协议文本字段-${column.label}-第${rowIndex + 1}行-第${columnIndex + 1}列-用于验证宽单元格渲染稳定性`,
          ]),
        ),
      }))
      return {
        name: `DG-R long ${columnCount}c ${order} ${rowCount}r`,
        payload: buildGridPayload({
          columns: orderedColumns,
          rows,
          querySchemaId: `qs_long_${columnCount}_${order}_${rowCount}`,
        }),
        sampleValue: rows[0]?.values[orderedColumns[0]!.key],
      }
    }),
  ),
)

const chartValueForProfile = (
  profile: 'positive' | 'zero-heavy' | 'negative-mixed' | 'skewed',
  index: number,
) => {
  if (profile === 'zero-heavy') return index % 2 === 0 ? 0 : index + 1
  if (profile === 'negative-mixed') return index % 2 === 0 ? -(index + 1) : index + 2
  if (profile === 'skewed') return index === 0 ? 999 : index
  return index + 1
}

const chartLabelForProfile = (
  profile: 'unique' | 'repeated' | 'long labels' | 'unicode-heavy',
  index: number,
) => {
  if (profile === 'repeated') return index % 2 === 0 ? '重复标签' : `重复标签-${index % 2}`
  if (profile === 'long labels') return `超长标签-${index + 1}-用于验证图表标签文本渲染稳定性`
  if (profile === 'unicode-heavy') return ['需求一号', '项目-二期', '风险三', '里程碑四', '任务五'][index % 5]
  return `标签${index + 1}`
}

const chartValueProfileScenarios = (['line', 'column', 'pie'] as const).flatMap((chartType) =>
  [0, 1, 2, 8].flatMap((pointCount) =>
    (['positive', 'zero-heavy', 'negative-mixed', 'skewed'] as const).map((profile) => {
      const items = Array.from({ length: pointCount }, (_, index) => ({
        label: `值域-${chartType}-${profile}-${index + 1}`,
        value: chartValueForProfile(profile, index),
      }))
      return {
        chartType,
        pointCount,
        profile,
        items,
      }
    }),
  ),
)

const chartLabelProfileScenarios = (['line', 'column', 'pie'] as const).flatMap((chartType) =>
  ([1, 2, 8] as const).flatMap((pointCount) =>
    (['unique', 'repeated', 'long labels', 'unicode-heavy'] as const).map((profile) => {
      const items = Array.from({ length: pointCount }, (_, index) => ({
        label: chartLabelForProfile(profile, index),
        value: index + 1,
      }))
      return {
        chartType,
        pointCount,
        profile,
        items,
      }
    }),
  ),
)

const treeMatrixScenarios = [
  { name: 'tree empty roots', items: [] as TreeTableItem[], minExpandCount: 0, visible: [] as string[] },
  {
    name: 'tree one root depth1 parent-first',
    items: [
      {
        id: 'tree_root_1',
        title: '根1',
        priority: 'P0',
        ownerName: '张三',
        projectName: '项目A',
        startDate: '2026-06-01',
        endDate: '2026-06-03',
        status: 'planned',
        progress: 10,
        children: [
          {
            id: 'tree_child_1',
            title: '子1',
            priority: 'P1',
            ownerName: '李四',
            projectName: '项目A',
            startDate: '2026-06-02',
            endDate: '2026-06-04',
            status: 'in_progress',
            progress: 40,
          },
        ],
      },
    ] satisfies TreeTableItem[],
    minExpandCount: 1,
    visible: ['根1', '子1'],
  },
  {
    name: 'tree three roots sparse',
    items: [
      {
        id: 'tree_root_a',
        title: '根A',
        priority: 'P0',
        ownerName: '王五',
        projectName: '项目A',
        startDate: '2026-06-01',
        endDate: '2026-06-02',
        status: 'planned',
        progress: 5,
      },
      {
        id: 'tree_root_b',
        title: '根B',
        priority: 'P1',
        ownerName: '赵六',
        projectName: '项目B',
        startDate: '2026-06-03',
        endDate: '2026-06-04',
        status: 'done',
        progress: 100,
      },
      {
        id: 'tree_root_c',
        title: '根C',
        priority: 'P2',
        ownerName: '钱七',
        projectName: '项目C',
        startDate: '2026-06-05',
        endDate: '2026-06-06',
        status: 'review',
        progress: 70,
        children: [],
      },
    ] satisfies TreeTableItem[],
    minExpandCount: 1,
    visible: ['根A', '根B', '根C'],
  },
]

const ganttRenderScenarios = [
  { name: 'gantt empty', items: [] as GanttSlicePayload['data']['items'], expectedTitles: [] as string[] },
  {
    name: 'gantt same-day mixed',
    items: [
      {
        id: 'gantt_same_a',
        version: 1,
        title: '同日A',
        startDate: '2026-06-02',
        endDate: '2026-06-02',
        status: 'planned',
        ownerName: '张三',
        projectName: '项目A',
        progress: 0,
      },
      {
        id: 'gantt_same_b',
        version: 1,
        title: '同日B',
        startDate: '2026-06-02',
        endDate: '2026-06-02',
        status: 'done',
        ownerName: '',
        projectName: '项目B',
        progress: 100,
      },
    ] satisfies GanttSlicePayload['data']['items'],
    expectedTitles: ['同日A', '同日B'],
  },
  {
    name: 'gantt unsorted overlapping',
    items: [
      {
        id: 'gantt_late',
        version: 1,
        title: '晚任务',
        startDate: '2026-06-08',
        endDate: '2026-06-10',
        status: 'review',
        ownerName: '',
        projectName: '项目C',
        progress: 50,
      },
      {
        id: 'gantt_early',
        version: 1,
        title: '早任务',
        startDate: '2026-06-01',
        endDate: '2026-06-09',
        status: 'in_progress',
        ownerName: '李四',
        projectName: '',
        progress: 60,
      },
    ] satisfies GanttSlicePayload['data']['items'],
    expectedTitles: ['早任务', '晚任务'],
  },
]

const kanbanRenderScenarios = [
  {
    name: 'kanban one lane empty',
    lanes: [{ key: 'planned', title: '规划中', statuses: ['planned'] }],
    cards: [] as KanbanSlicePayload['data']['cards'],
    expectedEmptyCount: 1,
    expectedTitles: [] as string[],
  },
  {
    name: 'kanban three lane balanced',
    lanes: [
      { key: 'planned', title: '规划中', statuses: ['planned'] },
      { key: 'in_progress', title: '进行中', statuses: ['in_progress'] },
      { key: 'done', title: '已完成', statuses: ['done'] },
    ],
    cards: [
      { id: 'kb1', version: 1, lane: 'planned', title: '计划卡', priority: 'P1', ownerName: '张三', projectName: '项目A', endDate: '2026-06-01', progress: 10 },
      { id: 'kb2', version: 1, lane: 'in_progress', title: '执行卡', priority: 'P0', ownerName: '李四', projectName: '项目B', endDate: '2026-06-02', progress: 50 },
      { id: 'kb3', version: 1, lane: 'done', title: '完成卡', priority: 'P2', ownerName: '王五', projectName: '项目C', endDate: '2026-06-03', progress: 100 },
    ] satisfies KanbanSlicePayload['data']['cards'],
    expectedEmptyCount: 0,
    expectedTitles: ['计划卡', '执行卡', '完成卡'],
  },
  {
    name: 'kanban five lane skewed',
    lanes: [
      { key: 'l1', title: 'L1', statuses: ['l1'] },
      { key: 'l2', title: 'L2', statuses: ['l2'] },
      { key: 'l3', title: 'L3', statuses: ['l3'] },
      { key: 'l4', title: 'L4', statuses: ['l4'] },
      { key: 'l5', title: 'L5', statuses: ['l5'] },
    ],
    cards: [
      { id: 'sk1', version: 1, lane: 'l5', title: '偏斜卡1', priority: 'P0', ownerName: '甲', projectName: '项目X', endDate: '2026-06-01', progress: 20 },
      { id: 'sk2', version: 1, lane: 'l5', title: '偏斜卡2', priority: 'P1', ownerName: '乙', projectName: '项目Y', endDate: '2026-06-02', progress: 40 },
    ] satisfies KanbanSlicePayload['data']['cards'],
    expectedEmptyCount: 4,
    expectedTitles: ['偏斜卡1', '偏斜卡2'],
  },
]

const chartRenderScenarios = [
  { chartType: 'line' as const, items: [] as AnalyticChartDatum[], expectedLabels: [] as string[], empty: true },
  { chartType: 'line' as const, items: [{ label: '单点', value: 1 }], expectedLabels: ['单点'], empty: false },
  { chartType: 'column' as const, items: [{ label: '零值', value: 0 }, { label: '负值', value: -1 }], expectedLabels: ['零值', '负值'], empty: false },
  { chartType: 'pie' as const, items: [{ label: '超大值', value: 9999 }, { label: '极小值', value: 1 }], expectedLabels: ['超大值', '极小值'], empty: false },
]

describe('WidgetRenderer', () => {
  it('renders protocol data-grid widgets and emits cell edit actions', () => {
    const onBlockAction = vi.fn()

    render(
      <WidgetRenderer
        widget={makeGridWidget()}
        workspaceId="workspace_primary"
        onBlockAction={onBlockAction}
      />,
    )

    fireEvent.change(screen.getByLabelText(`${PRIMARY_TITLE_FIELD}-row_grid_1`), {
      target: { value: '更新后的协议列表项' },
    })

    expect(onBlockAction).toHaveBeenCalledWith(
      expect.objectContaining({
        actionType: 'cell_edit_committed',
        rendererType: 'data-grid/v1',
        dataShape: GRID_DATA_SHAPE,
        workspaceId: 'workspace_primary',
        target: expect.objectContaining({
          entity: PRIMARY_DOMAIN,
          id: 'row_grid_1',
          field: PRIMARY_TITLE_FIELD,
        }),
        payload: expect.objectContaining({
          value: '更新后的协议列表项',
          previousValue: '协议列表项',
          rowVersion: 3,
        }),
      }),
    )
  })

  it('renders protocol-only grid widget branches with generic data-grid payloads', () => {
    render(<WidgetRenderer widget={makeProtocolGridWidget()} workspaceId="workspace_protocol" />)

    expect(screen.getByTestId('data-grid-widget_protocol_grid_main')).toBeInTheDocument()
    expect(screen.getByDisplayValue('协议列表项')).toBeInTheDocument()
  })

  it.each([
    {
      name: 'single column grid payload',
      payload: buildGridPayload({
        columns: [{ key: PRIMARY_TITLE_FIELD, label: '名称' }],
        rows: [{ id: 'row_single', values: { [PRIMARY_TITLE_FIELD]: '单列记录' } }],
      }),
      expectedHeaders: ['名称'],
      expectedValues: ['单列记录'],
    },
    {
      name: 'reordered multi-column grid payload',
      payload: buildGridPayload({
        columns: [
          { key: 'progress', label: '进度', editable: true, valueType: 'integer' },
          { key: PRIMARY_TITLE_FIELD, label: '名称', editable: true },
        ],
        rows: [{ id: 'row_reordered', version: 9, values: { progress: 88, [PRIMARY_TITLE_FIELD]: '倒序记录' } }],
      }),
      expectedHeaders: ['进度', '名称'],
      expectedValues: ['88', '倒序记录'],
    },
    {
      name: 'mixed value-type grid payload',
      payload: buildGridPayload({
        columns: [
          { key: 'requirement.status', label: '状态' },
          { key: 'requirement.plannedStartDate', label: '开始日期', valueType: 'date' },
          { key: PRIMARY_TITLE_FIELD, label: '名称' },
        ],
        rows: [
          {
            id: 'row_typed',
            values: {
              'requirement.status': 'in_progress',
              'requirement.plannedStartDate': '2026-06-01',
              [PRIMARY_TITLE_FIELD]: '类型混排记录',
            },
          },
        ],
      }),
      expectedHeaders: ['状态', '开始日期', '名称'],
      expectedValues: ['in_progress', '2026-06-01', '类型混排记录'],
    },
    {
      name: 'empty grid payload',
      payload: buildGridPayload({
        columns: [
          { key: PRIMARY_TITLE_FIELD, label: '名称' },
          { key: 'progress', label: '进度' },
        ],
        rows: [],
      }),
      expectedHeaders: ['名称', '进度'],
      expectedValues: [],
    },
  ])('renders $name without fixed field-order assumptions', ({ payload, expectedHeaders, expectedValues }) => {
    render(<WidgetRenderer widget={makeMatrixGridWidget(payload)} workspaceId="workspace_matrix" />)

    const table = screen.getByTestId('data-grid-widget_grid_matrix')
    expect(within(table).getAllByRole('columnheader').map((header) => header.textContent?.trim())).toEqual(expectedHeaders)
    expectedValues.forEach((value) => {
      expectRenderedCellValue(table, value)
    })
  })

  it.each(shortTextMatrixScenarios)('renders generated short-text matrix case $name', ({ payload, columnCount, order, rowCount }) => {
    render(<WidgetRenderer widget={makeMatrixGridWidget(payload)} workspaceId="workspace_short_text_matrix" />)

    const table = screen.getByTestId('data-grid-widget_grid_matrix')
    const expectedHeaders = (payload.schema.columns ?? []).map((column) =>
      typeof column === 'object' && column && 'label' in column ? String(column.label) : '',
    )
    expect(within(table).getAllByRole('columnheader')).toHaveLength(columnCount)
    expect(within(table).getAllByRole('columnheader').map((header) => header.textContent?.trim())).toEqual(expectedHeaders)

    const firstHeader = expectedHeaders[0]
    const lastHeader = expectedHeaders[expectedHeaders.length - 1]
    if (order === 'reordered' && columnCount > 1) {
      expect(firstHeader).toBe(`列${columnCount}`)
      expect(lastHeader).toBe('列1')
    }
    if (order === 'canonical') {
      expect(firstHeader).toBe('列1')
    }

    const bodyRows = table.querySelectorAll('tbody tr')
    if (rowCount === 0) {
      expect(bodyRows.length).toBeGreaterThanOrEqual(1)
      expect(within(table).getAllByText('No data').length).toBeGreaterThanOrEqual(1)
    } else {
      expect(bodyRows).toHaveLength(rowCount)
      expect(within(table).getByText(`${firstHeader}-值1-1`)).toBeInTheDocument()
    }
  })

  it.each(mixedPrimitiveMatrixScenarios)(
    'renders generated mixed-primitive matrix case $name',
    ({ payload, firstHeader, firstValue }) => {
      render(<WidgetRenderer widget={makeMatrixGridWidget(payload)} workspaceId="workspace_mixed_matrix" />)

      const table = screen.getByTestId('data-grid-widget_grid_matrix')
      const headers = within(table).getAllByRole('columnheader').map((header) => header.textContent?.trim())
      expect(headers[0]).toBe(firstHeader)
      const bodyRows = table.querySelectorAll('tbody tr')
      if (payload.data.rows.length === 0) {
        expect(bodyRows.length).toBeGreaterThanOrEqual(1)
        expect(within(table).getAllByText('No data').length).toBeGreaterThanOrEqual(1)
      } else {
        expect(bodyRows).toHaveLength(payload.data.rows.length)
        expectRenderedCellValue(table, firstValue)
      }
    },
  )

  it.each(sparseNullMatrixScenarios)(
    'renders generated sparse/null matrix case $name',
    ({ payload, nonEmptyValue }) => {
      render(<WidgetRenderer widget={makeMatrixGridWidget(payload)} workspaceId="workspace_sparse_matrix" />)

      const table = screen.getByTestId('data-grid-widget_grid_matrix')
      expect(within(table).getAllByRole('columnheader')).toHaveLength(payload.schema.columns.length)
      const bodyRows = table.querySelectorAll('tbody tr')
      if (payload.data.rows.length === 0) {
        expect(bodyRows.length).toBeGreaterThanOrEqual(1)
        expect(within(table).getAllByText('No data').length).toBeGreaterThanOrEqual(1)
      } else if (nonEmptyValue !== undefined) {
        expect(bodyRows).toHaveLength(payload.data.rows.length)
        expectRenderedCellValue(table, nonEmptyValue)
      }
    },
  )

  it.each(longTextMatrixScenarios)('renders generated long-text matrix case $name', ({ payload, sampleValue }) => {
    render(<WidgetRenderer widget={makeMatrixGridWidget(payload)} workspaceId="workspace_long_matrix" />)

    const table = screen.getByTestId('data-grid-widget_grid_matrix')
    expect(within(table).getAllByRole('columnheader')).toHaveLength(payload.schema.columns.length)
    const bodyRows = table.querySelectorAll('tbody tr')
    if (payload.data.rows.length === 0) {
      expect(bodyRows.length).toBeGreaterThanOrEqual(1)
      expect(within(table).getAllByText('No data').length).toBeGreaterThanOrEqual(1)
    } else if (sampleValue !== undefined) {
      expect(bodyRows).toHaveLength(payload.data.rows.length)
      expectRenderedCellValue(table, sampleValue)
    }
  })

  it.each([
    {
      name: 'ascending rows',
      payload: buildGridPayload({
        columns: [{ key: PRIMARY_TITLE_FIELD, label: '名称' }],
        rows: [
          { id: 'row_a', values: { [PRIMARY_TITLE_FIELD]: 'A记录' } },
          { id: 'row_b', values: { [PRIMARY_TITLE_FIELD]: 'B记录' } },
        ],
      }),
      first: 'A记录',
      second: 'B记录',
    },
    {
      name: 'descending rows',
      payload: buildGridPayload({
        columns: [{ key: PRIMARY_TITLE_FIELD, label: '名称' }],
        rows: [
          { id: 'row_b', values: { [PRIMARY_TITLE_FIELD]: 'B记录' } },
          { id: 'row_a', values: { [PRIMARY_TITLE_FIELD]: 'A记录' } },
        ],
      }),
      first: 'B记录',
      second: 'A记录',
    },
  ])('preserves supplied row order for $name', ({ payload, first, second }) => {
    render(<WidgetRenderer widget={makeMatrixGridWidget(payload)} workspaceId="workspace_matrix" />)

    const firstNode = screen.getByText(first)
    const secondNode = screen.getByText(second)
    expect(followsInDom(firstNode, secondNode)).toBe(true)
  })

  it('emits block actions for select-backed grid cells', async () => {
    const user = userEvent.setup()
    const onBlockAction = vi.fn()
    const selectPayload = buildGridPayload({
      columns: [
        { key: 'requirement.status', label: '状态', editable: false },
        { key: PRIMARY_TITLE_FIELD, label: '名称' },
      ],
      rows: [
        {
          id: 'row_select',
          version: 6,
          values: {
            'requirement.status': 'planned',
            [PRIMARY_TITLE_FIELD]: '状态选择记录',
          },
        },
      ],
      querySchemaId: 'qs_grid_select',
    })
    selectPayload.schema.columns[0] = {
      key: 'requirement.status',
      label: '状态',
      valueType: 'enum',
      editable: true,
      editor: {
        type: 'select',
        options: [
          { label: '规划中', value: 'planned' },
          { label: '进行中', value: 'in_progress' },
        ],
      },
    }

    render(
      <WidgetRenderer
        widget={makeMatrixGridWidget(selectPayload)}
        workspaceId="workspace_matrix"
        onBlockAction={onBlockAction}
      />,
    )

    const trigger = screen.getByRole('combobox')
    fireEvent.mouseDown(trigger.parentElement ?? trigger)
    await user.click(await screen.findByTitle('进行中'))

    await waitFor(() => {
      expect(onBlockAction).toHaveBeenCalledWith(
        expect.objectContaining({
          actionType: 'cell_edit_committed',
          target: expect.objectContaining({
            field: 'requirement.status',
            id: 'row_select',
          }),
          payload: expect.objectContaining({
            value: 'in_progress',
            previousValue: 'planned',
            rowVersion: 6,
          }),
        }),
      )
    })
  })

  it('renders protocol gantt widgets and emits schedule move actions', () => {
    const onBlockAction = vi.fn()

    render(
      <WidgetRenderer
        widget={makeTimelineWidget()}
        workspaceId="workspace_primary"
        onBlockAction={onBlockAction}
      />,
    )

    const dateInputs = screen.getAllByDisplayValue(/2026-06-/)
    fireEvent.change(dateInputs[0]!, { target: { value: '2026-06-03' } })
    fireEvent.blur(dateInputs[0]!)

    expect(screen.getByTestId('gantt-widget')).toBeInTheDocument()
    expect(onBlockAction).toHaveBeenCalledWith(
      expect.objectContaining({
        actionType: 'schedule_move_committed',
        rendererType: 'gantt/v1',
        dataShape: TIMELINE_DATA_SHAPE,
        target: expect.objectContaining({
          entity: PRIMARY_DOMAIN,
          id: 'row_timeline_1',
        }),
        payload: expect.objectContaining({
          startDate: '2026-06-03',
          endDate: '2026-06-08',
          rowVersion: 4,
        }),
      }),
    )
  })

  it('renders protocol kanban widgets and emits lane transition actions', async () => {
    const user = userEvent.setup()
    const onBlockAction = vi.fn()

    render(
      <WidgetRenderer
        widget={makeBoardWidget()}
        workspaceId="workspace_primary"
        onBlockAction={onBlockAction}
      />,
    )

    const board = screen.getByTestId('kanban-widget')
    const selectTrigger = within(board).getByRole('combobox')
    fireEvent.mouseDown(selectTrigger.parentElement ?? selectTrigger)
    await user.click(await screen.findByTitle('进行中'))

    await waitFor(() => {
      expect(onBlockAction).toHaveBeenCalledWith(
        expect.objectContaining({
          actionType: 'kanban_card_transitioned',
          rendererType: 'kanban/v1',
          dataShape: BOARD_DATA_SHAPE,
          target: expect.objectContaining({
            entity: PRIMARY_DOMAIN,
            id: 'row_board_1',
          }),
          payload: expect.objectContaining({
            status: 'in_progress',
            rowVersion: 5,
          }),
        }),
      )
    })
  })

  it('renders gantt payloads in start-date order and tolerates empty timelines', () => {
    const sortedPayload = buildGanttPayload([
      {
        id: 'later_item',
        version: 1,
        title: '较晚事项',
        startDate: '2026-06-10',
        endDate: '2026-06-18',
        status: 'planned',
        ownerName: '',
        projectName: '项目A',
        progress: 20,
      },
      {
        id: 'early_item',
        version: 1,
        title: '较早事项',
        startDate: '2026-06-01',
        endDate: '2026-06-08',
        status: 'in_progress',
        ownerName: '张三',
        projectName: '',
        progress: 70,
      },
    ])

    render(<WidgetRenderer widget={makeMatrixTimelineWidget(sortedPayload)} />)

    const early = screen.getByText('较早事项')
    const later = screen.getByText('较晚事项')
    expect(followsInDom(early, later)).toBe(true)
  })

  it('renders empty gantt payloads without date editors', () => {
    render(<WidgetRenderer widget={makeMatrixTimelineWidget(buildGanttPayload([]))} />)

    expect(screen.getByTestId('gantt-widget')).toBeInTheDocument()
    expect(screen.queryAllByDisplayValue(/2026-/)).toHaveLength(0)
  })

  it.each(ganttRenderScenarios)('renders gantt matrix case $name', ({ items, expectedTitles }) => {
    render(<WidgetRenderer widget={makeMatrixTimelineWidget(buildGanttPayload(items))} />)

    const widget = screen.getByTestId('gantt-widget')
    if (expectedTitles.length === 0) {
      expect(within(widget).queryAllByDisplayValue(/2026-/)).toHaveLength(0)
      return
    }

    expectedTitles.forEach((title) => {
      expect(within(widget).getByText(title)).toBeInTheDocument()
    })
  })

  it('renders kanban payloads with empty lanes and multi-lane card distributions', () => {
    const payload = buildKanbanMatrixPayload({
      lanes: [
        { key: 'planned', title: '规划中', statuses: ['planned'] },
        { key: 'in_progress', title: '进行中', statuses: ['in_progress'] },
        { key: 'done', title: '已完成', statuses: ['done'] },
      ],
      cards: [
        {
          id: 'card_planned',
          version: 1,
          lane: 'planned',
          title: '规划卡片',
          priority: 'P1',
          ownerName: '张三',
          projectName: '项目A',
          endDate: '2026-06-09',
          progress: 20,
        },
        {
          id: 'card_done',
          version: 2,
          lane: 'done',
          title: '完成卡片',
          priority: 'P0',
          ownerName: '李四',
          projectName: '项目B',
          endDate: '2026-06-03',
          progress: 100,
        },
      ],
    })

    render(<WidgetRenderer widget={makeMatrixBoardWidget(payload)} />)

    expect(screen.getByText('规划卡片')).toBeInTheDocument()
    expect(screen.getByText('完成卡片')).toBeInTheDocument()
    expect(screen.getAllByText('当前没有卡片。')).toHaveLength(1)
  })

  it('renders all-empty kanban payloads across multiple lanes', () => {
    render(
      <WidgetRenderer
        widget={makeMatrixBoardWidget(
          buildKanbanMatrixPayload({
            lanes: [
              { key: 'planned', title: '规划中', statuses: ['planned'] },
              { key: 'in_progress', title: '进行中', statuses: ['in_progress'] },
              { key: 'done', title: '已完成', statuses: ['done'] },
            ],
            cards: [],
          }),
        )}
      />,
    )

    expect(screen.getAllByText('当前没有卡片。')).toHaveLength(3)
  })

  it.each(kanbanRenderScenarios)(
    'renders kanban matrix case $name',
    ({ lanes, cards, expectedEmptyCount, expectedTitles }) => {
      render(<WidgetRenderer widget={makeMatrixBoardWidget(buildKanbanMatrixPayload({ lanes, cards }))} />)

      const board = screen.getByTestId('kanban-widget')
      expectedTitles.forEach((title) => {
        expect(within(board).getByText(title)).toBeInTheDocument()
      })
      expect(within(board).queryAllByText('当前没有卡片。')).toHaveLength(expectedEmptyCount)
    },
  )

  it('renders tree widgets with nested rows', async () => {
    const user = userEvent.setup()

    render(
      <WidgetRenderer
        widget={{
          id: 'widget_tree_main',
          type: TREE_WIDGET_KIND,
          title: '树形列表',
          items: treeItems,
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Expand row' }))
    expect(screen.getByTestId('tree-table-widget')).toBeInTheDocument()
    expect(screen.getByText('父节点')).toBeInTheDocument()
    expect(screen.getByText('子节点')).toBeInTheDocument()
  })

  it('renders tree widgets with multiple roots and empty datasets', async () => {
    const user = userEvent.setup()

    render(
      <div>
        <WidgetRenderer
          widget={{
            id: 'widget_tree_matrix',
            type: TREE_WIDGET_KIND,
            title: '树形列表矩阵',
            items: [
              {
                id: 'root_a',
                title: '根节点A',
                priority: 'P0',
                ownerName: '张三',
                projectName: '项目A',
                startDate: '2026-06-01',
                endDate: '2026-06-03',
                status: 'planned',
                progress: 10,
                children: [
                  {
                    id: 'child_a',
                    title: '子节点A',
                    priority: 'P1',
                    ownerName: '李四',
                    projectName: '项目A',
                    startDate: '2026-06-02',
                    endDate: '2026-06-04',
                    status: 'in_progress',
                    progress: 40,
                  },
                ],
              },
              {
                id: 'root_b',
                title: '根节点B',
                priority: 'P2',
                ownerName: '王五',
                projectName: '项目B',
                startDate: '2026-06-05',
                endDate: '2026-06-06',
                status: 'done',
                progress: 100,
              },
            ],
          }}
        />
        <WidgetRenderer
          widget={{
            id: 'widget_tree_empty',
            type: TREE_WIDGET_KIND,
            title: '空树',
            items: [],
          }}
        />
      </div>,
    )

    const expandButtons = screen.getAllByRole('button', { name: 'Expand row' })
    await user.click(expandButtons[0]!)
    expect(screen.getByText('根节点A')).toBeInTheDocument()
    expect(screen.getByText('根节点B')).toBeInTheDocument()
    expect(screen.getByText('子节点A')).toBeInTheDocument()
    expect(screen.getAllByTestId('tree-table-widget')).toHaveLength(2)
  })

  it.each(treeMatrixScenarios)('renders tree matrix case $name', async ({ items, minExpandCount, visible }) => {
    const user = userEvent.setup()

    render(
      <WidgetRenderer
        widget={{
          id: 'widget_tree_generated',
          type: TREE_WIDGET_KIND,
          title: '树形列表矩阵生成',
          items,
        }}
      />,
    )

    const widget = screen.getByTestId('tree-table-widget')
    const expandButtons = screen.queryAllByRole('button', { name: 'Expand row' })
    expect(expandButtons.length).toBeGreaterThanOrEqual(minExpandCount)
    for (const button of expandButtons) {
      await user.click(button)
    }

    visible.forEach((title) => {
      expect(within(widget).getByText(title)).toBeInTheDocument()
    })
  })

  it.each([
    ['line', 'antv-line'],
    ['column', 'antv-column'],
    ['pie', 'antv-pie'],
  ] as const)('renders %s chart widgets', (chartType, testId) => {
    render(
      <WidgetRenderer
        widget={{
          id: `widget_chart_${chartType}`,
          type: 'analyticChart',
          title: `图表-${chartType}`,
          chartType,
          items: chartItems,
        }}
      />,
    )

    expect(screen.getByTestId(testId)).toHaveTextContent('规划中')
    expect(screen.getByTestId(testId)).toHaveTextContent('进行中')
  })

  it.each([
    ['line', sparseChartItems, 'antv-line'],
    ['column', sparseChartItems, 'antv-column'],
    ['pie', sparseChartItems, 'antv-pie'],
  ] as const)('renders sparse %s chart payloads', (chartType, items, testId) => {
    render(
      <WidgetRenderer
        widget={{
          id: `widget_sparse_chart_${chartType}`,
          type: 'analyticChart',
          title: `稀疏图表-${chartType}`,
          chartType,
          items,
        }}
      />,
    )

    expect(screen.getByTestId(testId)).toHaveTextContent('单点')
  })

  it.each([
    ['line', [{ label: '负值', value: -5 }, { label: '零值', value: 0 }], 'antv-line'],
    ['column', [{ label: '负值', value: -5 }, { label: '零值', value: 0 }], 'antv-column'],
    ['pie', [{ label: '大值', value: 9999 }, { label: '小值', value: 1 }], 'antv-pie'],
  ] as const)('renders boundary %s chart payloads', (chartType, items, testId) => {
    render(
      <WidgetRenderer
        widget={{
          id: `widget_boundary_chart_${chartType}`,
          type: 'analyticChart',
          title: `边界图表-${chartType}`,
          chartType,
          items,
        }}
      />,
    )

    items.forEach((item) => {
      expect(screen.getByTestId(testId)).toHaveTextContent(item.label)
    })
  })

  it('renders chart empty states without crashing', () => {
    render(
      <WidgetRenderer
        widget={{
          id: 'widget_empty_chart',
          type: 'analyticChart',
          title: '空图表',
          chartType: 'line',
          items: [],
        }}
      />,
    )

    expect(screen.getByText('暂无图表数据')).toBeInTheDocument()
  })

  it.each(chartRenderScenarios)(
    'renders chart matrix case $chartType empty=$empty labels=$expectedLabels',
    ({ chartType, items, expectedLabels, empty }) => {
      render(
        <WidgetRenderer
          widget={{
            id: `widget_chart_matrix_${chartType}_${items.length}`,
            type: 'analyticChart',
            title: `图表矩阵-${chartType}`,
            chartType,
            items,
          }}
        />,
      )

      if (empty) {
        expect(screen.getByText('暂无图表数据')).toBeInTheDocument()
        return
      }

      const testId = chartType === 'line' ? 'antv-line' : chartType === 'column' ? 'antv-column' : 'antv-pie'
      expectedLabels.forEach((label) => {
        expect(screen.getByTestId(testId)).toHaveTextContent(label)
      })
    },
  )

  it.each(chartValueProfileScenarios)(
    'renders chart value-profile matrix case $chartType $pointCount points $profile',
    ({ chartType, pointCount, items }) => {
      render(
        <WidgetRenderer
          widget={{
            id: `widget_chart_value_${chartType}_${pointCount}`,
            type: 'analyticChart',
            title: `图表值域矩阵-${chartType}`,
            chartType,
            items,
          }}
        />,
      )

      if (pointCount === 0) {
        expect(screen.getByText('暂无图表数据')).toBeInTheDocument()
        return
      }

      const testId = chartType === 'line' ? 'antv-line' : chartType === 'column' ? 'antv-column' : 'antv-pie'
      items.forEach((item) => {
        expect(screen.getByTestId(testId)).toHaveTextContent(item.label)
      })
    },
  )

  it.each(chartLabelProfileScenarios)(
    'renders chart label-profile matrix case $chartType $pointCount points $profile',
    ({ chartType, items }) => {
      render(
        <WidgetRenderer
          widget={{
            id: `widget_chart_label_${chartType}_${items.length}`,
            type: 'analyticChart',
            title: `图表标签矩阵-${chartType}`,
            chartType,
            items,
          }}
        />,
      )

      const testId = chartType === 'line' ? 'antv-line' : chartType === 'column' ? 'antv-column' : 'antv-pie'
      items.forEach((item) => {
        expect(screen.getByTestId(testId)).toHaveTextContent(item.label)
      })
    },
  )
})
