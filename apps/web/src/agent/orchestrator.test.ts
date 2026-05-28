import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  GRID_BLOCK_KIND,
  GRID_DATA_SHAPE,
  PRIMARY_DOMAIN,
  PRIMARY_OWNER_EMAIL_FIELD,
  TASK_GRID_DATA_SHAPE,
  MILESTONE_GRID_DATA_SHAPE,
  RISK_GRID_DATA_SHAPE,
  ISSUE_GRID_DATA_SHAPE,
  PROTOCOL_GRID_WIDGET_KIND,
  type QuerySchema,
  type SlicePayload,
  type WorkbenchCatalogResponse,
} from '../shared/protocols'
import { runOrchestrator } from './orchestrator'

vi.mock('./toolRegistry', () => ({
  toolRegistry: {
    createBug: vi.fn(),
    queryBugs: vi.fn(),
    revenueSummary: vi.fn(),
    relatedProjects: vi.fn(),
    retrieveKnowledge: vi.fn(),
    getWorkbenchCatalog: vi.fn(),
    queryWorkbench: vi.fn(),
    previewWorkbenchDelta: vi.fn(),
    executeWorkbenchDelta: vi.fn(),
  },
}))

import { toolRegistry } from './toolRegistry'

const mockedTools = vi.mocked(toolRegistry)

