import type {
  BlockAction,
  FieldDefinition,
  MutationDelta,
  QuerySchema,
  SlicePayload,
  WidgetSchema,
  WorkbenchCatalogResponse,
} from '../shared/protocols'

export interface BlockQueryContext {
  widgetId: string
  workspaceId?: string
  querySchemaId?: string
  visibleFieldKeys?: string[]
}

export interface BlockDeltaContext {
  widget: WidgetSchema
  querySchemaId?: string
  workspaceId?: string
}

export interface BlockDefinition {
  blockType: string
  entity: string
  rendererType: string
  dataShape: string
  buildQuerySchema: (params: {
    catalog: WorkbenchCatalogResponse
    input: string
    context?: BlockQueryContext
  }) => QuerySchema
  buildFallbackQuerySchema: (params: {
    catalog: WorkbenchCatalogResponse
    context?: BlockQueryContext
  }) => QuerySchema
  adaptSlicePayload: (payload: SlicePayload) => SlicePayload
  buildDelta: (params: {
    action: BlockAction
    catalog: WorkbenchCatalogResponse
    context: BlockDeltaContext
  }) => MutationDelta | null
  resolveFieldByLabel?: (catalog: WorkbenchCatalogResponse, input: string) => FieldDefinition | undefined
}
