import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from './AppProviders'
import { AppShell } from './AppShell'
import { db } from '../db/appDb'
import { useCanvasStore } from '../store/canvasStore'
import { useConversationStore } from '../store/conversationStore'
import { usePersonalWorkbenchStore } from '../store/personalWorkbenchStore'
import { useWorkspaceStore } from '../store/workspaceStore'
import {
  BOARD_BLOCK_KIND,
  BOARD_DATA_SHAPE,
  BOARD_WIDGET_KIND,
  GRID_BLOCK_KIND,
  GRID_DATA_SHAPE,
  GRID_WIDGET_KIND,
  PRIMARY_DOMAIN,
  PRIMARY_TITLE_FIELD,
  PRIMARY_TEMPLATE,
  TIMELINE_BLOCK_KIND,
  TIMELINE_DATA_SHAPE,
  TIMELINE_WIDGET_KIND,
  type DataGridSlicePayload,
  type GanttSlicePayload,
  type KanbanSlicePayload,
  type QuerySchema,
  type WidgetSchema,
  type WorkspaceSession,
  type WorkbenchCatalogResponse,
} from '../shared/protocols'

vi.mock('../api/pmoApi', () => ({
  pmoApi: {
    queryBugs: vi.fn(),
    createBug: vi.fn(),
    revenueSummary: vi.fn(),
    relatedProjects: vi.fn(),
    knowledgeSearch: vi.fn(),
    queryTasks: vi.fn(),
    queryMilestones: vi.fn(),
    projectDashboard: vi.fn(),
    llmChat: vi.fn(),
    getWorkbenchCatalog: vi.fn(),
    queryWorkbench: vi.fn(),
    previewWorkbenchDelta: vi.fn(),
    executeWorkbenchDelta: vi.fn(),
  },
}))

import { pmoApi } from '../api/pmoApi'

const mockedApi = vi.mocked(pmoApi)

const clearDb = async () => {
  await db.transaction(
    'rw',
    [
      db.conversations,
      db.messages,
      db.workspaces,
      db.workspaceEvents,
      db.anchors,
      db.retrievalHits,
      db.traces,
      db.approvals,
      db.personalWorkbenches,
    ],
    async () => {
      await db.conversations.clear()
      await db.messages.clear()
      await db.workspaces.clear()
      await db.workspaceEvents.clear()
      await db.anchors.clear()
      await db.retrievalHits.clear()
      await db.traces.clear()
      await db.approvals.clear()
      await db.personalWorkbenches.clear()
    },
  )
}

const resetStores = () => {
  useConversationStore.setState({
    conversations: [],
    activeConversationId: undefined,
    messagesByConversation: {},
    tracesByConversation: {},
    pendingApprovalByConversation: {},
    gatewaySessionIdByConversation: {},
  })
  useWorkspaceStore.setState({
    workspacesByConversation: {},
  })
  usePersonalWorkbenchStore.setState({
    snapshots: [],
  })
  useCanvasStore.setState({
    uiByConversation: {},
  })
}

const buildCatalog = (
  blockType: string,
  rendererType: 'data-grid/v1' | 'gantt/v1' | 'kanban/v1',
  dataShape: string,
): WorkbenchCatalogResponse => ({
  entities: [{ topic: PRIMARY_DOMAIN, entity: PRIMARY_DOMAIN, blockTypes: [blockType] }],
  fields: [],
  renderers: [],
  commands: [],
  blocks: [
    {
      blockType,
      rendererType,
      dataShape,
      entity: PRIMARY_DOMAIN,
      supportedActions:
        rendererType === 'data-grid/v1'
          ? ['cell_edit_committed']
          : rendererType === 'gantt/v1'
            ? ['schedule_move_committed']
            : ['kanban_card_transitioned'],
      capabilities: { editable: true, requery: true },
    },
  ],
})

const buildQuerySchema = (
  rendererType: 'data-grid/v1' | 'gantt/v1' | 'kanban/v1',
  dataShape: string,
  id: string,
): QuerySchema => ({
  id,
  topic: PRIMARY_DOMAIN,
  entity: PRIMARY_DOMAIN,
  rendererType,
  dataShape,
  mode: 'record',
  fields:
    rendererType === 'data-grid/v1'
      ? [{ key: PRIMARY_TITLE_FIELD }]
      : rendererType === 'gantt/v1'
        ? [{ key: 'plannedStartDate' }, { key: 'plannedEndDate' }]
        : [{ key: 'status' }],
})

const buildGridPayload = (querySchemaId: string, title = '协议列表项'): DataGridSlicePayload => ({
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
    ],
  },
  data: {
    rows: [
      {
        id: 'row_grid_1',
        version: 3,
        values: { [PRIMARY_TITLE_FIELD]: title },
      },
    ],
  },
  capabilities: { editable: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId },
})

const buildReorderedGridPayload = (querySchemaId: string, title = '协议列表项', progress = 72): DataGridSlicePayload => ({
  rendererType: 'data-grid/v1',
  dataShape: GRID_DATA_SHAPE,
  schema: {
    columns: [
      {
        key: 'requirement.progress',
        label: '进度',
        valueType: 'integer',
        editable: true,
        editor: { type: 'text' },
      },
      {
        key: PRIMARY_TITLE_FIELD,
        label: '名称',
        valueType: 'string',
        editable: true,
        editor: { type: 'text' },
      },
    ],
  },
  data: {
    rows: [
      {
        id: 'row_grid_2',
        version: 8,
        values: { 'requirement.progress': progress, [PRIMARY_TITLE_FIELD]: title },
      },
    ],
  },
  capabilities: { editable: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId },
})

