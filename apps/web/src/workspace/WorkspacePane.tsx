import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Flex, Typography } from 'antd'
import type { BlockAction, WidgetId, WidgetSchema } from '../shared/protocols'
import { WidgetRenderer } from './WidgetRenderer'
import { WorkbenchBlockShell } from './WorkbenchBlockShell'
import {
  clampGridRowSpan,
  clampGridSpan,
  computeEmptyGridDropZonesFromPlacements,
  computeGridPlacements,
  getOrderedWidgetEntries,
  type EmptyGridDropZone,
  type WorkspaceRenderable,
  WORKSPACE_GRID_AUTO_ROW,
  WORKSPACE_GRID_COLUMNS,
  WORKSPACE_GRID_GAP,
} from './gridLayout'

interface WorkspacePaneProps {
  workspace: WorkspaceRenderable
  authoringEnabled?: boolean
  selectedWidgetId?: WidgetId
  onSelectWidget: (widgetId?: WidgetId) => void
  onConfigureWidget: (widgetId?: WidgetId) => void
  onDuplicateWidget: (widgetId: WidgetId) => void
  onDeleteWidget: (widgetId: WidgetId) => void
  onMoveWidgetToIndex: (widgetId: WidgetId, targetIndex: number) => void
  onSpanChange: (widgetId: WidgetId, span: number) => void
  onRowSpanChange: (widgetId: WidgetId, rowSpan: number) => void
  onWidgetChange: (widgetId: WidgetId, nextWidget: WidgetSchema) => void
  onBlockAction?: (action: BlockAction) => void
}

