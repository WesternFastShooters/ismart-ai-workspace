import dayjs from 'dayjs'
import { Card, Flex, Progress, Tag, Typography } from 'antd'
import type { GanttTaskItem } from '../shared/protocols'

const statusColor: Record<GanttTaskItem['status'], string> = {
  planned: '#1677ff',
  in_progress: '#faad14',
  review: '#722ed1',
  done: '#52c41a',
}

const statusLabel: Record<GanttTaskItem['status'], string> = {
  planned: '规划中',
  in_progress: '进行中',
  review: '评审中',
  done: '已完成',
}

export const RequirementGanttWidget = ({ items }: { items: GanttTaskItem[] }) => {
  const sortedItems = [...items].sort((left, right) => left.startDate.localeCompare(right.startDate))
  const minDate = dayjs(sortedItems[0]?.startDate ?? dayjs().format('YYYY-MM-DD'))
  const maxDate = dayjs(
    sortedItems.reduce((latest, item) => (item.endDate > latest ? item.endDate : latest), sortedItems[0]?.endDate ?? minDate.format('YYYY-MM-DD')),
  )
  const totalDays = Math.max(maxDate.diff(minDate, 'day') + 1, 1)
  const axis = Array.from({ length: totalDays }, (_, index) => minDate.add(index, 'day'))

  return (
    <Card
      size="small"
      data-testid="requirement-gantt-widget"
      style={{ borderRadius: 18, boxShadow: '0 12px 24px rgba(15, 76, 129, 0.08)' }}
      styles={{ body: { padding: 0, overflow: 'hidden' } }}
    >
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: 980 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `260px repeat(${axis.length}, minmax(28px, 1fr))`,
              borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
              background: 'linear-gradient(180deg, rgba(247,250,255,0.96), rgba(255,255,255,0.96))',
            }}
          >
            <div style={{ padding: '14px 16px', position: 'sticky', left: 0, background: 'inherit', zIndex: 2 }}>
              <Typography.Text strong>需求 / 时间轴</Typography.Text>
            </div>
            {axis.map((date) => (
              <div key={date.format('YYYY-MM-DD')} style={{ padding: '14px 0', textAlign: 'center', fontSize: 12, color: 'rgba(15, 23, 42, 0.64)' }}>
                {date.format('MM-DD')}
              </div>
            ))}
          </div>

          {sortedItems.map((item) => {
            const offsetDays = Math.max(dayjs(item.startDate).diff(minDate, 'day'), 0)
            const spanDays = Math.max(dayjs(item.endDate).diff(dayjs(item.startDate), 'day') + 1, 1)

            return (
              <div
                key={item.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: `260px repeat(${axis.length}, minmax(28px, 1fr))`,
                  minHeight: 74,
                  borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
                  background: 'rgba(255,255,255,0.98)',
                }}
              >
                <div
                  style={{
                    padding: '12px 16px',
                    position: 'sticky',
                    left: 0,
                    background: 'rgba(255,255,255,0.98)',
                    zIndex: 1,
                    borderRight: '1px solid rgba(15, 23, 42, 0.06)',
                  }}
                >
                  <Flex vertical gap={6}>
                    <Typography.Text strong>{item.title}</Typography.Text>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {item.projectName} · {item.ownerName}
                    </Typography.Text>
                    <Progress percent={item.progress} size="small" />
                  </Flex>
                </div>

                <div
                  style={{
                    gridColumn: `2 / span ${axis.length}`,
                    position: 'relative',
                    display: 'grid',
                    gridTemplateColumns: `repeat(${axis.length}, minmax(28px, 1fr))`,
                    alignItems: 'center',
                    padding: '0 4px',
                  }}
                >
                  {axis.map((date) => (
                    <div
                      key={`${item.id}-${date.format('YYYY-MM-DD')}`}
                      style={{
                        height: '100%',
                        borderRight: '1px dashed rgba(15, 23, 42, 0.04)',
                      }}
                    />
                  ))}

                  <div
                    style={{
                      position: 'absolute',
                      left: `calc(${(offsetDays / axis.length) * 100}% + 4px)`,
                      width: `calc(${(spanDays / axis.length) * 100}% - 8px)`,
                      minWidth: 40,
                      height: 34,
                      borderRadius: 12,
                      background: `${statusColor[item.status]}20`,
                      border: `1px solid ${statusColor[item.status]}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0 10px',
                      boxShadow: '0 8px 20px rgba(15, 76, 129, 0.08)',
                    }}
                  >
                    <Typography.Text style={{ fontSize: 12, color: '#0f172a' }}>{item.title}</Typography.Text>
                    <Tag color={statusColor[item.status]} style={{ marginInlineEnd: 0 }}>
                      {statusLabel[item.status]}
                    </Tag>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </Card>
  )
}
