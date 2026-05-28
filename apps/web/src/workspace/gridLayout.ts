import {
  BOARD_WIDGET_KIND,
  GRID_WIDGET_KIND,
  PROTOCOL_GRID_WIDGET_KIND,
  TIMELINE_WIDGET_KIND,
  TREE_WIDGET_KIND,
} from '../shared/protocols'
import type {
  BlockLayoutRole,
  PersonalWorkbenchSnapshot,
  RegionId,
  WidgetSchema,
  WorkspaceSession,
} from '../shared/protocols'

export const WORKSPACE_GRID_COLUMNS = 12
export const WORKSPACE_GRID_GAP = 16
export const WORKSPACE_GRID_AUTO_ROW = 44
export const WORKSPACE_GRID_MIN_SPAN = 2
export const WORKSPACE_GRID_MAX_SPAN = 12
export const WORKSPACE_GRID_MIN_ROW_SPAN = 4
export const WORKSPACE_GRID_MAX_ROW_SPAN = 14

const REGION_ORDER: RegionId[] = ['summary', 'main', 'secondary', 'activity']

interface WidgetLayoutDefaults {
  role: BlockLayoutRole
  span: number
  rowSpan: number
}

const WIDGET_LAYOUT_DEFAULTS: Record<WidgetSchema['type'], WidgetLayoutDefaults> = {
  metricCards: { role: 'inline-block', span: 6, rowSpan: 4 },
  bugTable: { role: 'block', span: 12, rowSpan: 8 },
  knowledgeSummary: { role: 'block', span: 12, rowSpan: 6 },
  citationList: { role: 'inline-block', span: 6, rowSpan: 6 },
  revenueTrend: { role: 'block', span: 12, rowSpan: 8 },
  [GRID_WIDGET_KIND]: { role: 'block', span: 12, rowSpan: 8 },
  [PROTOCOL_GRID_WIDGET_KIND]: { role: 'block', span: 12, rowSpan: 8 },
  [BOARD_WIDGET_KIND]: { role: 'block', span: 12, rowSpan: 9 },
  [TIMELINE_WIDGET_KIND]: { role: 'block', span: 12, rowSpan: 10 },
  [TREE_WIDGET_KIND]: { role: 'block', span: 12, rowSpan: 9 },
  analyticChart: { role: 'inline-block', span: 6, rowSpan: 7 },
  relatedProjectsTable: { role: 'block', span: 12, rowSpan: 7 },
  projectDashboard: { role: 'block', span: 12, rowSpan: 8 },
  activityTimeline: { role: 'inline-block', span: 6, rowSpan: 6 },
}

export interface OrderedWidgetEntry {
  region: RegionId
  widget: WidgetSchema
}

export interface WorkspaceRenderable {
  widgetsByRegion: Record<RegionId, WidgetSchema[]>
}

export interface GridPlacement {
  widgetId: string
  index: number
  rowStart: number
  rowSpan: number
  colStart: number
  colSpan: number
}

export interface EmptyGridDropZone {
  id: string
  rowStart: number
  rowSpan: number
  colStart: number
  colSpan: number
  targetIndex: number
}

export const clampGridSpan = (span: number) =>
  Math.max(WORKSPACE_GRID_MIN_SPAN, Math.min(WORKSPACE_GRID_MAX_SPAN, Math.round(span)))

export const clampGridRowSpan = (rowSpan: number) =>
  Math.max(WORKSPACE_GRID_MIN_ROW_SPAN, Math.min(WORKSPACE_GRID_MAX_ROW_SPAN, Math.round(rowSpan)))

export const clampGridColStart = (colStart: number) =>
  Math.max(1, Math.min(WORKSPACE_GRID_COLUMNS, Math.round(colStart)))

export const clampGridRowStart = (rowStart: number) => Math.max(1, Math.round(rowStart))

export const normalizeWidgetLayout = (widget: WidgetSchema, fallbackOrder: number): WidgetSchema => {
  const defaults = WIDGET_LAYOUT_DEFAULTS[widget.type]
  return {
    ...widget,
    layout: {
      role: widget.layout?.role ?? defaults.role,
      span: clampGridSpan(widget.layout?.span ?? defaults.span),
      rowSpan: clampGridRowSpan(widget.layout?.rowSpan ?? defaults.rowSpan),
      order: widget.layout?.order ?? fallbackOrder,
      colStart:
        typeof widget.layout?.colStart === 'number' ? clampGridColStart(widget.layout.colStart) : undefined,
      rowStart:
        typeof widget.layout?.rowStart === 'number' ? clampGridRowStart(widget.layout.rowStart) : undefined,
    },
  }
}