export const WorkspacePane = ({
  workspace,
  authoringEnabled = true,
  selectedWidgetId,
  onSelectWidget,
  onConfigureWidget,
  onDuplicateWidget,
  onDeleteWidget,
  onMoveWidgetToIndex,
  onSpanChange,
  onRowSpanChange,
  onWidgetChange,
  onBlockAction,
}: WorkspacePaneProps) => {
  const widgets = useMemo(() => getOrderedWidgetEntries(workspace), [workspace])
  const placements = useMemo(() => computeGridPlacements(widgets), [widgets])
  const placementsByWidgetId = useMemo(
    () => new Map(placements.map((placement) => [placement.widgetId, placement])),
    [placements],
  )
  const itemRefs = useRef(new Map<WidgetId, HTMLDivElement>())
  const zoneRefs = useRef(new Map<string, HTMLDivElement>())
  const [draggingWidgetId, setDraggingWidgetId] = useState<WidgetId>()
  const [dropIndicator, setDropIndicator] = useState<{ widgetId?: WidgetId; placement?: 'before' | 'after' }>({})
  const [hoveredEmptyZoneId, setHoveredEmptyZoneId] = useState<string>()
  const dropIndicatorRef = useRef<typeof dropIndicator>({})
  const hoveredEmptyZoneIdRef = useRef<string>()
  const widgetsRef = useRef(widgets)
  const emptyDropZonesRef = useRef<EmptyGridDropZone[]>([])
  const draggingEntry = useMemo(
    () => widgets.find((entry) => entry.widget.id === draggingWidgetId),
    [draggingWidgetId, widgets],
  )
  const stationaryWidgets = useMemo(
    () => widgets.filter((entry) => entry.widget.id !== draggingWidgetId),
    [draggingWidgetId, widgets],
  )
  const stationaryPlacements = useMemo(
    () => placements.filter((placement) => placement.widgetId !== draggingWidgetId),
    [draggingWidgetId, placements],
  )
  const emptyDropZones = useMemo(() => {
    if (!authoringEnabled || !draggingEntry) {
      return []
    }

    const minSpan = clampGridSpan(draggingEntry.widget.layout?.span ?? 12)
    const minRowSpan = clampGridRowSpan(draggingEntry.widget.layout?.rowSpan ?? 6)
    return computeEmptyGridDropZonesFromPlacements(stationaryPlacements, stationaryWidgets.length, {
      minSpan,
      minRowSpan,
      trailingRows: minRowSpan + 2,
    })
  }, [authoringEnabled, draggingEntry, stationaryPlacements, stationaryWidgets.length])
  const emptyDropZoneRowCount = useMemo(() => {
    if (!authoringEnabled || !draggingEntry) {
      return 0
    }

    return emptyDropZones.reduce((maxRow, zone) => Math.max(maxRow, zone.rowStart + zone.rowSpan - 1), 0)
  }, [authoringEnabled, draggingEntry, emptyDropZones])
  const stationaryRowCount = useMemo(
    () =>
      stationaryPlacements.reduce(
        (maxRow, placement) => Math.max(maxRow, placement.rowStart + placement.rowSpan - 1),
        0,
      ),
    [stationaryPlacements],
  )
  const dragGridRowCount = Math.max(stationaryRowCount, emptyDropZoneRowCount)
  const dragGridMinHeight =
    draggingEntry && dragGridRowCount > 0
      ? dragGridRowCount * WORKSPACE_GRID_AUTO_ROW + (dragGridRowCount - 1) * WORKSPACE_GRID_GAP
      : undefined

  useEffect(() => {
    widgetsRef.current = widgets
    emptyDropZonesRef.current = emptyDropZones
  }, [emptyDropZones, widgets])

  const setDocumentUserSelect = (value?: string) => {
    if (value) {
      document.body.style.setProperty('user-select', value)
      return
    }

    document.body.style.removeProperty('user-select')
  }

  const getDropZoneStyle = (columnStart: number, columnSpan: number, rowStart: number, rowSpan: number) => ({
    left: `calc(((100% - ${WORKSPACE_GRID_GAP * (WORKSPACE_GRID_COLUMNS - 1)}px) / ${WORKSPACE_GRID_COLUMNS}) * ${
      columnStart - 1
    } + ${WORKSPACE_GRID_GAP * (columnStart - 1)}px)`,
    width: `calc(((100% - ${WORKSPACE_GRID_GAP * (WORKSPACE_GRID_COLUMNS - 1)}px) / ${WORKSPACE_GRID_COLUMNS}) * ${columnSpan} + ${
      WORKSPACE_GRID_GAP * (columnSpan - 1)
    }px)`,
    top: `calc((${WORKSPACE_GRID_AUTO_ROW}px + ${WORKSPACE_GRID_GAP}px) * ${rowStart - 1})`,
    height: `calc(${WORKSPACE_GRID_AUTO_ROW}px * ${rowSpan} + ${WORKSPACE_GRID_GAP}px * ${rowSpan - 1})`,
  })

  const handleDropToTarget = (
    targetWidgetId: WidgetId,
    placement: 'before' | 'after',
    sourceWidgetId = draggingWidgetId,
  ) => {
    if (!sourceWidgetId || sourceWidgetId === targetWidgetId) {
      setDraggingWidgetId(undefined)
      setDropIndicator({})
      setHoveredEmptyZoneId(undefined)
      return
    }

    const orderedIds = widgetsRef.current.map((entry) => entry.widget.id)
    const sourceIndex = orderedIds.indexOf(sourceWidgetId)
    const targetIndex = orderedIds.indexOf(targetWidgetId)

    if (sourceIndex === -1 || targetIndex === -1) {
      setDraggingWidgetId(undefined)
      setDropIndicator({})
      return
    }

    let nextIndex = placement === 'before' ? targetIndex : targetIndex + 1
    if (sourceIndex < nextIndex) {
      nextIndex -= 1
    }

    onMoveWidgetToIndex(sourceWidgetId, nextIndex)
    const sourceWidget = widgetsRef.current.find((entry) => entry.widget.id === sourceWidgetId)?.widget
    if (sourceWidget && (sourceWidget.layout?.colStart || sourceWidget.layout?.rowStart)) {
      onWidgetChange(sourceWidgetId, {
        ...sourceWidget,
        layout: {
          ...sourceWidget.layout,
          order: nextIndex,
          colStart: undefined,
          rowStart: undefined,
        },
      })
    }
    setDraggingWidgetId(undefined)
    setDropIndicator({})
    setHoveredEmptyZoneId(undefined)
  }

  const handleDropToEmptyZone = (zone: EmptyGridDropZone, sourceWidgetId = draggingWidgetId) => {
    if (!sourceWidgetId) {
      return
    }

    onMoveWidgetToIndex(sourceWidgetId, zone.targetIndex)
    const sourceWidget = widgetsRef.current.find((entry) => entry.widget.id === sourceWidgetId)?.widget
    if (sourceWidget) {
      onWidgetChange(sourceWidgetId, {
        ...sourceWidget,
        layout: {
          ...sourceWidget.layout,
          order: zone.targetIndex,
          colStart: zone.colStart,
          rowStart: zone.rowStart,
        },
      })
    }
    onSpanChange(sourceWidgetId, zone.colSpan)
    onRowSpanChange(sourceWidgetId, zone.rowSpan)
    setDraggingWidgetId(undefined)
    setDropIndicator({})
    setHoveredEmptyZoneId(undefined)
  }

  const clearDragState = () => {
    setDraggingWidgetId(undefined)
    dropIndicatorRef.current = {}
    hoveredEmptyZoneIdRef.current = undefined
    setDropIndicator({})
    setHoveredEmptyZoneId(undefined)
    setDocumentUserSelect()
  }

  const updateDropIndicator = (next: typeof dropIndicator) => {
    dropIndicatorRef.current = next
    setDropIndicator(next)
  }

  const updateHoveredEmptyZoneId = (next?: string) => {
    hoveredEmptyZoneIdRef.current = next
    setHoveredEmptyZoneId(next)
  }

  const setItemRef = (widgetId: WidgetId, node: HTMLDivElement | null) => {
    if (node) {
      itemRefs.current.set(widgetId, node)
      return
    }

    itemRefs.current.delete(widgetId)
  }

  const setZoneRef = (zoneId: string, node: HTMLDivElement | null) => {
    if (node) {
      zoneRefs.current.set(zoneId, node)
      return
    }

    zoneRefs.current.delete(zoneId)
  }

  const rectContainsPoint = (rect: DOMRect, clientX: number, clientY: number) =>
    clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom

  const getZoneAtPoint = (clientX: number, clientY: number) => {
    const candidates: Array<{ zone: EmptyGridDropZone; rect: DOMRect; distance: number }> = []

    for (const zone of emptyDropZonesRef.current) {
      const node = zoneRefs.current.get(zone.id)
      if (!node) continue
      const rect = node.getBoundingClientRect()
      if (rectContainsPoint(rect, clientX, clientY)) {
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        const distance = (centerX - clientX) ** 2 + (centerY - clientY) ** 2
        candidates.push({ zone, rect, distance })
      }
    }

    candidates.sort((left, right) => left.distance - right.distance)
    return candidates[0]?.zone
  }

  const getItemTargetAtPoint = (clientX: number, clientY: number, sourceWidgetId: WidgetId) => {
    for (const { widget } of widgetsRef.current) {
      if (widget.id === sourceWidgetId) continue
      const node = itemRefs.current.get(widget.id)
      if (!node) continue
      const rect = node.getBoundingClientRect()
      if (!rectContainsPoint(rect, clientX, clientY)) {
        continue
      }

      const placement =
        clientY < rect.top + rect.height / 2 && rect.height > 160
          ? 'before'
          : clientX < rect.left + rect.width / 2 && rect.width > 280
            ? 'before'
            : 'after'

      return {
        widgetId: widget.id,
        placement,
      }
    }

    return undefined
  }

  const beginPointerDrag = (widgetId: WidgetId) => (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!authoringEnabled) return

    event.preventDefault()
    event.stopPropagation()
    onSelectWidget(widgetId)
    setDraggingWidgetId(widgetId)
    updateDropIndicator({})
    updateHoveredEmptyZoneId(undefined)
    setDocumentUserSelect('none')

    const handleMove = (moveEvent: PointerEvent) => {
      const emptyZone = getZoneAtPoint(moveEvent.clientX, moveEvent.clientY)
      if (emptyZone) {
        updateDropIndicator({})
        updateHoveredEmptyZoneId(emptyZone.id)
        return
      }

      const itemTarget = getItemTargetAtPoint(moveEvent.clientX, moveEvent.clientY, widgetId)
      if (itemTarget) {
        updateDropIndicator(itemTarget)
        updateHoveredEmptyZoneId(undefined)
        return
      }

      updateDropIndicator({})
      updateHoveredEmptyZoneId(undefined)
    }

    const handleUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)

      const activeEmptyZone =
        hoveredEmptyZoneIdRef.current
          ? emptyDropZonesRef.current.find((zone) => zone.id === hoveredEmptyZoneIdRef.current)
          : undefined
      if (activeEmptyZone) {
        handleDropToEmptyZone(activeEmptyZone, widgetId)
        setDocumentUserSelect()
        return
      }

      const emptyZone = getZoneAtPoint(upEvent.clientX, upEvent.clientY)
      if (emptyZone) {
        handleDropToEmptyZone(emptyZone, widgetId)
        setDocumentUserSelect()
        return
      }

      if (dropIndicatorRef.current.widgetId && dropIndicatorRef.current.placement) {
        handleDropToTarget(
          dropIndicatorRef.current.widgetId,
          dropIndicatorRef.current.placement,
          widgetId,
        )
        setDocumentUserSelect()
        return
      }

      const itemTarget = getItemTargetAtPoint(upEvent.clientX, upEvent.clientY, widgetId)
      if (itemTarget) {
        handleDropToTarget(itemTarget.widgetId, itemTarget.placement, widgetId)
        setDocumentUserSelect()
        return
      }

      clearDragState()
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
  }

  return (
    <Flex vertical gap={18} data-testid="workspace-pane">
      <div
        data-testid="workspace-grid"
        onDragOver={(event) => {
          if (!authoringEnabled || !draggingWidgetId) return
          event.preventDefault()
          if (event.target === event.currentTarget) {
            setDropIndicator({})
            setHoveredEmptyZoneId(undefined)
          }
        }}
        onDrop={(event) => {
          if (!authoringEnabled || !draggingWidgetId) return
          event.preventDefault()
          onMoveWidgetToIndex(draggingWidgetId, widgets.length)
          setDraggingWidgetId(undefined)
          setDropIndicator({})
          setHoveredEmptyZoneId(undefined)
        }}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
          gridAutoRows: `${WORKSPACE_GRID_AUTO_ROW}px`,
          gap: WORKSPACE_GRID_GAP,
          alignItems: 'stretch',
          position: 'relative',
          minHeight: dragGridMinHeight,
        }}
      >
        {authoringEnabled && draggingEntry ? (
          <div
            aria-hidden="true"
            data-testid="workspace-empty-drop-layer"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 0,
            }}
          >
            {emptyDropZones.map((zone) => {
              const hovered = hoveredEmptyZoneId === zone.id

              return (
                <div
                  ref={(node) => setZoneRef(zone.id, node)}
                  key={zone.id}
                  data-testid="workspace-empty-drop-zone"
                  data-active={hovered ? 'true' : 'false'}
                  onDragOver={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    setDropIndicator({})
                    setHoveredEmptyZoneId(zone.id)
                  }}
                  onDragLeave={(event) => {
                    event.stopPropagation()
                    if (
                      event.relatedTarget &&
                      (event.currentTarget as HTMLDivElement).contains(event.relatedTarget as Node)
                    ) {
                      return
                    }
                    setHoveredEmptyZoneId((current) => (current === zone.id ? undefined : current))
                  }}
                  onDrop={(event) => {
                    if (!draggingWidgetId) return
                    event.preventDefault()
                    event.stopPropagation()
                    handleDropToEmptyZone(zone)
                  }}
                  data-zone-id={zone.id}
                  data-col-start={String(zone.colStart)}
                  data-row-start={String(zone.rowStart)}
                  data-col-span={String(zone.colSpan)}
                  data-row-span={String(zone.rowSpan)}
                  style={{
                    position: 'absolute',
                    pointerEvents: 'auto',
                    borderRadius: 6,
                    border: hovered
                      ? '2px dashed rgba(22,119,255,0.55)'
                      : '2px solid transparent',
                    background: hovered ? 'rgba(22,119,255,0.12)' : 'transparent',
                    boxShadow: hovered ? '0 12px 28px rgba(22,119,255,0.12)' : 'none',
                    transition: 'border-color 180ms ease, background 180ms ease, box-shadow 180ms ease',
                    ...getDropZoneStyle(zone.colStart, zone.colSpan, zone.rowStart, zone.rowSpan),
                  }}
                />
              )
            })}
          </div>
        ) : null}

        {widgets.map(({ region, widget }) => {
          const span = clampGridSpan(widget.layout?.span ?? 12)
          const rowSpan = clampGridRowSpan(widget.layout?.rowSpan ?? 6)
          const isDropTarget = dropIndicator.widgetId === widget.id
          const placement = placementsByWidgetId.get(widget.id)

          return (
            <div
              ref={(node) => setItemRef(widget.id, node)}
              key={widget.id}
              data-testid={`workspace-item-${widget.id}`}
              data-span={String(span)}
              data-row-span={String(rowSpan)}
              data-order={String(widget.layout?.order ?? 0)}
              data-col-start={String(placement?.colStart ?? '')}
              data-grid-row-start={String(placement?.rowStart ?? '')}
              data-widget-id={widget.id}
              data-drop-target={isDropTarget ? 'true' : 'false'}
              onDragOver={(event) => {
                if (!authoringEnabled || !draggingWidgetId || draggingWidgetId === widget.id) return
                event.preventDefault()
                event.stopPropagation()
                const rect = (event.currentTarget as HTMLDivElement).getBoundingClientRect()
                const placement =
                  event.clientY < rect.top + rect.height / 2 && rect.height > 160
                    ? 'before'
                    : event.clientX < rect.left + rect.width / 2 && rect.width > 280
                      ? 'before'
                      : 'after'
                setDropIndicator({ widgetId: widget.id, placement })
              }}
              onDrop={(event) => {
                event.preventDefault()
                event.stopPropagation()
                handleDropToTarget(widget.id, dropIndicator.placement ?? 'after')
              }}
              style={{
                gridColumn: placement
                  ? `${placement.colStart} / span ${placement.colSpan}`
                  : `span ${span}`,
                gridRow: placement
                  ? `${placement.rowStart} / span ${placement.rowSpan}`
                  : `span ${rowSpan}`,
                transition: 'grid-column 220ms ease, grid-row 220ms ease, transform 220ms ease',
                minHeight: 0,
                position: 'relative',
                zIndex: 1,
              }}
            >
              {isDropTarget ? (
                <div
                  style={{
                    position: 'absolute',
                    inset: dropIndicator.placement === 'before' ? '0 0 auto 0' : 'auto 0 0 0',
                    height: 10,
                    borderRadius: 999,
                    background: 'rgba(22,119,255,0.18)',
                    border: '1px dashed rgba(22,119,255,0.45)',
                    zIndex: 1,
                  }}
                />
              ) : null}

              <WorkbenchBlockShell
                widget={widget}
                authoringEnabled={authoringEnabled}
                selected={selectedWidgetId === widget.id}
                dragging={draggingWidgetId === widget.id}
                onSelect={() => authoringEnabled && onSelectWidget(widget.id)}
                onConfigure={() => authoringEnabled && onConfigureWidget(widget.id)}
                onDuplicate={() => authoringEnabled && onDuplicateWidget(widget.id)}
                onDelete={() => authoringEnabled && onDeleteWidget(widget.id)}
                onDragHandlePointerDown={beginPointerDrag(widget.id)}
                onSizeChange={(nextSpan, nextRowSpan) => {
                  if (!authoringEnabled) return
                  onSpanChange(widget.id, nextSpan)
                  onRowSpanChange(widget.id, nextRowSpan)
                }}
              >
                <Flex vertical gap={12} style={{ height: '100%' }}>
                  <Typography.Text type="secondary">区域：{region}</Typography.Text>
                  <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                    <WidgetRenderer
                      widget={widget}
                      workspaceId={workspace.id}
                      onWidgetChange={(nextWidget) => onWidgetChange(widget.id, nextWidget)}
                      onBlockAction={onBlockAction}
                    />
                  </div>
                </Flex>
              </WorkbenchBlockShell>
            </div>
          )
        })}
      </div>
    </Flex>
  )
}
