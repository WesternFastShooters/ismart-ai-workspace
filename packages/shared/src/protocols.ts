export type ConversationId = string
export type WorkspaceId = string
export type WidgetId = string
export type PersonalWorkbenchId = string
export type RegionId = 'summary' | 'main' | 'secondary' | 'activity'
export type MessageRole = 'user' | 'assistant' | 'tool'
export type Domain = 'bug' | 'knowledge' | 'revenue' | 'requirement'
export type IntentType = 'pure_chat' | 'query' | 'action' | 'knowledge' | 'followup_query'
export type ShellStage = 'chat_idle' | 'chat_staged' | 'workbench_open' | 'workbench_hidden'
export type WorkspaceOp = 'replace_topic' | 'append_slice' | 'patch_slice' | 'remove_slice'
export type BlockLayoutRole = 'block' | 'inline-block'
export type AppSurface = 'ai' | 'my_workbench'
export type WorkbenchInteractionMode = 'preview' | 'edit'
export type RequirementStatus = 'planned' | 'in_progress' | 'review' | 'done'
export type RequirementPriority = 'P0' | 'P1' | 'P2'
export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'done'
export type MilestoneStatus = 'planned' | 'at_risk' | 'done'
export type AnalyticChartType = 'line' | 'column' | 'pie'

export interface UserEntity {
  id: string
  name: string
  title: string
}

export interface ProjectEntity {
  id: string
  orgName: string
  name: string
  ownerId: string
  startDate: string
  endDate: string
  status: 'healthy' | 'risk' | 'delayed'
  relatedRevenue: boolean
}

export interface BugEntity {
  id: string
  title: string
  severity: 'low' | 'medium' | 'high'
  status: 'open' | 'in_progress' | 'closed'
  assigneeId: string
  projectId: string
  createdAt: string
  dueDate: string
}

export interface TaskEntity {
  id: string
  title: string
  status: TaskStatus
  priority: RequirementPriority
  assigneeId: string
  projectId: string
  startDate: string
  dueDate: string
  progress: number
  parentId?: string
}

export interface MilestoneEntity {
  id: string
  title: string
  description: string
  status: MilestoneStatus
  ownerId: string
  projectId: string
  dueDate: string
  progress: number
  order: number
}

export interface RevenueSnapshotEntity {
  id: string
  orgName: string
  month: string
  revenue: number
  target: number
  yoy: number
  relatedProjectIds: string[]
}

export interface RequirementEntity {
  id: string
  title: string
  priority: RequirementPriority
  status: RequirementStatus
  ownerId: string
  projectId: string
  startDate: string
  endDate: string
  progress: number
  parentId?: string
}

export interface KnowledgeDocEntity {
  id: string
  title: string
  category: 'career' | 'leadership' | 'project'
  content: string
  tags: string[]
  source: string
}

export interface ConversationEntity {
  id: ConversationId
  title: string
  createdAt: string
}

export interface ChatMessage {
  id: string
  conversationId: ConversationId
  role: MessageRole
  content: string
  kind?: 'text' | 'plan' | 'approval' | 'tool'
  renderContract?: TurnRenderContract
  createdAt: string
}

export interface PlanStep {
  id: string
  title: string
  status: 'pending' | 'running' | 'done'
}

export interface Citation {
  id: string
  title: string
  snippet: string
  source: string
}

export interface ToolTrace {
  id: string
  conversationId: ConversationId
  title: string
  detail: string
  status: 'info' | 'success' | 'warning'
  createdAt: string
}

export interface RetrievalHit {
  id: string
  conversationId: ConversationId
  query: string
  matchedDocumentIds: string[]
  createdAt: string
}

export interface WorkspaceEvent {
  id: string
  conversationId: ConversationId
  workspaceId: WorkspaceId
  type: 'create' | 'patch'
  detail: string
  createdAt: string
}

