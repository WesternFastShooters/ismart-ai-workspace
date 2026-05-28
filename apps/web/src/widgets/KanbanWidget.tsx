import { Card, Col, Flex, Progress, Row, Select, Tag, Typography } from 'antd'
import type { BlockAction, KanbanSlicePayload } from '../shared/protocols'

const priorityColor = (priority: string) => {
  if (priority === 'P0') return 'red'
  if (priority === 'P1') return 'gold'
  return 'blue'
}

const asLanes = (payload: KanbanSlicePayload) =>
  Array.isArray(payload.schema.lanes) ? payload.schema.lanes : []

const asCards = (payload: KanbanSlicePayload) =>
  Array.isArray(payload.data.cards) ? payload.data.cards : []

export const KanbanWidget = ({
  payload,
  widgetId,
  workspaceId,
  onBlockAction,
}: {
  payload: KanbanSlicePayload
  widgetId: string
  workspaceId?: string
  onBlockAction?: (action: BlockAction) => void
}) => {
  const cards = asCards(payload)
  const entity = payload.meta?.entity ?? 'record'

  return (
    <Row gutter={[16, 16]} data-testid="kanban-widget">
      {asLanes(payload).map((lane) => {
        const laneCards = cards.filter((card) => card.lane === lane.key)
        return (
          <Col key={lane.key} span={6}>
            <Card
              size="small"
              title={
                <Flex justify="space-between" align="center">
                  <Typography.Text strong>{lane.title}</Typography.Text>
                  <Tag color="blue">{laneCards.length}</Tag>
                </Flex>
              }
              style={{ minHeight: 420, borderRadius: 18 }}
              styles={{ body: { display: 'flex', flexDirection: 'column', gap: 12 } }}
            >
              {laneCards.map((card) => (
                <Card key={card.id} size="small" style={{ borderRadius: 14 }} styles={{ body: { padding: 14 } }}>
                  <Flex vertical gap={10}>
                    <Flex justify="space-between" align="start" gap={8}>
                      <Typography.Text strong>{card.title}</Typography.Text>
                      <Tag color={priorityColor(card.priority)}>{card.priority}</Tag>
                    </Flex>
                    <Typography.Text type="secondary">{card.projectName}</Typography.Text>
                    <Progress percent={card.progress ?? 0} size="small" />
                    <Flex justify="space-between" align="center" gap={8}>
                      <Typography.Text type="secondary">{card.ownerName}</Typography.Text>
                      <Typography.Text type="secondary">{card.endDate}</Typography.Text>
                    </Flex>
                    <Select
                      size="small"
                      value={card.lane}
                      options={asLanes(payload).map((item) => ({ label: item.title, value: item.key }))}
                      onChange={(value) => {
                        if (value === card.lane) return
                        onBlockAction?.({
                          actionType: 'kanban_card_transitioned',
                          rendererType: payload.rendererType,
                          dataShape: payload.dataShape,
                          widgetId,
                          workspaceId,
                          target: {
                            entity,
                            id: card.id,
                          },
                          payload: {
                            status: value,
                            rowVersion: card.version,
                          },
                        })
                      }}
                    />
                  </Flex>
                </Card>
              ))}
              {laneCards.length === 0 ? <Typography.Text type="secondary">当前没有卡片。</Typography.Text> : null}
            </Card>
          </Col>
        )
      })}
    </Row>
  )
}
