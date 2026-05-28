import type { ReactNode } from 'react'
import { Input, Select, Table } from 'antd'

interface EditableOption {
  label: string
  value: string
}

interface EditableColumn<T extends { id: string }> {
  title: string
  dataIndex: string
  editor?: 'text' | 'select'
  options?: EditableOption[]
  render?: (value: unknown, record: T) => ReactNode
}

interface EditableDataTableProps<T extends { id: string }> {
  items: T[]
  columns: EditableColumn<T>[]
  onItemsChange?: (items: T[]) => void
  onCellCommit?: (params: {
    record: T
    dataIndex: string
    value: string
  }) => void
  getValue?: (record: T, dataIndex: string) => unknown
  testId?: string
}

export const EditableDataTable = <T extends { id: string }>({
  items,
  columns,
  onItemsChange,
  onCellCommit,
  getValue,
  testId,
}: EditableDataTableProps<T>) => {
  const resolveValue = (record: T, dataIndex: string) =>
    getValue ? getValue(record, dataIndex) : (record as Record<string, unknown>)[dataIndex]

  const updateCell = (record: T, dataIndex: string, value: string) => {
    if (onCellCommit) {
      onCellCommit({ record, dataIndex, value })
      return
    }

    onItemsChange?.(
      items.map((item) => (item.id === record.id ? ({ ...item, [dataIndex]: value } as T) : item)),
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
        dataIndex: column.dataIndex,
        render: (_: unknown, record: T) => {
          const value = resolveValue(record, column.dataIndex)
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
                aria-label={`${column.dataIndex}-${record.id}`}
                onChange={(nextValue) => updateCell(record, column.dataIndex, nextValue)}
              />
            )
          }

          if (column.editor === 'text') {
            return (
              <Input
                size="small"
                value={String(value)}
                variant="borderless"
                aria-label={`${column.dataIndex}-${record.id}`}
                onChange={(event) => updateCell(record, column.dataIndex, event.target.value)}
              />
            )
          }

          return value as ReactNode
        },
      }))}
    />
  )
}
