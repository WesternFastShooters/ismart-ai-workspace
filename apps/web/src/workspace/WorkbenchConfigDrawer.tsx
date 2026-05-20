import { Button, Divider, Flex, Modal, Slider, Tag, Typography } from 'antd'
import {
  VerticalAlignBottomOutlined,
  VerticalAlignTopOutlined,
} from '@ant-design/icons'
import type { RegionId, WidgetSchema } from '../shared/protocols'
import {
  WORKSPACE_GRID_MAX_ROW_SPAN,
  WORKSPACE_GRID_MAX_SPAN,
  WORKSPACE_GRID_MIN_ROW_SPAN,
  WORKSPACE_GRID_MIN_SPAN,
} from './gridLayout'

interface WorkbenchConfigDrawerProps {
  region: RegionId
  widget: WidgetSchema
  onClose: () => void
  onSpanChange: (span: number) => void
  onRowSpanChange: (rowSpan: number) => void
  onMoveUp: () => void
  onMoveDown: () => void
}

export const WorkbenchConfigDrawer = ({
  region,
  widget,
  onClose,
  onSpanChange,
  onRowSpanChange,
  onMoveUp,
  onMoveDown,
}: WorkbenchConfigDrawerProps) => (
  <Modal
    open
    footer={null}
    title={null}
    onCancel={onClose}
    width={360}
    destroyOnHidden
    centered={false}
    styles={{
      content: {
        padding: 0,
        borderRadius: 16,
        overflow: 'hidden',
      },
      body: {
        padding: 20,
      },
    }}
    style={{
      top: 72,
    }}
  >
    <div
      data-testid="workbench-config-drawer"
      style={{
        minHeight: 520,
        maxHeight: 'calc(100vh - 144px)',
      }}
    >
      <Flex vertical style={{ height: '100%' }} gap={18}>
      <Flex justify="space-between" align="start" gap={12}>
        <div>
          <Typography.Text type="secondary">组件配置</Typography.Text>
          <Typography.Title level={4} style={{ margin: '6px 0 0' }}>
            {widget.title ?? widget.id}
          </Typography.Title>
        </div>
      </Flex>

      <Flex gap={8} wrap>
        <Tag color="blue">{widget.type}</Tag>
        <Tag>区域：{region}</Tag>
      </Flex>

      <Divider style={{ margin: 0 }} />

      <div>
        <Typography.Text strong>网格宽度</Typography.Text>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
          12 栏布局，最小宽度 {WORKSPACE_GRID_MIN_SPAN}，最大宽度 {WORKSPACE_GRID_MAX_SPAN}。
        </Typography.Paragraph>
        <Slider
          min={WORKSPACE_GRID_MIN_SPAN}
          max={WORKSPACE_GRID_MAX_SPAN}
          step={1}
          value={widget.layout?.span ?? WORKSPACE_GRID_MAX_SPAN}
          onChange={(value) => onSpanChange(Number(value))}
        />
      </div>

      <div>
        <Typography.Text strong>网格高度</Typography.Text>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
          行高按系统网格计算，最小 {WORKSPACE_GRID_MIN_ROW_SPAN} 行，最大 {WORKSPACE_GRID_MAX_ROW_SPAN} 行。
        </Typography.Paragraph>
        <Slider
          min={WORKSPACE_GRID_MIN_ROW_SPAN}
          max={WORKSPACE_GRID_MAX_ROW_SPAN}
          step={1}
          value={widget.layout?.rowSpan ?? WORKSPACE_GRID_MIN_ROW_SPAN}
          onChange={(value) => onRowSpanChange(Number(value))}
        />
      </div>

      <Divider style={{ margin: 0 }} />

      <Flex gap={8}>
        <Button icon={<VerticalAlignTopOutlined />} onClick={onMoveUp}>
          上移
        </Button>
        <Button icon={<VerticalAlignBottomOutlined />} onClick={onMoveDown}>
          下移
        </Button>
      </Flex>

      <div
        style={{
          marginTop: 'auto',
          padding: 16,
          borderRadius: 20,
          background: 'linear-gradient(180deg, rgba(246,250,255,0.92), rgba(239,246,255,0.82))',
        }}
      >
        <Typography.Text strong>当前布局</Typography.Text>
        <Typography.Paragraph type="secondary" style={{ margin: '8px 0 0' }}>
          宽度 span：{widget.layout?.span ?? WORKSPACE_GRID_MAX_SPAN}，高度 row span：
          {widget.layout?.rowSpan ?? WORKSPACE_GRID_MIN_ROW_SPAN}。
        </Typography.Paragraph>
      </div>
      </Flex>
    </div>
  </Modal>
)
