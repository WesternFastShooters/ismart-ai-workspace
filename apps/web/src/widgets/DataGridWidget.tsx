import type { BlockAction, DataGridColumnSchema, DataGridSlicePayload } from '../shared/protocols'
import { EditableDataTable } from './EditableDataTable'

interface DataGridRecord {
  id: string
  version?: number
  values: Record<string, unknown>
}

const toEditor = (column: DataGridColumnSchema) =>
  column.editor?.type === 'select' ? 'select' : column.editable ? 'text' : undefined

export const DataGridWidget = ({
  payload,
  widgetId,
  workspaceId,
  onBlockAction,
}: {
  payload: DataGridSlicePayload
  widgetId: string
  workspaceId?: string
  onBlockAction?: (action: BlockAction) => void
}) => {
  const columns = (payload.schema.columns ?? []) as DataGridColumnSchema[]
  const rows = (payload.data.rows ?? []) as DataGridRecord[]
  const entity = payload.meta?.entity ?? 'record'

  return (
    <EditableDataTable<DataGridRecord>
      items={rows}
      testId={`data-grid-${widgetId}`}
      getValue={(record, dataIndex) => record.values[dataIndex]}
      onCellCommit={({ record, dataIndex, value }) =>
        onBlockAction?.({
          actionType: 'cell_edit_committed',
          rendererType: payload.rendererType,
          dataShape: payload.dataShape,
          widgetId,
          workspaceId,
          target: {
            entity,
            id: record.id,
            field: dataIndex,
          },
          payload: {
            value,
            previousValue: record.values[dataIndex],
            rowVersion: record.version ?? 0,
          },
        })
      }
      columns={columns.map((column) => ({
        title: column.label,
        dataIndex: column.key,
        editor: toEditor(column),
        options: column.editor?.options,
      }))}
    />
  )
}
