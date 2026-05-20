import { Card, Typography } from 'antd'

export const KnowledgeSummaryWidget = ({
  title,
  summary,
}: {
  title: string
  summary: string
}) => (
  <Card
    size="small"
    title={title}
    style={{
      borderRadius: 18,
      background: 'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(247,250,255,0.94))',
      boxShadow: '0 12px 24px rgba(15, 76, 129, 0.08)',
    }}
  >
    <Typography.Paragraph style={{ marginBottom: 0, lineHeight: 1.8 }}>{summary}</Typography.Paragraph>
  </Card>
)
