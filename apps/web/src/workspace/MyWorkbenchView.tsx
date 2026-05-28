import { useEffect, useMemo, useState } from 'react'
import { Empty, Flex, Switch, Tabs, Typography } from 'antd'
import type { PersonalWorkbenchSnapshot, WidgetId, WidgetSchema } from '../shared/protocols'
import { findWidgetById } from './gridLayout'
import { WorkbenchConfigDrawer } from './WorkbenchConfigDrawer'
import { WorkspacePane } from './WorkspacePane'

interface MyWorkbenchViewProps {
  snapshots: PersonalWorkbenchSnapshot[]
  activeSnapshot?: PersonalWorkbenchSnapshot
  onActivateSnapshot: (snapshotId: string) => void
  onModeChange: (snapshotId: string, mode: PersonalWorkbenchSnapshot['mode']) => void
  onDuplicateWidget: (snapshotId: string, widgetId: WidgetId) => void
  onDeleteWidget: (snapshotId: string, widgetId: WidgetId) => void
  onMoveWidget: (snapshotId: string, widgetId: WidgetId, direction: 'up' | 'down') => void
  onMoveWidgetToIndex: (snapshotId: string, widgetId: WidgetId, targetIndex: number) => void
  onSpanChange: (snapshotId: string, widgetId: WidgetId, span: number) => void
  onRowSpanChange: (snapshotId: string, widgetId: WidgetId, rowSpan: number) => void
  onWidgetChange: (snapshotId: string, widgetId: WidgetId, nextWidget: WidgetSchema) => void
}