export interface PendingApproval {
  id: string
  conversationId: ConversationId
  actionType: 'createBug'
  summary: string
  payload: {
    title: string
    severity: BugEntity['severity']
    assigneeName: string
  }
}

export interface ContextAnchor {
  id: string
  conversationId: ConversationId
  workspaceId: WorkspaceId
  domain: Domain
  entityIds: string[]
  metricKey?: string
  filters?: Record<string, string>
  createdAt: string
}

export interface MetricCardItem {
  key: string
  label: string
  value: string
  trend?: string
}

export interface BugTableItem {
  id: string
  title: string
  severity: string
  assigneeName: string
  createdAt: string
  status: string
}

export interface TaskListItem {
  id: string
  title: string
  status: TaskStatus
  priority: RequirementPriority
  assigneeName: string
  projectName: string
  startDate: string
  dueDate: string
  progress: number
  parentId?: string
}

export interface MilestoneListItem {
  id: string
  title: string
  description: string
  status: MilestoneStatus
  ownerName: string
  projectName: string
  dueDate: string
  progress: number
  order: number
}

export interface RevenuePoint {
  month: string
  revenue: number
  target: number
}

export interface RequirementListItem {
  id: string
  title: string
  priority: RequirementPriority
  ownerName: string
  projectName: string
  startDate: string
  endDate: string
  status: RequirementStatus
  progress: number
  parentId?: string
}

export interface GanttTaskItem {
  id: string
  title: string
  ownerName: string
  projectName: string
  startDate: string
  endDate: string
  status: RequirementStatus
  progress: number
  parentId?: string
}

export interface TreeTableItem extends RequirementListItem {
  children?: TreeTableItem[]
}

export interface AnalyticChartDatum {
  label: string
  value: number
  category?: string
}

export interface RelatedProjectRow {
  id: string
  ownerName: string
  projectName: string
  projectTime: string
  status: string
}

export interface BugQueryResponse {
  rangeLabel: string
  items: BugTableItem[]
  total: number
  highCount: number
  openCount: number
}

export interface CreateBugRequest {
  title: string
  severity: BugEntity['severity']
  assigneeName: string
}

export interface CreateBugResponse {
  bug: BugEntity
  item: BugTableItem
}

export interface RequirementPoolResponse {
  items: RequirementListItem[]
  ganttItems: GanttTaskItem[]
  treeItems: TreeTableItem[]
  chartItems: AnalyticChartDatum[]
  kanbanItems: RequirementListItem[]
}

export interface RevenueSummaryResponse {
  orgName: string
  points: RevenuePoint[]
  latestRevenue: number
  latestTarget: number
  yoy: number
  relatedProjectIds: string[]
}

export interface ProjectDashboardCard {
  id: string
  orgName: string
  projectName: string
  ownerName: string
  timeRange: string
  status: 'healthy' | 'risk' | 'delayed'
  bugCount: number
  requirementCount: number
  taskCount: number
  openTaskCount: number
  milestoneCount: number
  riskMilestoneCount: number
}

export interface ProjectDashboardResponse {
  summaryCards: MetricCardItem[]
  projectCards: ProjectDashboardCard[]
}

export interface KnowledgeSearchResponse {
  summary: string
  citations: Citation[]
  retrievalHit?: RetrievalHit
}

export interface LlmChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LlmChatRequest {
  messages: LlmChatMessage[]
  temperature?: number
}

export interface LlmChatResponse {
  content: string | null
  model: string
  mode: string
  isEnabled: boolean
}

export interface ActivityItem {
  id: string
  title: string
  description: string
  status: 'info' | 'success' | 'warning'
}

export interface WidgetLayoutConfig {
  role: BlockLayoutRole
  span: number
  rowSpan?: number
  order?: number
  colStart?: number
  rowStart?: number
}

interface WidgetBase {
  id: WidgetId
  title?: string
  layout?: WidgetLayoutConfig
}

