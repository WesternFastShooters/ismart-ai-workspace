import type { RequirementListItem } from '../shared/protocols'
import { EditableDataTable } from './EditableDataTable'

const priorityOptions = [
  { label: 'P0', value: 'P0' },
  { label: 'P1', value: 'P1' },
  { label: 'P2', value: 'P2' },
]

const statusOptions = [
  { label: 'planned', value: 'planned' },
  { label: 'in_progress', value: 'in_progress' },
  { label: 'review', value: 'review' },
  { label: 'done', value: 'done' },
]

export const RequirementTableWidget = ({
  items,
  onItemsChange,
}: {
  items: RequirementListItem[]
  onItemsChange?: (items: RequirementListItem[]) => void
}) => (
  <EditableDataTable
    items={items}
    onItemsChange={onItemsChange}
    testId="editable-requirement-table"
    columns={[
      { title: '需求名称', dataIndex: 'title', editor: 'text' },
      { title: '优先级', dataIndex: 'priority', editor: 'select', options: priorityOptions },
      { title: '负责人', dataIndex: 'ownerName', editor: 'text' },
      { title: '所属项目', dataIndex: 'projectName' },
      { title: '开始日期', dataIndex: 'startDate' },
      { title: '结束日期', dataIndex: 'endDate' },
      { title: '状态', dataIndex: 'status', editor: 'select', options: statusOptions },
      { title: '进度(%)', dataIndex: 'progress', editor: 'text' },
    ]}
  />
)
