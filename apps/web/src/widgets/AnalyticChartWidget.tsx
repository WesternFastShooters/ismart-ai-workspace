import { Card, Empty } from 'antd'
import { Column, Line, Pie } from '@ant-design/charts'
import type { AnalyticChartDatum, AnalyticChartType } from '../shared/protocols'

export const AnalyticChartWidget = ({
  title,
  chartType,
  items,
}: {
  title?: string
  chartType: AnalyticChartType
  items: AnalyticChartDatum[]
}) => {
  if (!items.length) {
    return <Empty description="暂无图表数据" />
  }

  return (
    <Card
      size="small"
      title={title ?? '数据报表'}
      style={{ borderRadius: 18, boxShadow: '0 12px 24px rgba(15, 76, 129, 0.08)' }}
    >
      {chartType === 'line' ? (
        <Line
          data={items}
          xField="label"
          yField="value"
          point
          height={260}
          color="#1677ff"
        />
      ) : null}
      {chartType === 'column' ? (
        <Column
          data={items}
          xField="label"
          yField="value"
          height={260}
          color="#1677ff"
          label={{ position: 'top' }}
        />
      ) : null}
      {chartType === 'pie' ? (
        <Pie
          data={items}
          angleField="value"
          colorField="label"
          height={260}
          label={{ text: 'label', position: 'outside' }}
          legend={{ color: { position: 'bottom' } }}
        />
      ) : null}
    </Card>
  )
}