export const MyWorkbenchView = ({
  snapshots,
  activeSnapshot,
  onActivateSnapshot,
  onModeChange,
  onDuplicateWidget,
  onDeleteWidget,
  onMoveWidget,
  onMoveWidgetToIndex,
  onSpanChange,
  onRowSpanChange,
  onWidgetChange,
}: MyWorkbenchViewProps) => {
  const [selectionState, setSelectionState] = useState<{
    scopeKey?: string
    selectedWidgetId?: WidgetId
    configuringWidgetId?: WidgetId
  }>({})

  const authoringEnabled = activeSnapshot?.mode === 'edit'
  const scopeKey = useMemo(
    () => (activeSnapshot ? `${activeSnapshot.id}:${activeSnapshot.mode}` : undefined),
    [activeSnapshot],
  )
  const selectedWidgetId =
    selectionState.scopeKey === scopeKey ? selectionState.selectedWidgetId : undefined
  const configuringWidgetId =
    selectionState.scopeKey === scopeKey ? selectionState.configuringWidgetId : undefined
  const configuringEntry = activeSnapshot ? findWidgetById(activeSnapshot, configuringWidgetId) : undefined
  const configuringRegion = configuringEntry?.region
  const configuringWidget = configuringEntry?.widget

  useEffect(() => {
    if (!authoringEnabled || !selectedWidgetId) {
      return
    }

    const handleWindowPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Element)) {
        return
      }

      if (
        target.closest('[data-testid^="workbench-block-"]') ||
        target.closest('.ant-modal-root') ||
        target.closest('.ant-dropdown') ||
        target.closest('.ant-select-dropdown')
      ) {
        return
      }

      setSelectionState((current) => ({
        ...current,
        selectedWidgetId: undefined,
        configuringWidgetId: undefined,
      }))
    }

    window.addEventListener('pointerdown', handleWindowPointerDown, true)
    return () => {
      window.removeEventListener('pointerdown', handleWindowPointerDown, true)
    }
  }, [authoringEnabled, selectedWidgetId])

  if (!activeSnapshot) {
    return (
      <div
        data-testid="my-workbench-empty"
        style={{
          height: '100%',
          padding: 24,
          borderRadius: 6,
          background: 'rgba(255,255,255,0.78)',
          overflow: 'hidden',
        }}
      >
        <Empty description="先从 AI 工作台保存一个副本到我的工作台" />
      </div>
    )
  }

  return (
    <div
      data-testid="my-workbench-view"
      style={{
        height: '100%',
        padding: 20,
        borderRadius: 6,
        background: 'radial-gradient(circle at top center, rgba(255,255,255,0.98), rgba(241,247,255,0.92) 45%, rgba(237,243,251,0.94) 100%)',
        overflow: 'hidden',
      }}
    >
      <Flex vertical gap={16} style={{ height: '100%', minHeight: 0 }}>
        <Flex justify="space-between" align="center">
          <div>
            <Typography.Title level={3} style={{ margin: 0 }}>
              我的工作台
            </Typography.Title>
            <Typography.Text type="secondary">保存 AI 生成的工作台副本，并在编辑模式中继续调整布局。</Typography.Text>
          </div>
          <Flex align="center" gap={10}>
            <Typography.Text>{authoringEnabled ? '编辑' : '预览'}</Typography.Text>
            <Switch
              checked={authoringEnabled}
              checkedChildren="编辑"
              unCheckedChildren="预览"
              onChange={(checked) => onModeChange(activeSnapshot.id, checked ? 'edit' : 'preview')}
              data-testid="my-workbench-mode-switch"
            />
          </Flex>
        </Flex>

        <div style={{ minHeight: 0, flex: 1, overflow: 'hidden' }}>
          <Tabs
            activeKey={activeSnapshot.id}
            onChange={onActivateSnapshot}
            items={snapshots.map((snapshot) => ({
              key: snapshot.id,
              label: snapshot.title,
            }))}
            more={{ trigger: 'click' }}
            tabBarGutter={8}
            data-testid="my-workbench-tabs"
          />

          <div
            data-testid="my-workbench-canvas"
            style={{
              height: 'calc(100% - 56px)',
              minHeight: 0,
              overflowY: 'auto',
              padding: '14px 10px 18px 12px',
            }}
          >
            <WorkspacePane
              workspace={activeSnapshot}
              authoringEnabled={authoringEnabled}
              selectedWidgetId={selectedWidgetId}
              onSelectWidget={(widgetId) =>
                setSelectionState({ scopeKey, selectedWidgetId: widgetId, configuringWidgetId })
              }
              onConfigureWidget={(widgetId) =>
                setSelectionState({ scopeKey, selectedWidgetId, configuringWidgetId: widgetId })
              }
              onDuplicateWidget={(widgetId) => onDuplicateWidget(activeSnapshot.id, widgetId)}
              onDeleteWidget={(widgetId) => onDeleteWidget(activeSnapshot.id, widgetId)}
              onMoveWidgetToIndex={(widgetId, targetIndex) =>
                onMoveWidgetToIndex(activeSnapshot.id, widgetId, targetIndex)
              }
              onSpanChange={(widgetId, span) => onSpanChange(activeSnapshot.id, widgetId, span)}
              onRowSpanChange={(widgetId, rowSpan) => onRowSpanChange(activeSnapshot.id, widgetId, rowSpan)}
              onWidgetChange={(widgetId, nextWidget) => onWidgetChange(activeSnapshot.id, widgetId, nextWidget)}
            />
          </div>
        </div>
      </Flex>

      {authoringEnabled && configuringWidget && configuringRegion ? (
        <WorkbenchConfigDrawer
          region={configuringRegion}
          widget={configuringWidget}
          onClose={() =>
            setSelectionState({ scopeKey, selectedWidgetId, configuringWidgetId: undefined })
          }
          onSpanChange={(span) => onSpanChange(activeSnapshot.id, configuringWidget.id, span)}
          onRowSpanChange={(rowSpan) => onRowSpanChange(activeSnapshot.id, configuringWidget.id, rowSpan)}
          onMoveUp={() => onMoveWidget(activeSnapshot.id, configuringWidget.id, 'up')}
          onMoveDown={() => onMoveWidget(activeSnapshot.id, configuringWidget.id, 'down')}
        />
      ) : null}
    </div>
  )
}
