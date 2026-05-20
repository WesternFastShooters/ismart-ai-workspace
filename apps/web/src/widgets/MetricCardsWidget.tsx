import { Card, Col, Flex, Row, Statistic, Tag, Typography } from 'antd'
import type { MetricCardItem } from '../shared/protocols'

export const MetricCardsWidget = ({ items }: { items: MetricCardItem[] }) => (
  <Row gutter={[16, 16]}>
    {items.map((item) => (
      <Col key={item.key} span={8}>
        <Card
          size="small"
          style={{
            borderRadius: 18,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(243,248,255,0.92))',
            boxShadow: '0 12px 24px rgba(15, 76, 129, 0.08)',
          }}
        >
          <Flex vertical gap={12}>
            <Flex justify="space-between" align="center">
              <Typography.Text type="secondary">{item.label}</Typography.Text>
              {item.trend ? <Tag color="blue">{item.trend}</Tag> : null}
            </Flex>
            <Statistic title={null} value={item.value} />
          </Flex>
        </Card>
      </Col>
    ))}
  </Row>
)