const buildStatusGridPayload = (querySchemaId: string, status = 'planned'): DataGridSlicePayload => ({
  rendererType: 'data-grid/v1',
  dataShape: GRID_DATA_SHAPE,
  schema: {
    columns: [
      {
        key: 'requirement.status',
        label: '状态',
        valueType: 'enum',
        editable: true,
        editor: {
          type: 'select',
          options: [
            { label: '规划中', value: 'planned' },
            { label: '进行中', value: 'in_progress' },
            { label: '已完成', value: 'done' },
          ],
        },
      },
      {
        key: PRIMARY_TITLE_FIELD,
        label: '名称',
        valueType: 'string',
        editable: true,
        editor: { type: 'text' },
      },
    ],
  },
  data: {
    rows: [
      {
        id: 'row_grid_status',
        version: 10,
        values: {
          'requirement.status': status,
          [PRIMARY_TITLE_FIELD]: '状态矩阵记录',
        },
      },
    ],
  },
  capabilities: { editable: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId },
})

const buildDateGridPayload = (querySchemaId: string, plannedStartDate = '2026-06-01'): DataGridSlicePayload => ({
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
        key: 'requirement.plannedStartDate',
        label: '开始日期',
        valueType: 'date',
        editable: true,
        editor: { type: 'text' },
      },
    ],
  },
  data: {
    rows: [
      {
        id: 'row_grid_date',
        version: 12,
        values: {
          [PRIMARY_TITLE_FIELD]: '日期矩阵记录',
          'requirement.plannedStartDate': plannedStartDate,
        },
      },
    ],
  },
  capabilities: { editable: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId },
})

const buildMultiRowGridPayload = (querySchemaId: string): DataGridSlicePayload => ({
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
        key: 'requirement.progress',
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
        id: 'row_grid_multi_1',
        version: 20,
        values: { [PRIMARY_TITLE_FIELD]: '多行记录一', 'requirement.progress': 10 },
      },
      {
        id: 'row_grid_multi_2',
        version: 21,
        values: { [PRIMARY_TITLE_FIELD]: '多行记录二', 'requirement.progress': 40 },
      },
    ],
  },
  capabilities: { editable: true },
  meta: { entity: PRIMARY_DOMAIN, querySchemaId },
})

