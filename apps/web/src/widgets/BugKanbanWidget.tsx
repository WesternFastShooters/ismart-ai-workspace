import { Card, Col, Flex, Row, Tag, Typography } from 'antd'
import type { BugTableItem } from '../shared/protocols'

const columns: Array<{
  key: string
  title: string
  color: string
  statuses: string[]
}> = [
  { key: 'todo', title: '待处理', color: 'blue', statuses: ['open'] },
  { key: 'doing', title: '处理中', color: 'gold', statuses: ['in_progress'] },
  { key: 'done', title: '已关闭', color: 'green', statuses: ['closed'] },
]

const severityColor = (value: string) => {
  if (value === 'high') return 'red'
  if (value === 'medium') return 'gold'
  return 'blue'
}

export const BugKanbanWidget = ({ items }: { items: BugTableItem[] }) => (
  <Row gutter={[16, 16]} data-testid="bug-kanban-widget">
    {columns.map((column) => {
      const columnItems = items.filter((item) => column.statuses.includes(item.status))
      return (
        <Col key={column.key} span={8}>
          <Card
            size="small"
            title={
              <Flex justify="space-between" align="center">
                <Typography.Text strong>{column.title}</Typography.Text>
                <Tag color={column.color}>{columnItems.length}</Tag>
              </Flex>
            }
            style={{
              minHeight: 380,
              borderRadius: 18,
              background: 'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(245,249,255,0.96))',
            }}
            styles={{ body: { display: 'flex', flexDirection: 'column', gap: 12 } }}
          >
            {columnItems.length === 0 ? (
              <Typography.Text type="secondary">当前没有该状态的缺陷。</Typography.Text>
            ) : (
              columnItems.map((item) => (
                <Card
                  key={item.id}
                  size="small"
                  style={{
                    borderRadius: 14,
                    boxShadow: '0 10px 24px rgba(15, 76, 129, 0.08)',
                  }}
                  styles={{ body: { padding: 14 } }}
                >
                  <Flex vertical gap={10}>
                    <Flex justify="space-between" align="start" gap={8}>
                      <Typography.Text strong>{item.title}</Typography.Text>
                      <Tag color={severityColor(item.severity)}>{item.severity}</Tag>
                    </Flex>
                    <Flex justify="space-between" align="center">
                      <Typography.Text type="secondary">{item.assigneeName}</Typography.Text>
                      <Typography.Text type="secondary">{item.createdAt}</Typography.Text>
                    </Flex>
                  </Flex>
                </Card>
              ))
            )}
          </Card>
        </Col>
      )
    })}
  </Row>
)
