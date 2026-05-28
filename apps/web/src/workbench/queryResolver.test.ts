import { describe, expect, it, vi } from 'vitest'
import type {
  QuerySchema,
  SlicePayload,
  WorkbenchCatalogResponse,
} from '../shared/protocols'
import type { BlockDefinition } from '../blocks/types'
import { resolveWorkbenchQuery } from './queryResolver'
import { ApiError } from '../api/client'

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
      editor: { type: 'select', options: [{ label: '规划中', value: 'planned' }] },
      enumOptions: [{ label: '规划中', value: 'planned' }],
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
      optionalFieldSets: [[]],
      supportedActions: ['request_add_column'],
      capabilities: { serverQuery: true },
    },
  ],
  commands: [],
  blocks: [
    {
      blockType: 'requirement-table',
      rendererType: 'data-grid/v1',
      dataShape: 'requirement-records',
      entity: 'requirement',
      supportedActions: ['request_add_column'],
      capabilities: { requery: true },
    },
  ],
})

const buildFallbackCatalog = (): WorkbenchCatalogResponse => ({
  ...buildCatalog(),
  renderers: [
    {
      rendererType: 'data-grid/v1',
      dataShape: 'requirement-records',
      supportedEntities: ['requirement'],
      requiredFieldSets: [['requirement.title']],
      optionalFieldSets: [['requirement.status']],
      supportedActions: ['request_add_column'],
      capabilities: { serverQuery: true },
    },
  ],
})

const buildSlicePayload = (fields: string[]): SlicePayload => ({
  rendererType: 'data-grid/v1',
  dataShape: 'requirement-records',
  schema: {
    columns: fields.map((key) => ({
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
        id: 'row_1',
        values: Object.fromEntries(fields.map((key) => [key, key])),
      },
    ],
  },
  capabilities: { editable: false },
  meta: { entity: 'requirement', querySchemaId: 'qs_requirement' },
})

const blockDefinition: BlockDefinition = {
  blockType: 'requirement-table',
  entity: 'requirement',
  rendererType: 'data-grid/v1',
  dataShape: 'requirement-records',
  buildQuerySchema: () => ({
    topic: 'requirement',
    entity: 'requirement',
    rendererType: 'data-grid/v1',
    dataShape: 'requirement-records',
    mode: 'record',
    fields: [{ key: 'requirement.title' }, { key: 'requirement.owner.email' }],
  }),
  buildFallbackQuerySchema: () => ({
    topic: 'requirement',
    entity: 'requirement',
    rendererType: 'data-grid/v1',
    dataShape: 'requirement-records',
    mode: 'record',
    fields: [{ key: 'requirement.title' }, { key: 'requirement.status' }],
  }),
  adaptSlicePayload: (payload) => payload,
  buildDelta: () => null,
}

const fallbackDistinctBlockDefinition: BlockDefinition = {
  ...blockDefinition,
  buildFallbackQuerySchema: () => ({
    topic: 'requirement',
    entity: 'requirement',
    rendererType: 'data-grid/v1',
    dataShape: 'requirement-records',
    mode: 'record',
    fields: [{ key: 'requirement.title' }, { key: 'requirement.status' }],
  }),
}

const repairableFieldError = () =>
  new ApiError({
    message: 'field must be dropped',
    status: 400,
    payload: {
      error: {
        code: 'INVALID_QUERY_SCHEMA',
        message: 'field must be dropped',
        details: [{ kind: 'unknown_field', field: 'requirement.owner.email', message: 'field must be dropped' }],
        repairHint: {
          dropFields: ['requirement.owner.email'],
          fallbackFields: ['requirement.title', 'requirement.status'],
        },
      },
    },
  })

describe('resolveWorkbenchQuery', () => {
  it('returns repair success when structured error can be retried', async () => {
    const queryFn = vi
      .fn<[QuerySchema], Promise<SlicePayload>>()
      .mockRejectedValueOnce(repairableFieldError())
      .mockResolvedValueOnce(buildSlicePayload(['requirement.title', 'requirement.status']))

    const result = await resolveWorkbenchQuery({
      catalog: buildCatalog(),
      blockDefinition,
      input: '展示需求池',
      queryFn,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(result.resolutionStrategy).toBe('repair')
    expect(result.attempts).toBe(2)
    expect(result.querySchema.fields?.map((field) => field.key)).toEqual([
      'requirement.title',
      'requirement.status',
    ])
  })

  it('returns fallback success when repair retry still fails', async () => {
    const queryFn = vi
      .fn<[QuerySchema], Promise<SlicePayload>>()
      .mockRejectedValueOnce(repairableFieldError())
      .mockRejectedValueOnce(repairableFieldError())
      .mockResolvedValueOnce(buildSlicePayload(['requirement.title', 'requirement.status']))

    const result = await resolveWorkbenchQuery({
      catalog: buildFallbackCatalog(),
      blockDefinition: fallbackDistinctBlockDefinition,
      input: '展示需求池',
      queryFn,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(result.resolutionStrategy).toBe('fallback')
    expect(result.usedFallback).toBe(true)
    expect(result.metadata.fallbackFields).toEqual(['requirement.title', 'requirement.status'])
  })

  it('returns unresolved after candidate, repair, and fallback all fail', async () => {
    const queryFn = vi
      .fn<[QuerySchema], Promise<SlicePayload>>()
      .mockRejectedValue(repairableFieldError())

    const result = await resolveWorkbenchQuery({
      catalog: buildFallbackCatalog(),
      blockDefinition: fallbackDistinctBlockDefinition,
      input: '展示需求池',
      queryFn,
    })

    expect(result.ok).toBe(false)
    if (result.ok) {
      return
    }
    expect(result.attempts).toBe(3)
    expect(result.resolutionStrategy).toBe('fallback')
    expect(result.usedFallback).toBe(true)
  })
})
