import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../../../src/shell/App'
import { db } from '../../../../src/db/appDb'
import { ApiError } from '../../../../src/api/client'
import { useCanvasStore } from '../../../../src/store/canvasStore'
import { useConversationStore } from '../../../../src/store/conversationStore'
import { usePersonalWorkbenchStore } from '../../../../src/store/personalWorkbenchStore'
import { useWorkspaceStore } from '../../../../src/store/workspaceStore'
import type { SlicePayload, WorkbenchCatalogResponse } from '../../../../src/shared/protocols'

vi.mock('../../../../src/api/pmoApi', () => ({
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

import { pmoApi } from '../../../../src/api/pmoApi'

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

const buildCatalog = (): WorkbenchCatalogResponse => ({
  entities: [{ topic: 'requirement', entity: 'requirement', blockTypes: ['requirement-table'] }],
  fields: [
    {
      key: 'requirement.title',
      label: '需求名称',
      valueType: 'string',
      sourcePath: '',
      readable: true,
      writable: true,
      sortable: true,
      filterableOps: ['eq', 'contains'],
      groupable: false,
      aggregatableMetrics: [],
      rendererTypes: ['data-grid/v1'],
      editor: { type: 'text' },
      enumOptions: [],
    },
    {
      key: 'requirement.status',
      label: '状态',
      valueType: 'enum',
      sourcePath: '',
      readable: true,
      writable: true,
      sortable: true,
      filterableOps: ['eq'],
      groupable: false,
      aggregatableMetrics: [],
      rendererTypes: ['data-grid/v1'],
      editor: {
        type: 'select',
        options: [
          { label: '规划中', value: 'planned' },
          { label: '进行中', value: 'in_progress' },
          { label: '已完成', value: 'done' },
        ],
      },
      enumOptions: [
        { label: '规划中', value: 'planned' },
        { label: '进行中', value: 'in_progress' },
        { label: '已完成', value: 'done' },
      ],
    },
    {
      key: 'requirement.owner.email',
      label: '负责人邮箱',
      valueType: 'string',
      sourcePath: '',
      readable: true,
      writable: false,
      sortable: true,
      filterableOps: ['eq', 'contains'],
      groupable: false,
      aggregatableMetrics: [],
      rendererTypes: ['data-grid/v1'],
      editor: { type: 'readonly' },
      enumOptions: [],
    },
  ],
  renderers: [
    {
      rendererType: 'data-grid/v1',
      dataShape: 'requirement-records',
      supportedEntities: ['requirement'],
      requiredFieldSets: [['requirement.title', 'requirement.status']],
      optionalFieldSets: [['requirement.owner.email']],
      supportedActions: ['request_add_column', 'cell_edit_committed'],
      capabilities: { editable: true, serverQuery: true },
    },
  ],
  commands: [],
  blocks: [
    {
      blockType: 'requirement-table',
      rendererType: 'data-grid/v1',
      dataShape: 'requirement-records',
      entity: 'requirement',
      supportedActions: ['request_add_column', 'cell_edit_committed'],
      capabilities: { editable: true, requery: true },
    },
  ],
})

const buildFallbackDistinctCatalog = (): WorkbenchCatalogResponse => ({
  ...buildCatalog(),
  renderers: [
    {
      rendererType: 'data-grid/v1',
      dataShape: 'requirement-records',
      supportedEntities: ['requirement'],
      requiredFieldSets: [['requirement.title']],
      optionalFieldSets: [['requirement.status', 'requirement.owner.email']],
      supportedActions: ['request_add_column', 'cell_edit_committed'],
      capabilities: { editable: true, serverQuery: true },
    },
  ],
})

const buildSlicePayload = (params: {
  querySchemaId: string
  fields: string[]
  title?: string
}): SlicePayload => ({
  rendererType: 'data-grid/v1',
  dataShape: 'requirement-records',
  schema: {
    columns: params.fields.map((key) => ({
      key,
      label:
        key === 'requirement.title'
          ? '需求名称'
          : key === 'requirement.status'
            ? '状态'
            : '负责人邮箱',
      valueType: key === 'requirement.status' ? 'enum' : 'string',
      editable: key !== 'requirement.owner.email',
      editor:
        key === 'requirement.status'
          ? {
              type: 'select',
              options: [
                { label: '规划中', value: 'planned' },
                { label: '进行中', value: 'in_progress' },
                { label: '已完成', value: 'done' },
              ],
            }
          : key === 'requirement.owner.email'
            ? { type: 'readonly' }
            : { type: 'text' },
    })),
  },
  data: {
    rows: [
      {
        id: 'req_1',
        version: 1,
        values: Object.fromEntries(
          params.fields.map((field) => {
            if (field === 'requirement.title') {
              return [field, params.title ?? '需求池治理']
            }
            if (field === 'requirement.status') {
              return [field, 'in_progress']
            }
            return [field, 'owner@example.com']
          }),
        ),
      },
    ],
  },
  capabilities: { editable: true, serverQuery: true },
  meta: { entity: 'requirement', querySchemaId: params.querySchemaId },
})

const repairableFieldError = () =>
  new ApiError({
    message: 'field must be dropped',
    status: 400,
    payload: {
      error: {
        code: 'INVALID_QUERY_SCHEMA',
        message: 'field must be dropped',
        details: [
          {
            kind: 'unknown_field',
            field: 'requirement.owner.email',
            message: 'field must be dropped',
          },
        ],
        repairHint: {
          dropFields: ['requirement.owner.email'],
          fallbackFields: ['requirement.title', 'requirement.status'],
        },
      },
    },
  })

const submitMessage = async (user: ReturnType<typeof userEvent.setup>, value: string) => {
  const input = screen.getByPlaceholderText('例如：展示 5 月到 6 月的 bug 列表')
  await user.type(input, `${value}{enter}`)
}

const openWorkspaceIfStaged = async (user: ReturnType<typeof userEvent.setup>) => {
  await waitFor(() => {
    expect(
      screen.queryByRole('button', { name: /播放到工作台/ }) ?? screen.queryByTestId('workspace-canvas'),
    ).toBeTruthy()
  })
  const playButton = screen.queryByRole('button', { name: /播放到工作台/ })
  if (playButton) {
    await user.click(playButton)
  }
  return await screen.findByTestId('workspace-canvas')
}

describe('workbench query-resolution integration', { timeout: 60000 }, () => {
  beforeEach(async () => {
    vi.stubGlobal('alert', vi.fn())
    await clearDb()
    resetStores()
    mockedApi.getWorkbenchCatalog.mockReset()
    mockedApi.queryWorkbench.mockReset()
    mockedApi.previewWorkbenchDelta.mockReset()
    mockedApi.executeWorkbenchDelta.mockReset()
    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildCatalog())
    mockedApi.queryWorkbench.mockResolvedValue(
      buildSlicePayload({
        querySchemaId: 'qs_requirement',
        fields: ['requirement.title', 'requirement.status'],
      }),
    )
  })

  it('FINT-001 mounts the resolved widget only after first-pass data resolution', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '展示需求池')

    const workspaceCanvas = await openWorkspaceIfStaged(user)
    expect(within(workspaceCanvas).getByDisplayValue('需求池治理')).toBeInTheDocument()
    expect(mockedApi.queryWorkbench).toHaveBeenCalledTimes(1)
  })

  it('FINT-002 mounts the repaired payload after one failed attempt', async () => {
    mockedApi.queryWorkbench
      .mockRejectedValueOnce(repairableFieldError())
      .mockResolvedValueOnce(
        buildSlicePayload({
          querySchemaId: 'qs_requirement_repaired',
          fields: ['requirement.title', 'requirement.status'],
          title: '修复后需求池',
        }),
      )

    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '展示需求池')
    const workspaceCanvas = await openWorkspaceIfStaged(user)
    expect(within(workspaceCanvas).getByDisplayValue('修复后需求池')).toBeInTheDocument()
    expect(mockedApi.queryWorkbench.mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('FINT-003 mounts the canonical fallback payload after candidate and repair both fail', async () => {
    mockedApi.getWorkbenchCatalog.mockResolvedValue(buildFallbackDistinctCatalog())
    mockedApi.queryWorkbench
      .mockRejectedValueOnce(repairableFieldError())
      .mockRejectedValueOnce(repairableFieldError())
      .mockResolvedValueOnce(
        buildSlicePayload({
          querySchemaId: 'qs_requirement_fallback',
          fields: ['requirement.title'],
          title: '兜底需求池',
        }),
      )

    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '展示需求池')
    const workspaceCanvas = await openWorkspaceIfStaged(user)
    expect(within(workspaceCanvas).getByDisplayValue('兜底需求池')).toBeInTheDocument()
    expect(within(workspaceCanvas).queryByDisplayValue('in_progress')).not.toBeInTheDocument()
    expect(within(workspaceCanvas).queryByText('owner@example.com')).not.toBeInTheDocument()
    expect(mockedApi.queryWorkbench.mock.calls.length).toBeGreaterThanOrEqual(3)
  })

  it('FINT-004 suppresses the widget after retry exhaustion and keeps the failure controlled', async () => {
    mockedApi.queryWorkbench.mockRejectedValue(repairableFieldError())

    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '展示需求池')

    expect(
      await screen.findByText(/没有把空表挂到工作台/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /播放到工作台/ })).not.toBeInTheDocument()
    expect(screen.queryByTestId('workspace-canvas')).not.toBeInTheDocument()
  })

  it('FINT-005 re-resolves follow-up add-column requests before patching the visible widget', async () => {
    mockedApi.queryWorkbench
      .mockResolvedValueOnce(
        buildSlicePayload({
          querySchemaId: 'qs_requirement_initial',
          fields: ['requirement.title', 'requirement.status'],
        }),
      )
      .mockResolvedValueOnce(
        buildSlicePayload({
          querySchemaId: 'qs_requirement_next',
          fields: ['requirement.title', 'requirement.status', 'requirement.owner.email'],
        }),
      )

    const user = userEvent.setup()
    render(<App />)

    await screen.findByTestId('assistant-panel')
    await submitMessage(user, '展示需求池')
    await openWorkspaceIfStaged(user)

    await submitMessage(user, '加一列负责人邮箱')

    const workspaceCanvas = await screen.findByTestId('workspace-canvas')
    expect(await within(workspaceCanvas).findByText('owner@example.com')).toBeInTheDocument()
    expect(mockedApi.queryWorkbench.mock.calls.length).toBeGreaterThanOrEqual(2)
  })
})
