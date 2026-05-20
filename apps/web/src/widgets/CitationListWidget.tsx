import { List, Tag, Typography } from 'antd'
import type { Citation } from '../shared/protocols'

export const CitationListWidget = ({ items }: { items: Citation[] }) => (
  <List
    size="small"
    bordered
    style={{ borderRadius: 18, overflow: 'hidden' }}
    dataSource={items}
    renderItem={(item) => (
      <List.Item>
        <List.Item.Meta
          title={
            <>
              {item.title} <Tag>{item.source}</Tag>
            </>
          }
          description={<Typography.Text type="secondary">{item.snippet}</Typography.Text>}
        />
      </List.Item>
    )}
  />
)
