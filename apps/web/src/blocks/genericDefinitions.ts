import type {
  BlockDefinitionDescriptor,
  BlockAction,
  MutationDelta,
  QuerySchema,
  SlicePayload,
  WidgetSchema,
  WorkbenchCatalogResponse,
} from '../shared/protocols'
import type { BlockDefinition } from './types'

const normalized = (value: string) => value.replace(/\s+/g, '').toLowerCase()

const deltaTypeByAction: Record<string, string> = {
  cell_edit_committed: 'update_fields',
  schedule_move_committed: 'move_schedule',
  kanban_card_transitioned: 'transition_status',
}

const buildChanges = (action: BlockAction, fallbackField?: string) => {
  switch (action.actionType) {
    case 'schedule_move_committed':
      return {
        plannedStartDate: action.payload.startDate,
        plannedEndDate: action.payload.endDate,
      }
    case 'kanban_card_transitioned':
      return {
        status: action.payload.status,
      }
    default:
      return {
        [fallbackField ?? 'value']: action.payload.value,
      }
  }
}

const defaultSortForFields = (fields: string[]): QuerySchema['sort'] | undefined => {
  const dateField = fields.find((field) => field.toLowerCase().includes('date'))
  return dateField ? [{ field: dateField, direction: 'asc' }] : undefined
}

export const requiredFieldsForDescriptor = (
  catalog: WorkbenchCatalogResponse,
  descriptor: BlockDefinitionDescriptor,
) => {
  const renderer = catalog.renderers.find(
    (item) =>
      item.rendererType === descriptor.rendererType &&
      item.dataShape === descriptor.dataShape &&
      item.supportedEntities.includes(descriptor.entity),
  )
  if (!renderer) {
    return []
  }

  return renderer.requiredFieldSets.flat()
}

export const defaultFieldsForDescriptor = (
  catalog: WorkbenchCatalogResponse,
  descriptor: BlockDefinitionDescriptor,
) => {
  const required = requiredFieldsForDescriptor(catalog, descriptor)
  const optional = catalog.fields
    .filter(
      (field) =>
        field.readable &&
        field.rendererTypes.includes(descriptor.rendererType) &&
        field.key.startsWith(`${descriptor.entity}.`) &&
        !required.includes(field.key),
    )
    .map((field) => field.key)

  return [...required, ...optional]
}

const resolveFieldFromInput = (catalog: WorkbenchCatalogResponse, input: string) => {
  const target = normalized(input)
  return catalog.fields.find((field) => target.includes(normalized(field.label)))
}

export const visibleFieldKeysFromWidget = (widget?: WidgetSchema) => {
  const columns = widget?.protocol?.slicePayload?.schema?.columns
  if (!Array.isArray(columns)) {
    return []
  }
  return columns
    .map((column) => (column && typeof column === 'object' && 'key' in column ? String(column.key) : null))
    .filter((key): key is string => Boolean(key))
}

export const createBlockDefinitionFromCatalog = (params: {
  descriptor: BlockDefinitionDescriptor
  catalog: WorkbenchCatalogResponse
}): BlockDefinition => {
  const { descriptor, catalog } = params

  return {
    blockType: descriptor.blockType,
    entity: descriptor.entity,
    rendererType: descriptor.rendererType,
    dataShape: descriptor.dataShape,
    buildFallbackQuerySchema: ({ catalog: runtimeCatalog, context }) => {
      const sourceCatalog = runtimeCatalog ?? catalog
      const fallbackFields = requiredFieldsForDescriptor(sourceCatalog, descriptor)

      return {
        id: context?.querySchemaId,
        topic: descriptor.entity,
        entity: descriptor.entity,
        rendererType: descriptor.rendererType,
        dataShape: descriptor.dataShape,
        mode: 'record',
        fields: fallbackFields.map((key) => ({ key })),
        sort: defaultSortForFields(fallbackFields),
        pagination: { page: 1, pageSize: 50 },
      }
    },
    buildQuerySchema: ({ catalog: runtimeCatalog, input, context }) => {
      const sourceCatalog = runtimeCatalog ?? catalog
      const selectedField = resolveFieldFromInput(sourceCatalog, input)
      const visibleFields = context?.visibleFieldKeys?.length
        ? context.visibleFieldKeys
        : defaultFieldsForDescriptor(sourceCatalog, descriptor)
      const nextFields =
        selectedField && !visibleFields.includes(selectedField.key)
          ? [...visibleFields, selectedField.key]
          : visibleFields

      return {
        id: context?.querySchemaId,
        topic: descriptor.entity,
        entity: descriptor.entity,
        rendererType: descriptor.rendererType,
        dataShape: descriptor.dataShape,
        mode: 'record',
        fields: nextFields.map((key) => ({ key })),
        sort: defaultSortForFields(nextFields),
        pagination: { page: 1, pageSize: 50 },
      }
    },
    adaptSlicePayload: (payload: SlicePayload) => payload,
    buildDelta: ({ action, context }) => {
      const deltaType = deltaTypeByAction[action.actionType]
      if (!deltaType) {
        return null
      }
      const rowVersion =
        typeof action.payload.rowVersion === 'number'
          ? action.payload.rowVersion
          : Number(action.payload.rowVersion ?? 0)
      const canonicalField = action.target.field ?? ''
      const fallbackField = canonicalField.split('.').at(-1) ?? canonicalField

      return {
        deltaType,
        entity: descriptor.entity,
        target: {
          ids: action.target.id ? [action.target.id] : [],
        },
        changes: buildChanges(action, fallbackField),
        concurrency: {
          targetVersions: action.target.id ? { [action.target.id]: rowVersion } : {},
          policy: 'reject_on_conflict',
        },
        context: {
          topic: descriptor.entity,
          rendererType: descriptor.rendererType,
          dataShape: descriptor.dataShape,
          widgetId: context.widget.id,
          workspaceId: context.workspaceId,
          querySchemaId: context.querySchemaId,
        },
      } satisfies MutationDelta
    },
    resolveFieldByLabel: (runtimeCatalog, input) => resolveFieldFromInput(runtimeCatalog, input),
  }
}