const buildTimelinePayload = (querySchemaId: string, startDate = '2026-06-01'): GanttSlicePayload => ({
  rendererType: 'gantt/v1',
  dataShape: TIMELINE_DATA_SHAPE,
  schema: { fields: ['title', 'plannedStartDate', 'plannedEndDate'] },
  data: {
    items: [
      {
        id: 'row_timeline_1',
        version: 4,
        title: '协议时间项',
        startDate,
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
  meta: { entity: PRIMARY_DOMAIN, querySchemaId },
})

const buildBoardPayload = (querySchemaId: string, lane = 'planned'): KanbanSlicePayload => ({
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
        lane,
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
  meta: { entity: PRIMARY_DOMAIN, querySchemaId },
})

const interactionMatrixCases = [
  {
    name: 'text-first-single',
    widgetId: 'widget_grid_text_first_single',
    payload: buildGridPayload('qs_matrix_text_first_single', '原始标题'),
    queryFields: [{ key: PRIMARY_TITLE_FIELD }],
    targetLabel: `${PRIMARY_TITLE_FIELD}-row_grid_1`,
    nextValue: '标题已更新',
    expectedChanges: { title: '标题已更新' },
    rowId: 'row_grid_1',
    rowVersion: 3,
    refreshMode: 'requery' as const,
  },
  {
    name: 'integer-first-single',
    widgetId: 'widget_grid_integer_first_single',
    payload: buildReorderedGridPayload('qs_matrix_integer_first_single', '原始标题', 72),
    queryFields: [{ key: 'requirement.progress' }, { key: PRIMARY_TITLE_FIELD }],
    targetLabel: 'requirement.progress-row_grid_2',
    nextValue: '95',
    expectedChanges: { progress: '95' },
    rowId: 'row_grid_2',
    rowVersion: 8,
    refreshMode: 'requery' as const,
  },
  {
    name: 'date-last-single-replace-slice',
    widgetId: 'widget_grid_date_last_single',
    payload: buildDateGridPayload('qs_matrix_date_last_single', '2026-06-01'),
    queryFields: [{ key: PRIMARY_TITLE_FIELD }, { key: 'requirement.plannedStartDate' }],
    targetLabel: 'requirement.plannedStartDate-row_grid_date',
    nextValue: '2026-06-11',
    expectedChanges: { plannedStartDate: '2026-06-11' },
    rowId: 'row_grid_date',
    rowVersion: 12,
    refreshMode: 'replace_slice' as const,
    nextPayload: buildDateGridPayload('qs_matrix_date_last_single_next', '2026-06-11'),
  },
  {
    name: 'text-middle-multirow-replace-slice',
    widgetId: 'widget_grid_text_middle_multi',
    payload: buildMultiRowGridPayload('qs_matrix_text_middle_multi'),
    queryFields: [{ key: PRIMARY_TITLE_FIELD }, { key: 'requirement.progress' }],
    targetLabel: `${PRIMARY_TITLE_FIELD}-row_grid_multi_2`,
    nextValue: '多行记录二已更新',
    expectedChanges: { title: '多行记录二已更新' },
    rowId: 'row_grid_multi_2',
    rowVersion: 21,
    refreshMode: 'replace_slice' as const,
    nextPayload: {
      ...buildMultiRowGridPayload('qs_matrix_text_middle_multi_next'),
      data: {
        rows: [
          {
            id: 'row_grid_multi_1',
            version: 20,
            values: { [PRIMARY_TITLE_FIELD]: '多行记录一', 'requirement.progress': 10 },
          },
          {
            id: 'row_grid_multi_2',
            version: 22,
            values: { [PRIMARY_TITLE_FIELD]: '多行记录二已更新', 'requirement.progress': 40 },
          },
        ],
      },
    },
  },
]

const failureMatrixCases = [
  {
    name: 'grid preview rejection',
    widget: {
      id: 'widget_grid_failure',
      type: GRID_WIDGET_KIND,
      title: '列表失败',
      items: [],
      protocol: {
        blockType: GRID_BLOCK_KIND,
        rendererType: 'data-grid/v1',
        dataShape: GRID_DATA_SHAPE,
        querySchemaId: 'qs_grid_failure',
        slicePayload: buildGridPayload('qs_grid_failure'),
      },
      legacy: {
        querySchema: buildQuerySchema('data-grid/v1', GRID_DATA_SHAPE, 'qs_grid_failure'),
      },
    } satisfies WidgetSchema,
    catalog: buildCatalog(GRID_BLOCK_KIND, 'data-grid/v1', GRID_DATA_SHAPE),
    act: async () => {
      fireEvent.change(await screen.findByLabelText(`${PRIMARY_TITLE_FIELD}-row_grid_1`), {
        target: { value: '失败更新标题' },
      })
    },
    failureStage: 'preview' as const,
  },
  {
    name: 'timeline execute conflict',
    widget: {
      id: 'widget_timeline_failure',
      type: TIMELINE_WIDGET_KIND,
      title: '甘特失败',
      items: [],
      protocol: {
        blockType: TIMELINE_BLOCK_KIND,
        rendererType: 'gantt/v1',
        dataShape: TIMELINE_DATA_SHAPE,
        querySchemaId: 'qs_timeline_failure',
        slicePayload: buildTimelinePayload('qs_timeline_failure'),
      },
      legacy: {
        querySchema: buildQuerySchema('gantt/v1', TIMELINE_DATA_SHAPE, 'qs_timeline_failure'),
      },
    } satisfies WidgetSchema,
    catalog: buildCatalog(TIMELINE_BLOCK_KIND, 'gantt/v1', TIMELINE_DATA_SHAPE),
    act: async () => {
      const dateInputs = await screen.findAllByDisplayValue(/2026-06-/)
      fireEvent.change(dateInputs[0]!, { target: { value: '2026-06-06' } })
      fireEvent.blur(dateInputs[0]!)
    },
    failureStage: 'execute' as const,
  },
  {
    name: 'board stale replay conflict',
    widget: {
      id: 'widget_board_failure',
      type: BOARD_WIDGET_KIND,
      title: '看板失败',
      items: [],
      protocol: {
        blockType: BOARD_BLOCK_KIND,
        rendererType: 'kanban/v1',
        dataShape: BOARD_DATA_SHAPE,
        querySchemaId: 'qs_board_failure',
        slicePayload: buildBoardPayload('qs_board_failure'),
      },
      legacy: {
        querySchema: buildQuerySchema('kanban/v1', BOARD_DATA_SHAPE, 'qs_board_failure'),
      },
    } satisfies WidgetSchema,
    catalog: buildCatalog(BOARD_BLOCK_KIND, 'kanban/v1', BOARD_DATA_SHAPE),
    act: async () => {
      const user = userEvent.setup()
      const selectTrigger = screen.getByRole('combobox')
      fireEvent.mouseDown(selectTrigger.parentElement ?? selectTrigger)
      await user.click(await screen.findByTitle('进行中'))
    },
    failureStage: 'execute' as const,
  },
]

const buildWorkspace = (widget: WidgetSchema): WorkspaceSession => ({
  id: 'workspace_primary',
  conversationId: 'conversation_primary',
  domain: PRIMARY_DOMAIN,
  topicKey: 'primary.pool.active',
  title: '主工作台',
  template: PRIMARY_TEMPLATE,
  status: 'active',
  meta: {},
  createdAt: '2026-05-27T00:00:00.000Z',
  updatedAt: '2026-05-27T00:00:00.000Z',
  widgetsByRegion: {
    summary: [],
    main: [widget],
    secondary: [],
    activity: [],
  },
})

const seedOpenWorkspace = async (workspace: WorkspaceSession) => {
  await db.conversations.put({
    id: workspace.conversationId,
    title: '协议工作台',
    createdAt: '2026-05-27T00:00:00.000Z',
  })
  await db.workspaces.put(workspace)
  useCanvasStore.setState({
    uiByConversation: {
      [workspace.conversationId]: {
        stage: 'workbench_open',
        historyCollapsed: false,
        stagedRendersByMessageId: {},
      },
    },
  })
}

describe('AppShell protocol widget actions', () => {
  beforeEach(async () => {
    vi.stubGlobal('alert', vi.fn())
    await clearDb()
    resetStores()
    vi.clearAllMocks()
  })

  it('sends preview, execute, and requery requests for protocol grid edits', async () => {
    const widget: WidgetSchema = {
      id: 'widget_grid_main',
      type: GRID_WIDGET_KIND,
      title: '列表',
      items: [],
      protocol: {
        blockType: GRID_BLOCK_KIND,
        rendererType: 'data-grid/v1',
        dataShape: GRID_DATA_SHAPE,
        querySchemaId: 'qs_grid',
        slicePayload: buildGridPayload('qs_grid'),
      },
      legacy: {
        querySchema: buildQuerySchema('data-grid/v1', GRID_DATA_SHAPE, 'qs_grid'),
      },
    }
    await seedOpenWorkspace(buildWorkspace(widget))

    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog(GRID_BLOCK_KIND, 'data-grid/v1', GRID_DATA_SHAPE))
    mockedApi.previewWorkbenchDelta.mockResolvedValue({
      previewToken: 'preview_grid',
      commandPreview: { title: '更新字段', summary: '更新列表字段' },
      affectedVersions: { row_grid_1: 3 },
      requiresApproval: false,
    })
    mockedApi.executeWorkbenchDelta.mockResolvedValue({
      commandPreview: { title: '更新字段', summary: '更新列表字段' },
      refreshPolicy: {
        mode: 'requery',
        workspaceId: 'workspace_primary',
        widgetId: 'widget_grid_main',
        querySchemaId: 'qs_grid_next',
      },
      affectedVersions: { row_grid_1: 4 },
    })
    mockedApi.queryWorkbench.mockResolvedValue(buildGridPayload('qs_grid_next', '更新后的协议列表项'))

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_primary" />
      </AppProviders>,
    )

    await screen.findByTestId('workspace-canvas')
    fireEvent.change(await screen.findByLabelText(`${PRIMARY_TITLE_FIELD}-row_grid_1`), {
      target: { value: '更新后的协议列表项' },
    })

    await waitFor(() => {
      expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
    })

    expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledWith({
      delta: expect.objectContaining({
        deltaType: 'update_fields',
        entity: PRIMARY_DOMAIN,
        target: { ids: ['row_grid_1'] },
        changes: { title: '更新后的协议列表项' },
        concurrency: {
          targetVersions: { row_grid_1: 3 },
          policy: 'reject_on_conflict',
        },
        context: expect.objectContaining({
          rendererType: 'data-grid/v1',
          dataShape: GRID_DATA_SHAPE,
          widgetId: 'widget_grid_main',
          querySchemaId: 'qs_grid',
        }),
      }),
    })
    expect(mockedApi.executeWorkbenchDelta).toHaveBeenCalledWith(
      expect.objectContaining({
        delta: expect.any(Object),
        previewToken: 'preview_grid',
        idempotencyKey: expect.stringMatching(/^widget_grid_main:row_grid_1:/),
      }),
    )
    expect(mockedApi.queryWorkbench).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'qs_grid_next',
        rendererType: 'data-grid/v1',
        dataShape: GRID_DATA_SHAPE,
      }),
    )
  })

  it('keeps protocol request fields correct when the visible grid schema is reordered', async () => {
    const widget: WidgetSchema = {
      id: 'widget_grid_matrix',
      type: GRID_WIDGET_KIND,
      title: '列表矩阵',
      items: [],
      protocol: {
        blockType: GRID_BLOCK_KIND,
        rendererType: 'data-grid/v1',
        dataShape: GRID_DATA_SHAPE,
        querySchemaId: 'qs_grid_matrix',
        slicePayload: buildReorderedGridPayload('qs_grid_matrix', '原始标题', 72),
      },
      legacy: {
        querySchema: {
          ...buildQuerySchema('data-grid/v1', GRID_DATA_SHAPE, 'qs_grid_matrix'),
          fields: [{ key: 'requirement.progress' }, { key: PRIMARY_TITLE_FIELD }],
        },
      },
    }
    await seedOpenWorkspace(buildWorkspace(widget))

    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog(GRID_BLOCK_KIND, 'data-grid/v1', GRID_DATA_SHAPE))
    mockedApi.previewWorkbenchDelta.mockResolvedValue({
      previewToken: 'preview_grid_matrix',
      commandPreview: { title: '更新字段', summary: '更新矩阵字段' },
      affectedVersions: { row_grid_2: 8 },
      requiresApproval: false,
    })
    mockedApi.executeWorkbenchDelta.mockResolvedValue({
      commandPreview: { title: '更新字段', summary: '更新矩阵字段' },
      refreshPolicy: {
        mode: 'requery',
        workspaceId: 'workspace_primary',
        widgetId: 'widget_grid_matrix',
        querySchemaId: 'qs_grid_matrix_next',
      },
      affectedVersions: { row_grid_2: 9 },
    })
    mockedApi.queryWorkbench.mockResolvedValue(buildReorderedGridPayload('qs_grid_matrix_next', '原始标题', 95))

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_primary" />
      </AppProviders>,
    )

    await screen.findByTestId('workspace-canvas')
    fireEvent.change(await screen.findByLabelText('requirement.progress-row_grid_2'), {
      target: { value: '95' },
    })

    await waitFor(() => {
      expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
    })

    expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledWith({
      delta: expect.objectContaining({
        deltaType: 'update_fields',
        entity: PRIMARY_DOMAIN,
        target: { ids: ['row_grid_2'] },
        changes: { progress: '95' },
        concurrency: {
          targetVersions: { row_grid_2: 8 },
          policy: 'reject_on_conflict',
        },
        context: expect.objectContaining({
          rendererType: 'data-grid/v1',
          dataShape: GRID_DATA_SHAPE,
          widgetId: 'widget_grid_matrix',
          querySchemaId: 'qs_grid_matrix',
        }),
      }),
    })
    expect(mockedApi.executeWorkbenchDelta).toHaveBeenCalledWith(
      expect.objectContaining({
        previewToken: 'preview_grid_matrix',
        idempotencyKey: expect.stringMatching(/^widget_grid_matrix:row_grid_2:/),
      }),
    )
    expect(mockedApi.queryWorkbench).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'qs_grid_matrix_next',
        fields: [{ key: 'requirement.progress' }, { key: PRIMARY_TITLE_FIELD }],
      }),
    )
  })

  it('keeps protocol request fields correct for select-backed grid edits', async () => {
    const user = userEvent.setup()
    const widget: WidgetSchema = {
      id: 'widget_grid_status',
      type: GRID_WIDGET_KIND,
      title: '状态矩阵',
      items: [],
      protocol: {
        blockType: GRID_BLOCK_KIND,
        rendererType: 'data-grid/v1',
        dataShape: GRID_DATA_SHAPE,
        querySchemaId: 'qs_grid_status',
        slicePayload: buildStatusGridPayload('qs_grid_status'),
      },
      legacy: {
        querySchema: {
          ...buildQuerySchema('data-grid/v1', GRID_DATA_SHAPE, 'qs_grid_status'),
          fields: [{ key: 'requirement.status' }, { key: PRIMARY_TITLE_FIELD }],
        },
      },
    }
    await seedOpenWorkspace(buildWorkspace(widget))

    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog(GRID_BLOCK_KIND, 'data-grid/v1', GRID_DATA_SHAPE))
    mockedApi.previewWorkbenchDelta.mockResolvedValue({
      previewToken: 'preview_grid_status',
      commandPreview: { title: '更新状态', summary: '更新枚举字段' },
      affectedVersions: { row_grid_status: 10 },
      requiresApproval: false,
    })
    mockedApi.executeWorkbenchDelta.mockResolvedValue({
      commandPreview: { title: '更新状态', summary: '更新枚举字段' },
      refreshPolicy: {
        mode: 'requery',
        workspaceId: 'workspace_primary',
        widgetId: 'widget_grid_status',
        querySchemaId: 'qs_grid_status_next',
      },
      affectedVersions: { row_grid_status: 11 },
    })
    mockedApi.queryWorkbench.mockResolvedValue(buildStatusGridPayload('qs_grid_status_next', 'done'))

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_primary" />
      </AppProviders>,
    )

    await screen.findByTestId('workspace-canvas')
    const trigger = screen.getByRole('combobox')
    fireEvent.mouseDown(trigger.parentElement ?? trigger)
    await user.click(await screen.findByTitle('已完成'))

    await waitFor(() => {
      expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
    })

    expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledWith({
      delta: expect.objectContaining({
        deltaType: 'update_fields',
        entity: PRIMARY_DOMAIN,
        target: { ids: ['row_grid_status'] },
        changes: { status: 'done' },
        concurrency: {
          targetVersions: { row_grid_status: 10 },
          policy: 'reject_on_conflict',
        },
        context: expect.objectContaining({
          widgetId: 'widget_grid_status',
          querySchemaId: 'qs_grid_status',
        }),
      }),
    })
    expect(mockedApi.executeWorkbenchDelta).toHaveBeenCalledWith(
      expect.objectContaining({
        previewToken: 'preview_grid_status',
        idempotencyKey: expect.stringMatching(/^widget_grid_status:row_grid_status:/),
      }),
    )
    expect(mockedApi.queryWorkbench).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'qs_grid_status_next',
        fields: [{ key: 'requirement.status' }, { key: PRIMARY_TITLE_FIELD }],
      }),
    )
  })

  it('applies replace-slice refresh directly for select-backed grid edits', async () => {
    const user = userEvent.setup()
    const widget: WidgetSchema = {
      id: 'widget_grid_status_replace',
      type: GRID_WIDGET_KIND,
      title: '状态矩阵替换',
      items: [],
      protocol: {
        blockType: GRID_BLOCK_KIND,
        rendererType: 'data-grid/v1',
        dataShape: GRID_DATA_SHAPE,
        querySchemaId: 'qs_grid_status_replace',
        slicePayload: buildStatusGridPayload('qs_grid_status_replace'),
      },
      legacy: {
        querySchema: {
          ...buildQuerySchema('data-grid/v1', GRID_DATA_SHAPE, 'qs_grid_status_replace'),
          fields: [{ key: 'requirement.status' }, { key: PRIMARY_TITLE_FIELD }],
        },
      },
    }
    await seedOpenWorkspace(buildWorkspace(widget))

    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog(GRID_BLOCK_KIND, 'data-grid/v1', GRID_DATA_SHAPE))
    mockedApi.previewWorkbenchDelta.mockResolvedValue({
      previewToken: 'preview_grid_status_replace',
      commandPreview: { title: '更新状态', summary: '替换切片' },
      affectedVersions: { row_grid_status: 10 },
      requiresApproval: false,
    })
    mockedApi.executeWorkbenchDelta.mockResolvedValue({
      commandPreview: { title: '更新状态', summary: '替换切片' },
      refreshPolicy: {
        mode: 'replace_slice',
        workspaceId: 'workspace_primary',
        widgetId: 'widget_grid_status_replace',
        querySchemaId: 'qs_grid_status_replace_next',
        slicePayload: buildStatusGridPayload('qs_grid_status_replace_next', 'done'),
      },
      affectedVersions: { row_grid_status: 11 },
    })

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_primary" />
      </AppProviders>,
    )

    await screen.findByTestId('workspace-canvas')
    const trigger = screen.getByRole('combobox')
    fireEvent.mouseDown(trigger.parentElement ?? trigger)
    await user.click(await screen.findByTitle('已完成'))

    await waitFor(() => {
      expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
    })

    expect(mockedApi.executeWorkbenchDelta).toHaveBeenCalledTimes(1)
    expect(mockedApi.queryWorkbench).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.getAllByText('已完成').length).toBeGreaterThanOrEqual(1)
    })
  })

  it.each(interactionMatrixCases)(
    'keeps protocol request fields correct for generated grid interaction case $name',
    async ({
      widgetId,
      payload,
      queryFields,
      targetLabel,
      nextValue,
      expectedChanges,
      rowId,
      rowVersion,
      refreshMode,
      nextPayload,
    }) => {
      const querySchemaId = String(payload.meta?.querySchemaId)
      const nextQuerySchemaId = `${querySchemaId}_next`
      const widget: WidgetSchema = {
        id: widgetId,
        type: GRID_WIDGET_KIND,
        title: `矩阵-${widgetId}`,
        items: [],
        protocol: {
          blockType: GRID_BLOCK_KIND,
          rendererType: 'data-grid/v1',
          dataShape: GRID_DATA_SHAPE,
          querySchemaId,
          slicePayload: payload,
        },
        legacy: {
          querySchema: {
            ...buildQuerySchema('data-grid/v1', GRID_DATA_SHAPE, querySchemaId),
            fields: queryFields,
          },
        },
      }
      await seedOpenWorkspace(buildWorkspace(widget))

      mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog(GRID_BLOCK_KIND, 'data-grid/v1', GRID_DATA_SHAPE))
      mockedApi.previewWorkbenchDelta.mockResolvedValue({
        previewToken: `preview_${widgetId}`,
        commandPreview: { title: '更新字段', summary: `更新 ${widgetId}` },
        affectedVersions: { [rowId]: rowVersion },
        requiresApproval: false,
      })
      mockedApi.executeWorkbenchDelta.mockResolvedValue({
        commandPreview: { title: '更新字段', summary: `更新 ${widgetId}` },
        refreshPolicy:
          refreshMode === 'replace_slice'
            ? {
                mode: 'replace_slice',
                workspaceId: 'workspace_primary',
                widgetId,
                querySchemaId: nextQuerySchemaId,
                slicePayload: nextPayload ?? payload,
              }
            : {
                mode: 'requery',
                workspaceId: 'workspace_primary',
                widgetId,
                querySchemaId: nextQuerySchemaId,
              },
        affectedVersions: { [rowId]: rowVersion + 1 },
      })
      mockedApi.queryWorkbench.mockResolvedValue(nextPayload ?? {
        ...payload,
        meta: { ...payload.meta, querySchemaId: nextQuerySchemaId },
      })

      render(
        <AppProviders>
          <AppShell routeConversationId="conversation_primary" />
        </AppProviders>,
      )

      await screen.findByTestId('workspace-canvas')
      fireEvent.change(await screen.findByLabelText(targetLabel), { target: { value: nextValue } })

      await waitFor(() => {
        expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
      })

      expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledWith({
        delta: expect.objectContaining({
          deltaType: 'update_fields',
          entity: PRIMARY_DOMAIN,
          target: { ids: [rowId] },
          changes: expectedChanges,
          concurrency: {
            targetVersions: { [rowId]: rowVersion },
            policy: 'reject_on_conflict',
          },
          context: expect.objectContaining({
            widgetId,
            querySchemaId,
          }),
        }),
      })
      expect(mockedApi.executeWorkbenchDelta).toHaveBeenCalledWith(
        expect.objectContaining({
          previewToken: `preview_${widgetId}`,
          idempotencyKey: expect.stringMatching(new RegExp(`^${widgetId}:${rowId}:`)),
        }),
      )
      if (refreshMode === 'replace_slice') {
        expect(mockedApi.queryWorkbench).not.toHaveBeenCalled()
      } else {
        expect(mockedApi.queryWorkbench).toHaveBeenCalledWith(
          expect.objectContaining({
            id: nextQuerySchemaId,
            fields: queryFields,
          }),
        )
      }
    },
  )

  it('sends preview, execute, and requery requests for timeline edits', async () => {
    const widget: WidgetSchema = {
      id: 'widget_timeline_main',
      type: TIMELINE_WIDGET_KIND,
      title: '甘特图',
      items: [],
      protocol: {
        blockType: TIMELINE_BLOCK_KIND,
        rendererType: 'gantt/v1',
        dataShape: TIMELINE_DATA_SHAPE,
        querySchemaId: 'qs_timeline',
        slicePayload: buildTimelinePayload('qs_timeline'),
      },
      legacy: {
        querySchema: buildQuerySchema('gantt/v1', TIMELINE_DATA_SHAPE, 'qs_timeline'),
      },
    }
    await seedOpenWorkspace(buildWorkspace(widget))

    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog(TIMELINE_BLOCK_KIND, 'gantt/v1', TIMELINE_DATA_SHAPE))
    mockedApi.previewWorkbenchDelta.mockResolvedValue({
      previewToken: 'preview_timeline',
      commandPreview: { title: '移动排期', summary: '更新开始和结束日期' },
      affectedVersions: { row_timeline_1: 4 },
      requiresApproval: false,
    })
    mockedApi.executeWorkbenchDelta.mockResolvedValue({
      commandPreview: { title: '移动排期', summary: '更新开始和结束日期' },
      refreshPolicy: {
        mode: 'requery',
        workspaceId: 'workspace_primary',
        widgetId: 'widget_timeline_main',
        querySchemaId: 'qs_timeline_next',
      },
      affectedVersions: { row_timeline_1: 5 },
    })
    mockedApi.queryWorkbench.mockResolvedValue(buildTimelinePayload('qs_timeline_next', '2026-06-03'))

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_primary" />
      </AppProviders>,
    )

    await screen.findByTestId('workspace-canvas')
    const dateInputs = await screen.findAllByDisplayValue(/2026-06-/)
    fireEvent.change(dateInputs[0]!, { target: { value: '2026-06-03' } })
    fireEvent.blur(dateInputs[0]!)

    await waitFor(() => {
      expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
    })

    expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledWith({
      delta: expect.objectContaining({
        deltaType: 'move_schedule',
        target: { ids: ['row_timeline_1'] },
        changes: {
          plannedStartDate: '2026-06-03',
          plannedEndDate: '2026-06-08',
        },
        concurrency: {
          targetVersions: { row_timeline_1: 4 },
          policy: 'reject_on_conflict',
        },
      }),
    })
    expect(mockedApi.queryWorkbench).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'qs_timeline_next',
        rendererType: 'gantt/v1',
        dataShape: TIMELINE_DATA_SHAPE,
      }),
    )
  })

  it('applies replace-slice refresh directly for timeline edits', async () => {
    const widget: WidgetSchema = {
      id: 'widget_timeline_replace',
      type: TIMELINE_WIDGET_KIND,
      title: '甘特图替换',
      items: [],
      protocol: {
        blockType: TIMELINE_BLOCK_KIND,
        rendererType: 'gantt/v1',
        dataShape: TIMELINE_DATA_SHAPE,
        querySchemaId: 'qs_timeline_replace',
        slicePayload: buildTimelinePayload('qs_timeline_replace'),
      },
      legacy: {
        querySchema: buildQuerySchema('gantt/v1', TIMELINE_DATA_SHAPE, 'qs_timeline_replace'),
      },
    }
    await seedOpenWorkspace(buildWorkspace(widget))

    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog(TIMELINE_BLOCK_KIND, 'gantt/v1', TIMELINE_DATA_SHAPE))
    mockedApi.previewWorkbenchDelta.mockResolvedValue({
      previewToken: 'preview_timeline_replace',
      commandPreview: { title: '移动排期', summary: '替换切片' },
      affectedVersions: { row_timeline_1: 4 },
      requiresApproval: false,
    })
    mockedApi.executeWorkbenchDelta.mockResolvedValue({
      commandPreview: { title: '移动排期', summary: '替换切片' },
      refreshPolicy: {
        mode: 'replace_slice',
        workspaceId: 'workspace_primary',
        widgetId: 'widget_timeline_replace',
        querySchemaId: 'qs_timeline_replace_next',
        slicePayload: buildTimelinePayload('qs_timeline_replace_next', '2026-06-04'),
      },
      affectedVersions: { row_timeline_1: 5 },
    })

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_primary" />
      </AppProviders>,
    )

    await screen.findByTestId('workspace-canvas')
    const dateInputs = await screen.findAllByDisplayValue(/2026-06-/)
    fireEvent.change(dateInputs[0]!, { target: { value: '2026-06-04' } })
    fireEvent.blur(dateInputs[0]!)

    await waitFor(() => {
      expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
    })

    expect(mockedApi.executeWorkbenchDelta).toHaveBeenCalledTimes(1)
    expect(mockedApi.queryWorkbench).not.toHaveBeenCalled()
    expect(await screen.findByDisplayValue('2026-06-04')).toBeInTheDocument()
  })

  it('sends preview, execute, and requery requests for board lane changes', async () => {
    const user = userEvent.setup()
    const widget: WidgetSchema = {
      id: 'widget_board_main',
      type: BOARD_WIDGET_KIND,
      title: '看板',
      items: [],
      protocol: {
        blockType: BOARD_BLOCK_KIND,
        rendererType: 'kanban/v1',
        dataShape: BOARD_DATA_SHAPE,
        querySchemaId: 'qs_board',
        slicePayload: buildBoardPayload('qs_board'),
      },
      legacy: {
        querySchema: buildQuerySchema('kanban/v1', BOARD_DATA_SHAPE, 'qs_board'),
      },
    }
    await seedOpenWorkspace(buildWorkspace(widget))

    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog(BOARD_BLOCK_KIND, 'kanban/v1', BOARD_DATA_SHAPE))
    mockedApi.previewWorkbenchDelta.mockResolvedValue({
      previewToken: 'preview_board',
      commandPreview: { title: '流转状态', summary: '更新卡片状态' },
      affectedVersions: { row_board_1: 5 },
      requiresApproval: false,
    })
    mockedApi.executeWorkbenchDelta.mockResolvedValue({
      commandPreview: { title: '流转状态', summary: '更新卡片状态' },
      refreshPolicy: {
        mode: 'requery',
        workspaceId: 'workspace_primary',
        widgetId: 'widget_board_main',
        querySchemaId: 'qs_board_next',
      },
      affectedVersions: { row_board_1: 6 },
    })
    mockedApi.queryWorkbench.mockResolvedValue(buildBoardPayload('qs_board_next', 'in_progress'))

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_primary" />
      </AppProviders>,
    )

    await screen.findByTestId('workspace-canvas')
    const selectTrigger = screen.getByRole('combobox')
    fireEvent.mouseDown(selectTrigger.parentElement ?? selectTrigger)
    await user.click(await screen.findByTitle('进行中'))

    await waitFor(() => {
      expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
    })

    expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledWith({
      delta: expect.objectContaining({
        deltaType: 'transition_status',
        target: { ids: ['row_board_1'] },
        changes: { status: 'in_progress' },
        concurrency: {
          targetVersions: { row_board_1: 5 },
          policy: 'reject_on_conflict',
        },
      }),
    })
    expect(mockedApi.queryWorkbench).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'qs_board_next',
        rendererType: 'kanban/v1',
        dataShape: BOARD_DATA_SHAPE,
      }),
    )
  })

  it('applies replace-slice refresh directly for board lane changes', async () => {
    const user = userEvent.setup()
    const widget: WidgetSchema = {
      id: 'widget_board_replace',
      type: BOARD_WIDGET_KIND,
      title: '看板替换',
      items: [],
      protocol: {
        blockType: BOARD_BLOCK_KIND,
        rendererType: 'kanban/v1',
        dataShape: BOARD_DATA_SHAPE,
        querySchemaId: 'qs_board_replace',
        slicePayload: buildBoardPayload('qs_board_replace'),
      },
      legacy: {
        querySchema: buildQuerySchema('kanban/v1', BOARD_DATA_SHAPE, 'qs_board_replace'),
      },
    }
    await seedOpenWorkspace(buildWorkspace(widget))

    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog(BOARD_BLOCK_KIND, 'kanban/v1', BOARD_DATA_SHAPE))
    mockedApi.previewWorkbenchDelta.mockResolvedValue({
      previewToken: 'preview_board_replace',
      commandPreview: { title: '流转状态', summary: '替换切片' },
      affectedVersions: { row_board_1: 5 },
      requiresApproval: false,
    })
    mockedApi.executeWorkbenchDelta.mockResolvedValue({
      commandPreview: { title: '流转状态', summary: '替换切片' },
      refreshPolicy: {
        mode: 'replace_slice',
        workspaceId: 'workspace_primary',
        widgetId: 'widget_board_replace',
        querySchemaId: 'qs_board_replace_next',
        slicePayload: buildBoardPayload('qs_board_replace_next', 'in_progress'),
      },
      affectedVersions: { row_board_1: 6 },
    })

    render(
      <AppProviders>
        <AppShell routeConversationId="conversation_primary" />
      </AppProviders>,
    )

    await screen.findByTestId('workspace-canvas')
    const selectTrigger = screen.getByRole('combobox')
    fireEvent.mouseDown(selectTrigger.parentElement ?? selectTrigger)
    await user.click(await screen.findByTitle('进行中'))

    await waitFor(() => {
      expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
    })

    expect(mockedApi.executeWorkbenchDelta).toHaveBeenCalledTimes(1)
    expect(mockedApi.queryWorkbench).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.getAllByText('进行中').length).toBeGreaterThanOrEqual(1)
    })
  })

  it.each(failureMatrixCases)(
    'keeps slice stable and avoids follow-up refreshes for $name',
    async ({ widget, catalog, act, failureStage }) => {
      await seedOpenWorkspace(buildWorkspace(widget))

      mockedApi.getWorkbenchCatalog.mockResolvedValue(catalog)
      mockedApi.previewWorkbenchDelta.mockResolvedValue({
        previewToken: `preview_${widget.id}`,
        commandPreview: { title: '失败路径', summary: widget.id },
        affectedVersions: {},
        requiresApproval: false,
      })
      mockedApi.executeWorkbenchDelta.mockResolvedValue({
        commandPreview: { title: '失败路径', summary: widget.id },
        refreshPolicy: {
          mode: 'requery',
          workspaceId: 'workspace_primary',
          widgetId: widget.id,
          querySchemaId: `${widget.protocol?.querySchemaId}_next`,
        },
        affectedVersions: {},
      })

      if (failureStage === 'preview') {
        mockedApi.previewWorkbenchDelta.mockRejectedValueOnce(new Error('preview rejected'))
      } else {
        mockedApi.executeWorkbenchDelta.mockRejectedValueOnce(new Error('version conflict'))
      }

      render(
        <AppProviders>
          <AppShell routeConversationId="conversation_primary" />
        </AppProviders>,
      )

      await screen.findByTestId('workspace-canvas')
      await act()

      await waitFor(() => {
        expect(mockedApi.previewWorkbenchDelta).toHaveBeenCalledTimes(1)
      })

      if (failureStage === 'preview') {
        expect(mockedApi.executeWorkbenchDelta).not.toHaveBeenCalled()
      } else {
        await waitFor(() => {
          expect(mockedApi.executeWorkbenchDelta).toHaveBeenCalledTimes(1)
        })
      }
      expect(mockedApi.queryWorkbench).not.toHaveBeenCalled()

      const nextWorkspace = useWorkspaceStore.getState().getActiveWorkspace('conversation_primary')
      const nextWidget = nextWorkspace?.widgetsByRegion.main[0]
      expect(nextWidget?.protocol?.querySchemaId).toBe(widget.protocol?.querySchemaId)
      expect(nextWidget?.protocol?.slicePayload).toEqual(widget.protocol?.slicePayload)
    },
  )
})
