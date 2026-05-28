import { ApiError } from '../api/client'
import type { BlockDefinition, BlockQueryContext } from '../blocks/types'
import {
  defaultFieldsForDescriptor,
  requiredFieldsForDescriptor,
} from '../blocks/genericDefinitions'
import type {
  QueryFilter,
  QueryRepairHint,
  QueryResolutionStrategy,
  QuerySchema,
  QuerySort,
  WorkbenchCatalogResponse,
  WorkbenchQueryErrorPayload,
  WorkbenchQueryResolutionResult,
  WorkbenchQueryResolutionSuccess,
} from '../shared/protocols'

const maxFieldCount = 16

const dedupe = (values: string[]) => Array.from(new Set(values.filter(Boolean)))

const fieldMap = (catalog: WorkbenchCatalogResponse) =>
  new Map(catalog.fields.map((field) => [field.key, field] as const))

const normalizeFields = (
  schema: QuerySchema,
  catalog: WorkbenchCatalogResponse,
  blockDefinition: BlockDefinition,
) => {
  const descriptor = catalog.blocks.find((item) => item.blockType === blockDefinition.blockType)
  const allowedFields = fieldMap(catalog)
  const requiredFields = descriptor ? requiredFieldsForDescriptor(catalog, descriptor) : []
  const fallbackFields = descriptor ? defaultFieldsForDescriptor(catalog, descriptor) : []
  const hasCatalogFieldsForEntity = catalog.fields.some((field) =>
    field.key.startsWith(`${schema.entity}.`),
  )

  const visible = dedupe((schema.fields ?? []).map((field) => field.key)).filter((key) => {
    if (!hasCatalogFieldsForEntity) {
      return true
    }
    const definition = allowedFields.get(key)
    return Boolean(definition?.readable)
  })
  const merged = dedupe([...requiredFields, ...visible])
  const effective = merged.length > 0 ? merged : fallbackFields

  return effective.slice(0, maxFieldCount).map((key) => ({ key }))
}

const normalizeFilters = (filters: QueryFilter[] | undefined, catalog: WorkbenchCatalogResponse) =>
  (filters ?? []).filter((filter) => {
    const definition = catalog.fields.find((field) => field.key === filter.field)
    return Boolean(definition && definition.filterableOps.includes(filter.op))
  })

const normalizeSort = (sort: QuerySort[] | undefined, catalog: WorkbenchCatalogResponse) =>
  (sort ?? []).filter((item) => {
    const definition = catalog.fields.find((field) => field.key === item.field)
    return Boolean(definition?.sortable && (item.direction === 'asc' || item.direction === 'desc'))
  })

export const normalizeQuerySchema = (params: {
  schema: QuerySchema
  catalog: WorkbenchCatalogResponse
  blockDefinition: BlockDefinition
}): QuerySchema => {
  const { schema, catalog, blockDefinition } = params
  const fields = normalizeFields(schema, catalog, blockDefinition)

  return {
    ...schema,
    mode: 'record',
    fields,
    filters: normalizeFilters(schema.filters, catalog),
    sort: normalizeSort(schema.sort, catalog),
    pagination: schema.pagination
      ? {
          page: Math.max(1, schema.pagination.page),
          pageSize: Math.min(200, Math.max(1, schema.pagination.pageSize)),
        }
      : { page: 1, pageSize: 50 },
    groupBy: undefined,
    metrics: undefined,
    relations: undefined,
  }
}

const applyRepairHint = (schema: QuerySchema, hint: QueryRepairHint | undefined): QuerySchema => {
  if (!hint) {
    return schema
  }

  const dropFields = new Set(hint.dropFields ?? [])
  const dropSortFields = new Set(hint.dropSortFields ?? [])
  const dropFilterFields = new Set(hint.dropFilterFields ?? [])

  return {
    ...schema,
    fields: (schema.fields ?? []).filter((field) => !dropFields.has(field.key)),
    sort: (schema.sort ?? []).filter((item) => !dropSortFields.has(item.field)),
    filters: (schema.filters ?? []).filter((item) => !dropFilterFields.has(item.field)),
  }
}

const resolutionMetadata = (
  strategy: QueryResolutionStrategy,
  hint?: QueryRepairHint,
) => ({
  source: strategy,
  fallbackFields: hint?.fallbackFields,
})

