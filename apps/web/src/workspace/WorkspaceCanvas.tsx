import { Button, Flex, Space } from 'antd'
import { CloseOutlined, SaveOutlined } from '@ant-design/icons'
import type { BlockAction, WidgetId, WidgetSchema, WorkspaceSession } from '../shared/protocols'
import { WorkspacePane } from './WorkspacePane'

interface WorkspaceCanvasProps {
  workspace: WorkspaceSession
  onHide: () => void
  onSaveToMyWorkbench: () => void
  onWidgetChange: (widgetId: WidgetId, nextWidget: WidgetSchema) => void
  onBlockAction?: (action: BlockAction) => void
}

export const WorkspaceCanvas = ({
  workspace,
  onHide,
  onSaveToMyWorkbench,
  onWidgetChange,
  onBlockAction,
}: WorkspaceCanvasProps) => {
  return (
    <div
      data-testid="workspace-canvas"
      style={{
        height: '100%',
        padding: 20,
        borderRadius: 6,
        background:
          'radial-gradient(circle at top center, rgba(255,255,255,0.98), rgba(241,247,255,0.92) 45%, rgba(237,243,251,0.94) 100%)',
        overflow: 'hidden',
      }}
    >
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <div />
        <Space>
          <Button icon={<SaveOutlined />} onClick={onSaveToMyWorkbench} data-testid="save-to-my-workbench">
            保存到我的工作台
          </Button>
          <Button icon={<CloseOutlined />} onClick={onHide}>
            收起工作台
          </Button>
        </Space>
      </Flex>

      <div style={{ height: 'calc(100% - 64px)', minHeight: 0, overflowY: 'auto', paddingRight: 6 }}>
        <WorkspacePane
          workspace={workspace}
          authoringEnabled={false}
          onSelectWidget={() => {}}
          onConfigureWidget={() => {}}
          onDuplicateWidget={() => {}}
          onDeleteWidget={() => {}}
          onMoveWidgetToIndex={() => {}}
          onSpanChange={() => {}}
          onRowSpanChange={() => {}}
          onWidgetChange={onWidgetChange}
          onBlockAction={onBlockAction}
        />
      </div>
    </div>
  )
}