export const normalizeWorkspaceLayout = (workspace: WorkspaceSession): WorkspaceSession => {
  let nextOrder = 0

  const widgetsByRegion = Object.fromEntries(
    REGION_ORDER.map((region) => [
      region,
      workspace.widgetsByRegion[region].map((widget) => normalizeWidgetLayout(widget, nextOrder++)),
    ]),
  ) as WorkspaceSession['widgetsByRegion']

  return {
    ...workspace,
    widgetsByRegion,
  }
}

export const normalizeSnapshotLayout = (
  snapshot: PersonalWorkbenchSnapshot,
): PersonalWorkbenchSnapshot => {
  let nextOrder = 0

  const widgetsByRegion = Object.fromEntries(
    REGION_ORDER.map((region) => [
      region,
      snapshot.widgetsByRegion[region].map((widget) => normalizeWidgetLayout(widget, nextOrder++)),
    ]),
  ) as PersonalWorkbenchSnapshot['widgetsByRegion']

  return {
    ...snapshot,
    widgetsByRegion,
  }
}

export const getOrderedWidgetEntries = (workspace: WorkspaceRenderable): OrderedWidgetEntry[] =>
  REGION_ORDER.flatMap((region) =>
    workspace.widgetsByRegion[region].map((widget) => ({
      region,
      widget,
    })),
  ).sort((left, right) => {
    const leftOrder = left.widget.layout?.order ?? 0
    const rightOrder = right.widget.layout?.order ?? 0
    return leftOrder - rightOrder
  })

export const findWidgetById = (workspace: WorkspaceRenderable, widgetId?: string) =>
  getOrderedWidgetEntries(workspace).find((entry) => entry.widget.id === widgetId)

const ensureOccupancyRow = (occupancy: boolean[][], row: number) => {
  while (occupancy.length < row) {
    occupancy.push(Array.from({ length: WORKSPACE_GRID_COLUMNS }, () => false))
  }
}

const canPlaceInGrid = (
  occupancy: boolean[][],
  rowStart: number,
  colStart: number,
  colSpan: number,
  rowSpan: number,
) => {
  if (colStart + colSpan - 1 > WORKSPACE_GRID_COLUMNS) {
    return false
  }

  for (let row = rowStart; row < rowStart + rowSpan; row += 1) {
    ensureOccupancyRow(occupancy, row)
    for (let column = colStart; column < colStart + colSpan; column += 1) {
      if (occupancy[row - 1][column - 1]) {
        return false
      }
    }
  }

  return true
}

const fillGridOccupancy = (
  occupancy: boolean[][],
  rowStart: number,
  colStart: number,
  colSpan: number,
  rowSpan: number,
) => {
  for (let row = rowStart; row < rowStart + rowSpan; row += 1) {
    ensureOccupancyRow(occupancy, row)
    for (let column = colStart; column < colStart + colSpan; column += 1) {
      occupancy[row - 1][column - 1] = true
    }
  }
}

export const computeGridPlacements = (entries: OrderedWidgetEntry[]): GridPlacement[] => {
  const occupancy: boolean[][] = []
  const placements: GridPlacement[] = []
  const indexedEntries = entries.map((entry, index) => ({ entry, index }))
  const placementQueue = [...indexedEntries].sort((left, right) => {
    const leftHasPinnedPosition =
      typeof left.entry.widget.layout?.colStart === 'number' &&
      typeof left.entry.widget.layout?.rowStart === 'number'
    const rightHasPinnedPosition =
      typeof right.entry.widget.layout?.colStart === 'number' &&
      typeof right.entry.widget.layout?.rowStart === 'number'

    if (leftHasPinnedPosition !== rightHasPinnedPosition) {
      return leftHasPinnedPosition ? -1 : 1
    }

    if (leftHasPinnedPosition && rightHasPinnedPosition) {
      const rowDelta = (left.entry.widget.layout?.rowStart ?? 1) - (right.entry.widget.layout?.rowStart ?? 1)
      if (rowDelta !== 0) {
        return rowDelta
      }

      const colDelta = (left.entry.widget.layout?.colStart ?? 1) - (right.entry.widget.layout?.colStart ?? 1)
      if (colDelta !== 0) {
        return colDelta
      }
    }

    return left.index - right.index
  })

  placementQueue.forEach(({ entry, index }) => {
    const colSpan = clampGridSpan(entry.widget.layout?.span ?? 12)
    const rowSpan = clampGridRowSpan(entry.widget.layout?.rowSpan ?? 6)
    const preferredColumn =
      typeof entry.widget.layout?.colStart === 'number'
        ? clampGridColStart(entry.widget.layout.colStart)
        : undefined
    const preferredRow =
      typeof entry.widget.layout?.rowStart === 'number'
        ? clampGridRowStart(entry.widget.layout.rowStart)
        : undefined

    if (
      typeof preferredColumn === 'number' &&
      typeof preferredRow === 'number' &&
      canPlaceInGrid(occupancy, preferredRow, preferredColumn, colSpan, rowSpan)
    ) {
      fillGridOccupancy(occupancy, preferredRow, preferredColumn, colSpan, rowSpan)
      placements.push({
        widgetId: entry.widget.id,
        index,
        rowStart: preferredRow,
        rowSpan,
        colStart: preferredColumn,
        colSpan,
      })
      return
    }

    let row = 1
    let column = 1

    while (true) {
      if (column + colSpan - 1 > WORKSPACE_GRID_COLUMNS) {
        row += 1
        column = 1
        continue
      }

      if (canPlaceInGrid(occupancy, row, column, colSpan, rowSpan)) {
        fillGridOccupancy(occupancy, row, column, colSpan, rowSpan)
        placements.push({
          widgetId: entry.widget.id,
          index,
          rowStart: row,
          rowSpan,
          colStart: column,
          colSpan,
        })
        break
      }

      column += 1
      if (column > WORKSPACE_GRID_COLUMNS) {
        row += 1
        column = 1
      }
    }
  })

  return placements
}