const buildCatalog = (): WorkbenchCatalogResponse => ({
  entities: [
    { topic: PRIMARY_DOMAIN, entity: PRIMARY_DOMAIN, blockTypes: [GRID_BLOCK_KIND] },
    { topic: 'task', entity: 'task', blockTypes: ['task-table'] },
    { topic: 'milestone', entity: 'milestone', blockTypes: ['milestone-table'] },
    { topic: 'risk', entity: 'risk', blockTypes: ['risk-table'] },
    { topic: 'issue', entity: 'issue', blockTypes: ['issue-table'] },
  ],
  fields: [
    { key: 'task.title', label: '任务名称', valueType: 'string', sourcePath: '', readable: true, writable: false, sortable: true, filterableOps: ['eq', 'contains'], groupable: false, aggregatableMetrics: [], rendererTypes: ['data-grid/v1'], editor: { type: 'readonly' }, enumOptions: [] },
    { key: 'task.status', label: '状态', valueType: 'enum', sourcePath: '', readable: true, writable: false, sortable: true, filterableOps: ['eq', 'contains'], groupable: false, aggregatableMetrics: [], rendererTypes: ['data-grid/v1'], editor: { type: 'readonly' }, enumOptions: [] },
    { key: 'task.assignee.displayName', label: '负责人', valueType: 'string', sourcePath: '', readable: true, writable: false, sortable: true, filterableOps: ['eq', 'contains'], groupable: false, aggregatableMetrics: [], rendererTypes: ['data-grid/v1'], editor: { type: 'readonly' }, enumOptions: [] },
    { key: 'task.project.name', label: '所属项目', valueType: 'string', sourcePath: '', readable: true, writable: false, sortable: true, filterableOps: ['eq', 'contains'], groupable: false, aggregatableMetrics: [], rendererTypes: ['data-grid/v1'], editor: { type: 'readonly' }, enumOptions: [] },
    { key: 'task.plannedStartDate', label: '开始日期', valueType: 'date', sourcePath: '', readable: true, writable: false, sortable: true, filterableOps: ['eq', 'gte', 'lte'], groupable: false, aggregatableMetrics: [], rendererTypes: ['data-grid/v1'], editor: { type: 'readonly' }, enumOptions: [] },
    { key: 'task.plannedEndDate', label: '结束日期', valueType: 'date', sourcePath: '', readable: true, writable: false, sortable: true, filterableOps: ['eq', 'gte', 'lte'], groupable: false, aggregatableMetrics: [], rendererTypes: ['data-grid/v1'], editor: { type: 'readonly' }, enumOptions: [] },
    { key: 'task.progress', label: '进度(%)', valueType: 'integer', sourcePath: '', readable: true, writable: false, sortable: true, filterableOps: ['eq', 'gte', 'lte'], groupable: false, aggregatableMetrics: [], rendererTypes: ['data-grid/v1'], editor: { type: 'readonly' }, enumOptions: [] },
    { key: PRIMARY_OWNER_EMAIL_FIELD, label: '负责人邮箱', valueType: 'string', sourcePath: '', readable: true, writable: false, sortable: true, filterableOps: ['eq', 'contains'], groupable: false, aggregatableMetrics: [], rendererTypes: ['data-grid/v1'], editor: { type: 'readonly' }, enumOptions: [] },
  ],
  renderers: [
    {
      rendererType: 'data-grid/v1',
      dataShape: GRID_DATA_SHAPE,
      supportedEntities: [PRIMARY_DOMAIN],
      requiredFieldSets: [[ 'requirement.title', 'requirement.status' ]],
      optionalFieldSets: [[ PRIMARY_OWNER_EMAIL_FIELD ]],
      supportedActions: ['cell_edit_committed', 'request_add_column'],
      capabilities: { editable: true, serverQuery: true },
    },
    {
      rendererType: 'data-grid/v1',
      dataShape: TASK_GRID_DATA_SHAPE,
      supportedEntities: ['task'],
      requiredFieldSets: [['task.title', 'task.status']],
      optionalFieldSets: [['task.assignee.displayName', 'task.project.name', 'task.plannedStartDate', 'task.plannedEndDate', 'task.progress']],
      supportedActions: ['request_add_column'],
      capabilities: { editable: false, serverQuery: true },
    },
    {
      rendererType: 'data-grid/v1',
      dataShape: MILESTONE_GRID_DATA_SHAPE,
      supportedEntities: ['milestone'],
      requiredFieldSets: [['milestone.title', 'milestone.status']],
      optionalFieldSets: [['milestone.owner.displayName', 'milestone.project.name', 'milestone.dueDate', 'milestone.progress']],
      supportedActions: ['request_add_column'],
      capabilities: { editable: false, serverQuery: true },
    },
    {
      rendererType: 'data-grid/v1',
      dataShape: RISK_GRID_DATA_SHAPE,
      supportedEntities: ['risk'],
      requiredFieldSets: [['risk.title', 'risk.status']],
      optionalFieldSets: [['risk.owner.displayName', 'risk.project.name', 'risk.dueDate']],
      supportedActions: ['request_add_column'],
      capabilities: { editable: false, serverQuery: true },
    },
    {
      rendererType: 'data-grid/v1',
      dataShape: ISSUE_GRID_DATA_SHAPE,
      supportedEntities: ['issue'],
      requiredFieldSets: [['issue.title', 'issue.status']],
      optionalFieldSets: [['issue.owner.displayName', 'issue.project.name', 'issue.identifiedAt']],
      supportedActions: ['request_add_column'],
      capabilities: { editable: false, serverQuery: true },
    },
  ],
  commands: [],
  blocks: [
    { blockType: GRID_BLOCK_KIND, rendererType: 'data-grid/v1', dataShape: GRID_DATA_SHAPE, entity: PRIMARY_DOMAIN, supportedActions: ['cell_edit_committed', 'request_add_column'], capabilities: { editable: true, requery: true } },
    { blockType: 'task-table', rendererType: 'data-grid/v1', dataShape: TASK_GRID_DATA_SHAPE, entity: 'task', supportedActions: ['request_add_column'], capabilities: { editable: false, requery: true } },
    { blockType: 'milestone-table', rendererType: 'data-grid/v1', dataShape: MILESTONE_GRID_DATA_SHAPE, entity: 'milestone', supportedActions: ['request_add_column'], capabilities: { editable: false, requery: true } },
    { blockType: 'risk-table', rendererType: 'data-grid/v1', dataShape: RISK_GRID_DATA_SHAPE, entity: 'risk', supportedActions: ['request_add_column'], capabilities: { editable: false, requery: true } },
    { blockType: 'issue-table', rendererType: 'data-grid/v1', dataShape: ISSUE_GRID_DATA_SHAPE, entity: 'issue', supportedActions: ['request_add_column'], capabilities: { editable: false, requery: true } },
  ],
})

const buildSlicePayload = (params: {
  entity: string
  dataShape: string
  querySchemaId: string
  fields: string[]
}): SlicePayload => ({
  rendererType: 'data-grid/v1',
  dataShape: params.dataShape,
  schema: {
    columns: params.fields.map((key) => ({
      key,
      label: key,
      valueType: 'string',
      editable: false,
      editor: { type: 'readonly' },
    })),
  },
  data: {
    rows: [
      {
        id: `${params.entity}_row_1`,
        version: 1,
        values: Object.fromEntries(params.fields.map((key) => [key, key])),
      },
    ],
  },
  capabilities: { editable: false, serverQuery: true },
  meta: { entity: params.entity, querySchemaId: params.querySchemaId },
})

