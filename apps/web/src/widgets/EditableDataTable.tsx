import type { ReactNode } from 'react'
import { Input, Select, Table } from 'antd'

interface EditableOption {
  label: string
  value: string
}

interface EditableColumn<T extends { id: string }> {
  title: string
  dataIndex: keyof T
  editor?: 'text' | 'select'
  options?: EditableOption[]
  render?: (value: T[keyof T], record: T) => ReactNode
}

interface EditableDataTableProps<T extends { id: string }> {
  items: T[]
  columns: EditableColumn<T>[]
  onItemsChange?: (items: T[]) => void
  testId?: string
}

export const EditableDataTable = <T extends { id: string }>({
  items,
  columns,
  onItemsChange,
  testId,
}: EditableDataTableProps<T>) => {
  const updateCell = (recordId: string, dataIndex: keyof T, value: string) => {
    onItemsChange?.(
      items.map((item) => (item.id === recordId ? { ...item, [dataIndex]: value } : item)),
    )
  }

  return (
    <Table
      size="small"
      pagination={false}
      rowKey="id"
      dataSource={items}
      data-testid={testId}
      style={{ borderRadius: 16, overflow: 'hidden' }}
      columns={columns.map((column) => ({
        title: column.title,
        dataIndex: column.dataIndex as string,
        render: (value: T[keyof T], record: T) => {
          if (column.render) {
            return column.render(value, record)
          }

          if (column.editor === 'select') {
            return (
              <Select
                size="small"
                value={String(value)}
                options={column.options}
                variant="borderless"
                style={{ width: '100%' }}
                aria-label={`${String(column.dataIndex)}-${record.id}`}
                onChange={(nextValue) => updateCell(record.id, column.dataIndex, nextValue)}
              />
            )
          }

          if (column.editor === 'text') {
            return (
              <Input
                size="small"
                value={String(value)}
                variant="borderless"
                aria-label={`${String(column.dataIndex)}-${record.id}`}
                onChange={(event) => updateCell(record.id, column.dataIndex, event.target.value)}
              />
            )
          }

          return value as ReactNode
        },
      }))}
    />
  )
}
