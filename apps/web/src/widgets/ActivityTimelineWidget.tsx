import { Timeline, Typography } from 'antd'
import type { ActivityItem } from '../shared/protocols'

export const ActivityTimelineWidget = ({ items }: { items: ActivityItem[] }) => (
  <Timeline
    items={items.map((item) => ({
      color: item.status === 'success' ? 'green' : item.status === 'warning' ? 'orange' : 'blue',
      content: (
        <div>
          <Typography.Text strong>{item.title}</Typography.Text>
          <br />
          <Typography.Text type="secondary">{item.description}</Typography.Text>
        </div>
      ),
    }))}
  />
)