export const buildOccupancyFromPlacements = (placements: GridPlacement[], rowCount: number) => {
  const occupancy = Array.from({ length: rowCount }, () =>
    Array.from({ length: WORKSPACE_GRID_COLUMNS }, () => false),
  )

  placements.forEach((placement) => {
    fillGridOccupancy(
      occupancy,
      placement.rowStart,
      placement.colStart,
      placement.colSpan,
      placement.rowSpan,
    )
  })

  return occupancy
}

export const computeEmptyGridDropZonesFromPlacements = (
  placements: GridPlacement[],
  entriesLength: number,
  options?: {
    minSpan?: number
    minRowSpan?: number
    trailingRows?: number
  },
): EmptyGridDropZone[] => {
  const minSpan = clampGridSpan(options?.minSpan ?? WORKSPACE_GRID_MIN_SPAN)
  const minRowSpan = clampGridRowSpan(options?.minRowSpan ?? WORKSPACE_GRID_MIN_ROW_SPAN)
  const occupiedRowCount = placements.reduce(
    (maxRow, placement) => Math.max(maxRow, placement.rowStart + placement.rowSpan - 1),
    0,
  )
  const rowCount = Math.max(
    occupiedRowCount + Math.max(options?.trailingRows ?? minRowSpan, minRowSpan),
    minRowSpan,
  )
  const occupancy = buildOccupancyFromPlacements(placements, rowCount)
  const collected: EmptyGridDropZone[] = []

  for (let row = 1; row <= rowCount - minRowSpan + 1; row += 1) {
    for (let column = 1; column <= WORKSPACE_GRID_COLUMNS - minSpan + 1; column += 1) {
      if (!canPlaceInGrid(occupancy, row, column, minSpan, minRowSpan)) {
        continue
      }

      collected.push({
        id: `row-${row}-col-${column}-span-${minSpan}-rows-${minRowSpan}`,
        rowStart: row,
        rowSpan: minRowSpan,
        colStart: column,
        colSpan: minSpan,
        targetIndex: 0,
      })
    }
  }

  return collected.map((rect) => {
    const targetPlacement = placements.find(
      (placement) =>
        placement.rowStart > rect.rowStart ||
        (placement.rowStart === rect.rowStart && placement.colStart >= rect.colStart),
    )

    return {
      ...rect,
      targetIndex: targetPlacement?.index ?? entriesLength,
    }
  })
}

export const computeEmptyGridDropZones = (
  entries: OrderedWidgetEntry[],
  options?: {
    minSpan?: number
    minRowSpan?: number
    trailingRows?: number
  },
): EmptyGridDropZone[] => {
  const placements = computeGridPlacements(entries)
  return computeEmptyGridDropZonesFromPlacements(placements, entries.length, options)
}

export const reindexWidgetOrders = (entries: OrderedWidgetEntry[]): OrderedWidgetEntry[] =>
  entries.map((entry, index) => ({
    region: entry.region,
    widget: {
      ...entry.widget,
      layout: {
        ...entry.widget.layout,
        role: entry.widget.layout?.role ?? WIDGET_LAYOUT_DEFAULTS[entry.widget.type].role,
        span: clampGridSpan(entry.widget.layout?.span ?? WIDGET_LAYOUT_DEFAULTS[entry.widget.type].span),
        rowSpan: clampGridRowSpan(
          entry.widget.layout?.rowSpan ?? WIDGET_LAYOUT_DEFAULTS[entry.widget.type].rowSpan,
        ),
        order: index,
        colStart:
          typeof entry.widget.layout?.colStart === 'number'
            ? clampGridColStart(entry.widget.layout.colStart)
            : undefined,
        rowStart:
          typeof entry.widget.layout?.rowStart === 'number'
            ? clampGridRowStart(entry.widget.layout.rowStart)
            : undefined,
      },
    },
  }))
