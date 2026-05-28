import type { MutationDelta, SlicePayload } from '../../shared/protocols'
import type { BlockDefinition } from '../types'

interface RendererBlockDefinitionConfig {
  blockType: string
  entity: string
  topic: string
  rendererType: string
  dataShape: string
  defaultFields: string[]
  sort?: Array<{ field: string; direction: 'asc' | 'desc' }>
  actionType: string
  deltaType: string
  buildChanges: (payload: Record<string, unknown>) => Record<string, unknown>
}

export const createRendererBlockDefinition = (
  config: RendererBlockDefinitionConfig,
): BlockDefinition => ({
  blockType: config.blockType,
  entity: config.entity,
  rendererType: config.rendererType,
  dataShape: config.dataShape,
  buildFallbackQuerySchema: ({ context }) => ({
    id: context?.querySchemaId,
    topic: config.topic,
    entity: config.entity,
    rendererType: config.rendererType,
    dataShape: config.dataShape,
    mode: 'record',
    fields: config.defaultFields.slice(0, 2).map((key) => ({ key })),
    sort: config.sort,
    pagination: { page: 1, pageSize: 50 },
  }),
  buildQuerySchema: ({ context }) => ({
    id: context?.querySchemaId,
    topic: config.topic,
    entity: config.entity,
    rendererType: config.rendererType,
    dataShape: config.dataShape,
    mode: 'record',
    fields: config.defaultFields.map((key) => ({ key })),
    sort: config.sort,
    pagination: { page: 1, pageSize: 50 },
  }),
  adaptSlicePayload: (payload: SlicePayload) => payload,
  buildDelta: ({ action, context }) => {
    if (action.actionType !== config.actionType) {
      return null
    }
    const rowVersion =
      typeof action.payload.rowVersion === 'number'
        ? action.payload.rowVersion
        : Number(action.payload.rowVersion ?? 0)

    return {
      deltaType: config.deltaType,
      entity: config.entity,
      target: {
        ids: action.target.id ? [action.target.id] : [],
      },
      changes: config.buildChanges(action.payload),
      concurrency: {
        targetVersions: action.target.id ? { [action.target.id]: rowVersion } : {},
        policy: 'reject_on_conflict',
      },
      context: {
        topic: config.topic,
        rendererType: config.rendererType,
        dataShape: config.dataShape,
        widgetId: context.widget.id,
        workspaceId: context.workspaceId,
        querySchemaId: context.querySchemaId,
      },
    } satisfies MutationDelta
  },
})
