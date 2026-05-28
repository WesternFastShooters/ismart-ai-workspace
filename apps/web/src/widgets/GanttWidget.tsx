import { Card, Flex, Input, Progress, Tag, Typography } from 'antd'
import type { BlockAction, GanttSlicePayload } from '../shared/protocols'

const statusColor: Record<string, string> = {
  planned: '#1677ff',
  in_progress: '#faad14',
  review: '#722ed1',
  done: '#52c41a',
}

const statusLabel: Record<string, string> = {
  planned: '规划中',
  in_progress: '进行中',
  review: '评审中',
  done: '已完成',
}

const asItems = (payload: GanttSlicePayload) =>
  Array.isArray(payload.data.items) ? payload.data.items : []

export const GanttWidget = ({
  payload,
  widgetId,
  workspaceId,
  onBlockAction,
}: {
  payload: GanttSlicePayload
  widgetId: string
  workspaceId?: string
  onBlockAction?: (action: BlockAction) => void
}) => {
  const items = [...asItems(payload)].sort((left, right) => left.startDate.localeCompare(right.startDate))
  const entity = payload.meta?.entity ?? 'record'

  return (
    <Card size="small" data-testid="gantt-widget" style={{ borderRadius: 18, boxShadow: '0 12px 24px rgba(15, 76, 129, 0.08)' }}>
      <Flex vertical gap={12}>
        {items.map((item) => (
          <Card key={item.id} size="small" style={{ borderRadius: 14 }} styles={{ body: { padding: 14 } }}>
            <Flex vertical gap={10}>
              <Flex justify="space-between" align="center" gap={12}>
                <Typography.Text strong>{item.title}</Typography.Text>
                <Tag color={statusColor[item.status] ?? 'default'}>{statusLabel[item.status] ?? item.status}</Tag>
              </Flex>
              <Typography.Text type="secondary">
                {[item.projectName, item.ownerName].filter(Boolean).join(' · ')}
              </Typography.Text>
              <Progress percent={item.progress ?? 0} size="small" />
              <Flex gap={12} wrap>
                <label style={{ minWidth: 180 }}>
                  <Typography.Text type="secondary">开始日期</Typography.Text>
                  <Input
                    type="date"
                    defaultValue={item.startDate}
                    onBlur={(event) => {
                      const startDate = event.target.value || item.startDate
                      const endDate = item.endDate
                      if (startDate === item.startDate && endDate === item.endDate) return
                      onBlockAction?.({
                        actionType: 'schedule_move_committed',
                        rendererType: payload.rendererType,
                        dataShape: payload.dataShape,
                        widgetId,
                        workspaceId,
                        target: {
                          entity,
                          id: item.id,
                        },
                        payload: {
                          startDate,
                          endDate,
                          rowVersion: item.version,
                        },
                      })
                    }}
                  />
                </label>
                <label style={{ minWidth: 180 }}>
                  <Typography.Text type="secondary">结束日期</Typography.Text>
                  <Input
                    type="date"
                    defaultValue={item.endDate}
                    onBlur={(event) => {
                      const endDate = event.target.value || item.endDate
                      const startDate = item.startDate
                      if (startDate === item.startDate && endDate === item.endDate) return
                      onBlockAction?.({
                        actionType: 'schedule_move_committed',
                        rendererType: payload.rendererType,
                        dataShape: payload.dataShape,
                        widgetId,
                        workspaceId,
                        target: {
                          entity,
                          id: item.id,
                        },
                        payload: {
                          startDate,
                          endDate,
                          rowVersion: item.version,
                        },
                      })
                    }}
                  />
                </label>
              </Flex>
            </Flex>
          </Card>
        ))}
      </Flex>
    </Card>
  )
}
