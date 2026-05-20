import { Progress, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { TreeTableItem } from '../shared/protocols'

const statusLabel: Record<TreeTableItem['status'], string> = {
  planned: '规划中',
  in_progress: '进行中',
  review: '评审中',
  done: '已完成',
}

const statusColor: Record<TreeTableItem['status'], string> = {
  planned: 'blue',
  in_progress: 'gold',
  review: 'purple',
  done: 'green',
}

const columns: ColumnsType<TreeTableItem> = [
  { title: '需求名称', dataIndex: 'title', key: 'title', width: 260 },
  { title: '优先级', dataIndex: 'priority', key: 'priority', width: 92 },
  { title: '负责人', dataIndex: 'ownerName', key: 'ownerName', width: 120 },
  { title: '所属项目', dataIndex: 'projectName', key: 'projectName', width: 180 },
  { title: '开始日期', dataIndex: 'startDate', key: 'startDate', width: 120 },
  { title: '结束日期', dataIndex: 'endDate', key: 'endDate', width: 120 },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 110,
    render: (value: TreeTableItem['status']) => <Tag color={statusColor[value]}>{statusLabel[value]}</Tag>,
  },
  {
    title: '进度',
    dataIndex: 'progress',
    key: 'progress',
    width: 160,
    render: (value: number) => <Progress percent={value} size="small" />,
  },
]

export const RequirementTreeTableWidget = ({ items }: { items: TreeTableItem[] }) => (
  <Table
    size="small"
    rowKey="id"
    pagination={false}
    columns={columns}
    dataSource={items}
    data-testid="requirement-tree-table-widget"
    style={{ borderRadius: 16, overflow: 'hidden' }}
  />
)
