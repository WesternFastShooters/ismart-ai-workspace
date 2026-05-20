import type { WidgetSchema } from '../shared/protocols'
import { AnalyticChartWidget } from '../widgets/AnalyticChartWidget'
import { ActivityTimelineWidget } from '../widgets/ActivityTimelineWidget'
import { BugKanbanWidget } from '../widgets/BugKanbanWidget'
import { BugTableWidget } from '../widgets/BugTableWidget'
import { CitationListWidget } from '../widgets/CitationListWidget'
import { KnowledgeSummaryWidget } from '../widgets/KnowledgeSummaryWidget'
import { MetricCardsWidget } from '../widgets/MetricCardsWidget'
import { RequirementGanttWidget } from '../widgets/RequirementGanttWidget'
import { RequirementKanbanWidget } from '../widgets/RequirementKanbanWidget'
import { RequirementTableWidget } from '../widgets/RequirementTableWidget'
import { RequirementTreeTableWidget } from '../widgets/RequirementTreeTableWidget'
import { RelatedProjectsTableWidget } from '../widgets/RelatedProjectsTableWidget'
import { RevenueTrendWidget } from '../widgets/RevenueTrendWidget'

export const WidgetRenderer = ({
  widget,
  onWidgetChange,
}: {
  widget: WidgetSchema
  onWidgetChange?: (nextWidget: WidgetSchema) => void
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
    case 'requirementTable':
      return (
        <RequirementTableWidget
          items={widget.items}
          onItemsChange={(items) => onWidgetChange?.({ ...widget, items })}
        />
      )
    case 'requirementKanban':
      return <RequirementKanbanWidget items={widget.items} />
    case 'requirementGantt':
      return <RequirementGanttWidget items={widget.items} />
    case 'requirementTreeTable':
      return <RequirementTreeTableWidget items={widget.items} />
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
