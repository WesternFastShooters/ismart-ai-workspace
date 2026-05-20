import { Card, Col, Flex, Progress, Row, Tag, Typography } from 'antd'
import type { RequirementListItem } from '../shared/protocols'

const columns: Array<{
  key: string
  title: string
  color: string
  statuses: RequirementListItem['status'][]
}> = [
  { key: 'planned', title: '规划中', color: 'blue', statuses: ['planned'] },
  { key: 'doing', title: '进行中', color: 'gold', statuses: ['in_progress'] },
  { key: 'review', title: '评审中', color: 'purple', statuses: ['review'] },
  { key: 'done', title: '已完成', color: 'green', statuses: ['done'] },
]

const priorityColor = (priority: RequirementListItem['priority']) => {
  if (priority === 'P0') return 'red'
  if (priority === 'P1') return 'gold'
  return 'blue'
}

export const RequirementKanbanWidget = ({ items }: { items: RequirementListItem[] }) => (
  <Row gutter={[16, 16]} data-testid="requirement-kanban-widget">
    {columns.map((column) => {
      const columnItems = items.filter((item) => column.statuses.includes(item.status))
      return (
        <Col key={column.key} span={6}>
          <Card
            size="small"
            title={
              <Flex justify="space-between" align="center">
                <Typography.Text strong>{column.title}</Typography.Text>
                <Tag color={column.color}>{columnItems.length}</Tag>
              </Flex>
            }
            style={{
              minHeight: 420,
              borderRadius: 18,
              background: 'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(245,249,255,0.96))',
            }}
            styles={{ body: { display: 'flex', flexDirection: 'column', gap: 12 } }}
          >
            {columnItems.map((item) => (
              <Card
                key={item.id}
                size="small"
                style={{ borderRadius: 14, boxShadow: '0 10px 24px rgba(15, 76, 129, 0.08)' }}
                styles={{ body: { padding: 14 } }}
              >
                <Flex vertical gap={10}>
                  <Flex justify="space-between" align="start" gap={8}>
                    <Typography.Text strong>{item.title}</Typography.Text>
                    <Tag color={priorityColor(item.priority)}>{item.priority}</Tag>
                  </Flex>
                  <Typography.Text type="secondary">{item.projectName}</Typography.Text>
                  <Progress percent={item.progress} size="small" />
                  <Flex justify="space-between" align="center">
                    <Typography.Text type="secondary">{item.ownerName}</Typography.Text>
                    <Typography.Text type="secondary">{item.endDate}</Typography.Text>
                  </Flex>
                </Flex>
              </Card>
            ))}
            {columnItems.length === 0 ? (
              <Typography.Text type="secondary">当前没有该状态的需求。</Typography.Text>
            ) : null}
          </Card>
        </Col>
      )
    })}
  </Row>
)
