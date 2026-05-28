import {
  BOARD_WIDGET_KIND,
  GRID_WIDGET_KIND,
  PROTOCOL_GRID_WIDGET_KIND,
  TIMELINE_WIDGET_KIND,
  TREE_WIDGET_KIND,
} from '../shared/protocols'
import type {
  BlockAction,
  DataGridSlicePayload,
  GanttSlicePayload,
  KanbanSlicePayload,
  WidgetSchema,
} from '../shared/protocols'
import { AnalyticChartWidget } from '../widgets/AnalyticChartWidget'
import { ActivityTimelineWidget } from '../widgets/ActivityTimelineWidget'
import { BugTableWidget } from '../widgets/BugTableWidget'
import { CitationListWidget } from '../widgets/CitationListWidget'
import { DataGridWidget } from '../widgets/DataGridWidget'
import { GanttWidget } from '../widgets/GanttWidget'
import { KanbanWidget } from '../widgets/KanbanWidget'
import { KnowledgeSummaryWidget } from '../widgets/KnowledgeSummaryWidget'
import { MetricCardsWidget } from '../widgets/MetricCardsWidget'
import { RelatedProjectsTableWidget } from '../widgets/RelatedProjectsTableWidget'
import { RevenueTrendWidget } from '../widgets/RevenueTrendWidget'
import { TreeTableWidget } from '../widgets/TreeTableWidget'

export const WidgetRenderer = ({
  widget,
  onWidgetChange,
  onBlockAction,
  workspaceId,
}: {
  widget: WidgetSchema
  onWidgetChange?: (nextWidget: WidgetSchema) => void
  onBlockAction?: (action: BlockAction) => void
  workspaceId?: string
}) => {
  switch (widget.type) {
    case 'metricCards':
      return <MetricCardsWidget items={widget.items} />
    case 'bugTable':
      return (
        <BugTableWidget
          items={widget.items}
          onItemsChange={(items) => onWidgetChange?.({ ...widget, items })}
        />
      )
    case 'knowledgeSummary':
      return <KnowledgeSummaryWidget title={widget.title} summary={widget.summary} />
    case 'citationList':
      return <CitationListWidget items={widget.items} />
    case 'revenueTrend':
      return (
        <RevenueTrendWidget
          orgName={widget.orgName}
          items={widget.items}
          latestRevenue={widget.latestRevenue}
          latestTarget={widget.latestTarget}
          yoy={widget.yoy}
        />
      )
    case GRID_WIDGET_KIND:
    case PROTOCOL_GRID_WIDGET_KIND:
      return widget.protocol?.slicePayload ? (
        <DataGridWidget
          payload={widget.protocol.slicePayload as DataGridSlicePayload}
          widgetId={widget.id}
          workspaceId={workspaceId}
          onBlockAction={onBlockAction}
        />
      ) : null
    case BOARD_WIDGET_KIND:
      return widget.protocol?.slicePayload ? (
        <KanbanWidget
          payload={widget.protocol.slicePayload as KanbanSlicePayload}
          widgetId={widget.id}
          workspaceId={workspaceId}
          onBlockAction={onBlockAction}
        />
      ) : null
    case TIMELINE_WIDGET_KIND:
      return widget.protocol?.slicePayload ? (
        <GanttWidget
          payload={widget.protocol.slicePayload as GanttSlicePayload}
          widgetId={widget.id}
          workspaceId={workspaceId}
          onBlockAction={onBlockAction}
        />
      ) : null
    case TREE_WIDGET_KIND:
      return <TreeTableWidget items={widget.items} />
    case 'analyticChart':
      return <AnalyticChartWidget chartType={widget.chartType} items={widget.items} title={widget.title} />
    case 'relatedProjectsTable':
      return (
        <RelatedProjectsTableWidget
          items={widget.items}
          onItemsChange={(items) => onWidgetChange?.({ ...widget, items })}
        />
      )
    case 'activityTimeline':
      return <ActivityTimelineWidget items={widget.items} />
    default:
      return null
  }
}
