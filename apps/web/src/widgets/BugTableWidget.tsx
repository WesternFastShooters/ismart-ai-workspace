import type { BugTableItem } from '../shared/protocols'
import { EditableDataTable } from './EditableDataTable'

const severityOptions = [
  { label: 'high', value: 'high' },
  { label: 'medium', value: 'medium' },
  { label: 'low', value: 'low' },
]

const statusOptions = [
  { label: 'open', value: 'open' },
  { label: 'in_progress', value: 'in_progress' },
  { label: 'closed', value: 'closed' },
]

export const BugTableWidget = ({
  items,
  onItemsChange,
}: {
  items: BugTableItem[]
  onItemsChange?: (items: BugTableItem[]) => void
}) => (
  <EditableDataTable
    items={items}
    onItemsChange={onItemsChange}
    testId="editable-bug-table"
    columns={[
      {
        title: 'Bug 标题',
        dataIndex: 'title',
        editor: 'text',
      },
      {
        title: '优先级',
        dataIndex: 'severity',
        editor: 'select',
        options: severityOptions,
      },
      {
        title: '负责人',
        dataIndex: 'assigneeName',
        editor: 'text',
      },
      { title: '创建时间', dataIndex: 'createdAt' },
      {
        title: '状态',
        dataIndex: 'status',
        editor: 'select',
        options: statusOptions,
      },
    ]}
  />
)
