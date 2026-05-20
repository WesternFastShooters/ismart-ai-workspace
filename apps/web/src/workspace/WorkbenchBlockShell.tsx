import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type PropsWithChildren } from 'react'
import {
  CopyOutlined,
  DeleteOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import { Button, Dropdown, Flex, Space, Tag, Typography } from 'antd'
import type { WidgetSchema } from '../shared/protocols'
import {
  clampGridRowSpan,
  clampGridSpan,
  WORKSPACE_GRID_AUTO_ROW,
  WORKSPACE_GRID_COLUMNS,
  WORKSPACE_GRID_GAP,
} from './gridLayout'

interface WorkbenchBlockShellProps extends PropsWithChildren {
  widget: WidgetSchema
  selected: boolean
  authoringEnabled?: boolean
  dragging?: boolean
  onSelect: () => void
  onConfigure: () => void
  onDuplicate: () => void
  onDelete: () => void
  onDragHandlePointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void
  onSizeChange: (span: number, rowSpan: number) => void
}

type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se'

const handleStyle = (position: CSSProperties) => ({
  position: 'absolute' as const,
  width: 16,
  height: 16,
  borderRadius: 999,
  background: '#1677ff',
  border: '3px solid #fff',
  boxShadow: '0 4px 12px rgba(22,119,255,0.25)',
  zIndex: 4,
  ...position,
})

const dragDots = Array.from({ length: 6 })

const cornerDirectionLabel: Record<ResizeHandle, string> = {
  nw: '左上',
  ne: '右上',
  sw: '左下',
  se: '右下',
}

export const WorkbenchBlockShell = ({
  widget,
  selected,
  authoringEnabled = true,
  dragging = false,
  onSelect,
  onConfigure,
  onDuplicate,
  onDelete,
  onDragHandlePointerDown,
  onSizeChange,
  children,
}: WorkbenchBlockShellProps) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState(false)
  const [resizing, setResizing] = useState(false)

  const showSelectedChrome = authoringEnabled && (selected || resizing || dragging)
  const showHoveredChrome = authoringEnabled && hovered && !showSelectedChrome
  const showChrome = showSelectedChrome || showHoveredChrome
  const currentSpan = widget.layout?.span ?? 12
  const currentRowSpan = widget.layout?.rowSpan ?? 6

  const startResize = (handle: ResizeHandle) => (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (!authoringEnabled) return
    event.preventDefault()
    event.stopPropagation()
    onSelect()

    const gridElement = rootRef.current?.closest('[data-testid="workspace-grid"]') as HTMLElement | null
    const gridWidth = gridElement?.getBoundingClientRect().width ?? rootRef.current?.getBoundingClientRect().width ?? 1
    const columnWidth =
      (gridWidth - WORKSPACE_GRID_GAP * (WORKSPACE_GRID_COLUMNS - 1)) / WORKSPACE_GRID_COLUMNS
    const widthUnit = columnWidth + WORKSPACE_GRID_GAP
    const heightUnit = WORKSPACE_GRID_AUTO_ROW + WORKSPACE_GRID_GAP
    const startX = event.clientX
    const startY = event.clientY
    const startSpan = currentSpan
    const startRowSpan = currentRowSpan

    setResizing(true)
    document.body.style.userSelect = 'none'

    const handleMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX
      const deltaY = moveEvent.clientY - startY
      const deltaColumns = Math.round(deltaX / widthUnit)
      const deltaRows = Math.round(deltaY / heightUnit)
      const spanDelta = handle.includes('e') ? deltaColumns : -deltaColumns
      const rowDelta = handle.includes('s') ? deltaRows : -deltaRows

      onSizeChange(clampGridSpan(startSpan + spanDelta), clampGridRowSpan(startRowSpan + rowDelta))
    }

    const handleUp = () => {
      setResizing(false)
      document.body.style.userSelect = ''
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
  }

  return (
    <div
      ref={rootRef}
      onClick={authoringEnabled ? onSelect : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative',
        minHeight: '100%',
        height: '100%',
        borderRadius: 6,
        padding: 0,
        background: 'rgba(255,255,255,0.96)',
        border: showSelectedChrome
          ? '2px solid rgba(22,119,255,0.82)'
          : showHoveredChrome
            ? '2px solid rgba(22,119,255,0.36)'
            : '1px solid rgba(15, 108, 189, 0.12)',
        boxShadow: showSelectedChrome
          ? '0 18px 34px rgba(22,119,255,0.16)'
          : showHoveredChrome
            ? '0 14px 28px rgba(22,119,255,0.08)'
            : '0 12px 28px rgba(15, 76, 129, 0.08)',
        transition: 'border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease',
        cursor: authoringEnabled ? (dragging ? 'grabbing' : 'pointer') : 'default',
        overflow: 'visible',
        display: 'flex',
        flexDirection: 'column',
      }}
      data-testid={`workbench-block-${widget.id}`}
      data-selected={selected ? 'true' : 'false'}
      data-hovered={hovered ? 'true' : 'false'}
      data-dragging={dragging ? 'true' : 'false'}
      data-resizing={resizing ? 'true' : 'false'}
    >
      {showChrome ? (
        <>
          <div
            style={{
              position: 'absolute',
              top: -10,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 3,
            }}
          >
            <div
              role="button"
              tabIndex={0}
              onPointerDown={onDragHandlePointerDown}
              onClick={(event) => event.stopPropagation()}
              aria-label="拖拽组件"
              data-testid={`drag-handle-${widget.id}`}
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                border: 'none',
                background: 'rgba(255,255,255,0.92)',
                boxShadow: '0 8px 18px rgba(15,76,129,0.12)',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 4px)',
                gap: 3,
                placeContent: 'center',
                cursor: dragging ? 'grabbing' : 'grab',
              }}
            >
              {dragDots.map((_, index) => (
                <span
                  key={index}
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 999,
                    background: '#8c8c8c',
                  }}
                />
              ))}
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              zIndex: 3,
            }}
          >
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  {
                    key: 'configure',
                    label: '配置',
                    icon: <SettingOutlined />,
                    onClick: onConfigure,
                  },
                  {
                    key: 'duplicate',
                    label: '复制',
                    icon: <CopyOutlined />,
                    onClick: onDuplicate,
                  },
                  {
                    key: 'delete',
                    label: '删除',
                    icon: <DeleteOutlined />,
                    danger: true,
                    onClick: onDelete,
                  },
                ],
              }}
            >
              <Button
                type="text"
                size="small"
                icon={<SettingOutlined />}
                aria-label="组件设置"
                onClick={(event) => event.stopPropagation()}
              />
            </Dropdown>
          </div>
        </>
      ) : null}

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minHeight: 0,
          height: '100%',
          padding: '30px 20px 20px',
          borderRadius: 'inherit',
          overflow: 'hidden',
        }}
      >
        <Flex justify="space-between" align="center" gap={12} style={{ marginBottom: 16, flexShrink: 0 }}>
          <Space size={10}>
            <Tag color="blue">{widget.id}</Tag>
            <div>
              {widget.title ? (
                <Typography.Text strong style={{ fontSize: 18 }}>
                  {widget.title}
                </Typography.Text>
              ) : null}
            </div>
          </Space>
        </Flex>

        <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>{children}</div>
      </div>

      {authoringEnabled && selected ? (
        (['nw', 'ne', 'sw', 'se'] as ResizeHandle[]).map((handle) => {
          const styleByHandle: Record<ResizeHandle, CSSProperties> = {
            nw: { top: -8, left: -8, cursor: 'nwse-resize' },
            ne: { top: -8, right: -8, cursor: 'nesw-resize' },
            sw: { bottom: -8, left: -8, cursor: 'nesw-resize' },
            se: { bottom: -8, right: -8, cursor: 'nwse-resize' },
          }

          return (
            <span
              key={handle}
              role="button"
              tabIndex={0}
              aria-label={`调整组件尺寸-${cornerDirectionLabel[handle]}`}
              data-testid={`resize-handle-${handle}-${widget.id}`}
              onPointerDown={startResize(handle)}
              onClick={(event) => event.stopPropagation()}
              style={handleStyle(styleByHandle[handle])}
            />
          )
        })
      ) : null}
    </div>
  )
}