describe('runOrchestrator', () => {
  beforeEach(() => {
    mockedTools.getWorkbenchCatalog.mockResolvedValue(buildCatalog())
    mockedTools.queryWorkbench.mockImplementation(async (schema: QuerySchema) =>
      buildSlicePayload({
        entity: schema.entity,
        dataShape: schema.dataShape,
        querySchemaId: schema.id ?? `qs_${schema.entity}`,
        fields: (schema.fields ?? []).map((field) => field.key),
      }),
    )
    mockedTools.createBug.mockReset()
    mockedTools.queryBugs.mockReset()
    mockedTools.revenueSummary.mockReset()
    mockedTools.relatedProjects.mockReset()
    mockedTools.retrieveKnowledge.mockReset()
    mockedTools.previewWorkbenchDelta.mockReset()
    mockedTools.executeWorkbenchDelta.mockReset()
  })

  it.each([
    ['展示任务列表', 'task', 'task-table', TASK_GRID_DATA_SHAPE],
    ['展示里程碑列表', 'milestone', 'milestone-table', MILESTONE_GRID_DATA_SHAPE],
    ['展示风险列表', 'risk', 'risk-table', RISK_GRID_DATA_SHAPE],
    ['展示问题列表', 'issue', 'issue-table', ISSUE_GRID_DATA_SHAPE],
  ])('returns a protocol workspace for %s', async (input, entity, blockType, dataShape) => {
    const result = await runOrchestrator(input, {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    expect(result.intent).toBe('query')
    expect(result.workspace?.domain).toBe(entity)
    expect(result.workspace?.template).toBe('protocol_workspace')
    expect(result.workspace?.widgetsByRegion.main[0]?.type).toBe(PROTOCOL_GRID_WIDGET_KIND)
    expect(result.workspace?.widgetsByRegion.main[0]?.protocol).toMatchObject({
      blockType,
      rendererType: 'data-grid/v1',
      dataShape,
      querySchemaId: `qs_${entity}`,
    })
    expect(mockedTools.queryWorkbench).toHaveBeenCalledWith(
      expect.objectContaining({
        topic: entity,
        entity,
        rendererType: 'data-grid/v1',
        dataShape,
      }),
    )
  })

  it('rebuilds the active grid query for non-primary protocol grids', async () => {
    const firstTurn = await runOrchestrator('展示任务列表', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    const activeWorkspace =
      firstTurn.workspace
        ? {
            ...firstTurn.workspace,
            widgetsByRegion: {
              ...firstTurn.workspace.widgetsByRegion,
              main: firstTurn.workspace.widgetsByRegion.main.map((widget, index) =>
                index === 0
                  ? {
                      ...widget,
                      protocol: widget.protocol
                        ? {
                            ...widget.protocol,
                            slicePayload: {
                              ...widget.protocol.slicePayload,
                              schema: {
                                columns: [
                                  { key: 'task.title', label: 'task.title', valueType: 'string', editable: false, editor: { type: 'readonly' } },
                                  { key: 'task.status', label: 'task.status', valueType: 'string', editable: false, editor: { type: 'readonly' } },
                                ],
                              },
                            },
                          }
                        : widget.protocol,
                    }
                  : widget,
              ),
            },
          }
        : undefined

    const result = await runOrchestrator('加一列负责人', {
      conversationId: 'conversation_default',
      anchors: firstTurn.anchors ?? [],
      pendingApproval: null,
      activeWorkspace,
    })

    expect(result.intent).toBe('followup_query')
    expect(result.reply).toContain('任务工作台')
    expect(result.patches?.[0]).toMatchObject({ op: 'replaceWidget' })
    expect(
      result.patches?.[0] && 'widget' in result.patches[0]
        ? result.patches[0].widget.protocol?.slicePayload?.schema?.columns
        : undefined,
    ).toEqual(expect.arrayContaining([expect.objectContaining({ key: 'task.assignee.displayName' })]))
  })

  it('creates write approval state for bug creation asks', async () => {
    const result = await runOrchestrator('帮我创建一个高优先级 bug 并指派给张三', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    expect(result.intent).toBe('action')
    expect(result.pendingApproval?.actionType).toBe('createBug')
    expect(result.reply).toContain('确认是否执行')
  })

  it('suppresses protocol workspace mount when query resolution exhausts retries', async () => {
    mockedTools.queryWorkbench.mockRejectedValue(new Error('query failed'))

    const result = await runOrchestrator('展示需求池', {
      conversationId: 'conversation_default',
      anchors: [],
      pendingApproval: null,
    })

    expect(result.workspace).toBeUndefined()
    expect(result.reply).toContain('没有把空表挂到工作台')
    expect(result.traces?.[0]?.status).toBe('warning')
  })
})