export type WidgetSchema =
  | (WidgetBase & {
      type: 'metricCards'
      items: MetricCardItem[]
    })
  | (WidgetBase & {
      type: 'bugTable'
      items: BugTableItem[]
    })
  | (WidgetBase & {
      type: 'knowledgeSummary'
      title: string
      summary: string
    })
  | (WidgetBase & {
      type: 'citationList'
      items: Citation[]
    })
  | (WidgetBase & {
      type: 'revenueTrend'
      orgName: string
      items: RevenuePoint[]
      latestRevenue: number
      latestTarget: number
      yoy: number
    })
  | (WidgetBase & {
      type: 'requirementTable'
      items: RequirementListItem[]
    })
  | (WidgetBase & {
      type: 'requirementKanban'
      items: RequirementListItem[]
    })
  | (WidgetBase & {
      type: 'requirementGantt'
      items: GanttTaskItem[]
    })
  | (WidgetBase & {
      type: 'requirementTreeTable'
      items: TreeTableItem[]
    })
  | (WidgetBase & {
      type: 'analyticChart'
      chartType: AnalyticChartType
      items: AnalyticChartDatum[]
    })
  | (WidgetBase & {
      type: 'relatedProjectsTable'
      items: RelatedProjectRow[]
    })
  | (WidgetBase & {
      type: 'projectDashboard'
      items: ProjectDashboardCard[]
    })
  | (WidgetBase & {
      type: 'activityTimeline'
      items: ActivityItem[]
    })

export interface WorkspaceSession {
  id: WorkspaceId
  conversationId: ConversationId
  domain: Domain
  topicKey: string
  title: string
  template: 'bug_dashboard' | 'knowledge_brief' | 'revenue_dashboard' | 'requirement_workspace' | 'project_dashboard'
  widgetsByRegion: Record<RegionId, WidgetSchema[]>
  status: 'active' | 'history'
  meta: Record<string, string>
  createdAt: string
  updatedAt: string
}

export interface PersonalWorkbenchSnapshot {
  id: PersonalWorkbenchId
  title: string
  sourceConversationId: ConversationId
  sourceWorkspaceId: WorkspaceId
  sourceTopicKey: string
  widgetsByRegion: Record<RegionId, WidgetSchema[]>
  active: boolean
  mode: WorkbenchInteractionMode
  createdAt: string
  updatedAt: string
}

export type WorkspacePatchOperation =
  | {
      op: 'replaceWidget'
      workspaceId: WorkspaceId
      widgetId: WidgetId
      widget: WidgetSchema
    }
  | {
      op: 'appendWidgetItems'
      workspaceId: WorkspaceId
      widgetId: WidgetId
      items: unknown[]
    }
  | {
      op: 'appendRegionWidget'
      workspaceId: WorkspaceId
      region: RegionId
      widget: WidgetSchema
    }
  | {
      op: 'removeWidget'
      workspaceId: WorkspaceId
      widgetId: WidgetId
    }
  | {
      op: 'updateWorkspaceMeta'
      workspaceId: WorkspaceId
      meta: Record<string, string>
    }

export interface TurnRenderContract {
  id: string
  conversationId: ConversationId
  topicKey: string
  topicDomain: Domain
  workspaceOp: WorkspaceOp
  activationMode: 'manual_play' | 'immediate_apply'
  workspace?: WorkspaceSession
  patches?: WorkspacePatchOperation[]
}

export interface OrchestratorContext {
  conversationId: ConversationId
  activeWorkspace?: WorkspaceSession
  pendingApproval?: PendingApproval | null
  anchors: ContextAnchor[]
}

export interface OrchestratorResult {
  reply: string
  intent: IntentType
  planSteps: PlanStep[]
  traces: ToolTrace[]
  pendingApproval?: PendingApproval | null
  workspace?: WorkspaceSession
  patches?: WorkspacePatchOperation[]
  assistantCitations?: Citation[]
  messages?: ChatMessage[]
  anchors?: ContextAnchor[]
  retrievalHits?: RetrievalHit[]
  renderContract?: TurnRenderContract
}
