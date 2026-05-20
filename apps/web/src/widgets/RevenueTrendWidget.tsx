import { Card, Col, Progress, Row, Statistic, Table, Tag, Typography } from 'antd'
import type { RevenuePoint } from '../shared/protocols'

export const RevenueTrendWidget = ({
  orgName,
  items,
  latestRevenue,
  latestTarget,
  yoy,
}: {
  orgName: string
  items: RevenuePoint[]
  latestRevenue: number
  latestTarget: number
  yoy: number
}) => (
  <Card
    title={`${orgName} 营收概览`}
    size="small"
    style={{
      borderRadius: 18,
      boxShadow: '0 12px 24px rgba(15, 76, 129, 0.08)',
    }}
  >
    <Row gutter={[16, 16]}>
      <Col span={8}>
        <Statistic title="最新月营收" value={latestRevenue} suffix="万" />
      </Col>
      <Col span={8}>
        <Statistic title="目标" value={latestTarget} suffix="万" />
      </Col>
      <Col span={8}>
        <Statistic
          title="同比"
          value={Math.round(yoy * 100)}
          suffix="%"
          formatter={(value) => (
            <span>
              {value}
              <Tag color="green" style={{ marginLeft: 8 }}>
                经营向好
              </Tag>
            </span>
          )}
        />
      </Col>
      <Col span={24}>
        <Typography.Text type="secondary">目标完成度</Typography.Text>
        <Progress percent={Math.round((latestRevenue / latestTarget) * 100)} />
      </Col>
      <Col span={24}>
        <Table
          size="small"
          pagination={false}
          rowKey="month"
          dataSource={items}
          columns={[
            { title: '月份', dataIndex: 'month' },
            { title: '营收', dataIndex: 'revenue' },
            { title: '目标', dataIndex: 'target' },
          ]}
        />
      </Col>
    </Row>
  </Card>
)
