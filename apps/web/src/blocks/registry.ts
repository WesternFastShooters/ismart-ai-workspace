import type { WidgetSchema, WorkbenchCatalogResponse } from '../shared/protocols'
import { createBlockDefinitionFromCatalog } from './genericDefinitions'
import type { BlockDefinition } from './types'

export const blockRegistry = {
  all(catalog: WorkbenchCatalogResponse) {
    return catalog.blocks.map((descriptor) => createBlockDefinitionFromCatalog({ descriptor, catalog }))
  },
  getByBlockType(catalog: WorkbenchCatalogResponse, blockType?: string): BlockDefinition | undefined {
    const descriptor = catalog.blocks.find((definition) => definition.blockType === blockType)
    return descriptor ? createBlockDefinitionFromCatalog({ descriptor, catalog }) : undefined
  },
  getByWidget(catalog: WorkbenchCatalogResponse, widget?: WidgetSchema): BlockDefinition | undefined {
    const descriptor = catalog.blocks.find(
      (definition) =>
        definition.blockType === widget?.protocol?.blockType &&
        definition.rendererType === widget?.protocol?.rendererType &&
        definition.dataShape === widget?.protocol?.dataShape,
    )
    return descriptor ? createBlockDefinitionFromCatalog({ descriptor, catalog }) : undefined
  },
}
