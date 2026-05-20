import type { RelatedProjectRow } from '../shared/protocols'
import { EditableDataTable } from './EditableDataTable'

const statusOptions = [
  { label: 'healthy', value: 'healthy' },
  { label: 'risk', value: 'risk' },
  { label: 'delayed', value: 'delayed' },
]

export const RelatedProjectsTableWidget = ({
  items,
  onItemsChange,
}: {
  items: RelatedProjectRow[]
  onItemsChange?: (items: RelatedProjectRow[]) => void
}) => (
  <EditableDataTable
    items={items}
    onItemsChange={onItemsChange}
    testId="editable-related-projects-table"
    columns={[
      { title: '负责人', dataIndex: 'ownerName', editor: 'text' },
      { title: '项目名称', dataIndex: 'projectName', editor: 'text' },
      { title: '项目时间', dataIndex: 'projectTime', editor: 'text' },
      { title: '状态', dataIndex: 'status', editor: 'select', options: statusOptions },
    ]}
  />
)