const parseWorkbenchQueryError = (error: unknown): WorkbenchQueryErrorPayload | null => {
  if (!(error instanceof ApiError) || !error.payload || typeof error.payload !== 'object') {
    return null
  }

  const payload = error.payload as { error?: unknown }
  if (!payload.error || typeof payload.error !== 'object') {
    return null
  }

  const detail = payload.error as Partial<WorkbenchQueryErrorPayload>
  if (detail.code !== 'INVALID_QUERY_SCHEMA' || typeof detail.message !== 'string' || !Array.isArray(detail.details)) {
    return null
  }

  return detail as WorkbenchQueryErrorPayload
}

const success = (
  querySchema: QuerySchema,
  slicePayload: WorkbenchQueryResolutionSuccess['slicePayload'],
  attempts: number,
  usedFallback: boolean,
  strategy: QueryResolutionStrategy,
  hint?: QueryRepairHint,
): WorkbenchQueryResolutionSuccess => ({
  ok: true,
  querySchema: {
    ...querySchema,
    id: slicePayload.meta?.querySchemaId ?? querySchema.id,
  },
  metadata: resolutionMetadata(strategy, hint),
  slicePayload,
  attempts,
  usedFallback,
  resolutionStrategy: strategy,
})

export const resolveWorkbenchQuery = async (params: {
  catalog: WorkbenchCatalogResponse
  blockDefinition: BlockDefinition
  input: string
  candidateSchema?: QuerySchema
  context?: BlockQueryContext
  queryFn: (payload: QuerySchema) => Promise<WorkbenchQueryResolutionSuccess['slicePayload']>
}): Promise<WorkbenchQueryResolutionResult> => {
  const { catalog, blockDefinition, input, candidateSchema, context, queryFn } = params
  const attempted = new Set<string>()
  let attempts = 0

  const runAttempt = async (
    candidate: QuerySchema,
    usedFallback: boolean,
    strategy: QueryResolutionStrategy,
    hint?: QueryRepairHint,
  ) => {
    const normalized = normalizeQuerySchema({ schema: candidate, catalog, blockDefinition })
    const key = JSON.stringify(normalized)
    if (attempted.has(key)) {
      return null
    }
    attempted.add(key)
    attempts += 1

    try {
      const slicePayload = await queryFn(normalized)
      return success(normalized, slicePayload, attempts, usedFallback, strategy, hint)
    } catch (error) {
      return { normalized, error, usedFallback, strategy, hint } as const
    }
  }

  const initialCandidate =
    candidateSchema ?? blockDefinition.buildQuerySchema({ catalog, input, context })
  const initial = await runAttempt(initialCandidate, false, 'candidate')
  if (initial && initial.ok) {
    return initial
  }

  const initialFailure = initial && !initial.ok ? initial : null
  if (initialFailure) {
    const parsed = parseWorkbenchQueryError(initialFailure.error)
    const repairedCandidate = normalizeQuerySchema({
      schema: applyRepairHint(initialFailure.normalized, parsed?.repairHint),
      catalog,
      blockDefinition,
    })
    const repaired = await runAttempt(repairedCandidate, false, 'repair', parsed?.repairHint)
    if (repaired && repaired.ok) {
      return repaired
    }
  }

  const fallbackCandidate = blockDefinition.buildFallbackQuerySchema({ catalog, context })
  const fallback = await runAttempt(
    fallbackCandidate,
    true,
    'fallback',
    { fallbackFields: (fallbackCandidate.fields ?? []).map((field) => field.key) },
  )
  if (fallback && fallback.ok) {
    return fallback
  }

  const fallbackFailure = fallback && !fallback.ok ? fallback : initialFailure
  const message =
    fallbackFailure?.error instanceof Error
      ? fallbackFailure.error.message
      : 'workbench query resolution failed'

  return {
    ok: false,
    attempts,
    lastQuerySchema: fallbackFailure?.normalized ?? normalizeQuerySchema({ schema: fallbackCandidate, catalog, blockDefinition }),
    metadata: resolutionMetadata(
      fallbackFailure?.strategy ?? 'fallback',
      fallbackFailure?.hint,
    ),
    usedFallback: Boolean(fallbackFailure?.usedFallback),
    resolutionStrategy: fallbackFailure?.strategy ?? 'fallback',
    errorMessage: message,
  }
}
