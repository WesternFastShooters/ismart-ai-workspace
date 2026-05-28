export type ConversationId = string
export type WorkspaceId = string
export type WidgetId = string
export type PersonalWorkbenchId = string
export type RegionId = 'summary' | 'main' | 'secondary' | 'activity'
export type MessageRole = 'user' | 'assistant' | 'tool'
export type Domain = 'bug' | 'knowledge' | 'revenue' | 'requirement' | 'task' | 'milestone' | 'risk' | 'issue'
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
export type QueryMode = 'record' | 'aggregate'
export type SortDirection = 'asc' | 'desc'
export type QueryFilterOp =
  | 'eq'
  | 'neq'
  | 'contains'
  | 'in'
  | 'gte'
  | 'lte'
  | 'gt'
  | 'lt'
export type MetricType = 'count' | 'sum' | 'avg' | 'min' | 'max'
export type ValueType =
  | 'string'
  | 'text'
  | 'number'
  | 'integer'
  | 'date'
  | 'datetime'
  | 'boolean'
  | 'enum'
  | 'relation'
export type RefreshMode = 'none' | 'replace_slice' | 'requery'
export const PRIMARY_DOMAIN = 'requirement'
export const PRIMARY_TEMPLATE = 'requirement_workspace'
export const PROTOCOL_TEMPLATE = 'protocol_workspace'
export const GRID_WIDGET_KIND = 'requirementTable'
export const PROTOCOL_GRID_WIDGET_KIND = 'protocolDataGrid'
export const BOARD_WIDGET_KIND = 'requirementKanban'
export const TIMELINE_WIDGET_KIND = 'requirementGantt'
export const TREE_WIDGET_KIND = 'requirementTreeTable'
export const GRID_BLOCK_KIND = 'requirement-table'
export const BOARD_BLOCK_KIND = 'requirement-kanban'
export const TIMELINE_BLOCK_KIND = 'requirement-gantt'
export const GRID_DATA_SHAPE = 'requirement-records'
export const BOARD_DATA_SHAPE = 'requirement-board'
export const TIMELINE_DATA_SHAPE = 'requirement-schedule'
export const TASK_GRID_DATA_SHAPE = 'task-records'
export const MILESTONE_GRID_DATA_SHAPE = 'milestone-records'
export const RISK_GRID_DATA_SHAPE = 'risk-records'
export const ISSUE_GRID_DATA_SHAPE = 'issue-records'
export type BlockActionType =
  | 'cell_edit_committed'
  | 'schedule_move_committed'
  | 'kanban_card_transitioned'
  | 'row_selection_changed'
  | 'request_add_column'
  | 'request_sort_change'
  | 'request_filter_change'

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
  actionType: 'createBug' | 'agent_command'
  summary: string
  source?: 'local' | 'gateway'
  sessionId?: string
  runId?: string
  approvalId?: string
  commandId?: string
  payload: Record<string, unknown> & {
    title?: string
    severity?: BugEntity['severity']
    assigneeName?: string
  }
}

export type AgentInputMode = 'natural_language' | 'command'
export type AgentRunStatus = 'running' | 'awaiting_approval' | 'completed' | 'failed' | 'cancelled'
export type AgentCommandExecutionMode = 'read' | 'write'
export type AgentCommandArgumentMode = 'raw_text'
export type AgentRunEventType =
  | 'message_token'
  | 'message_done'
  | 'plan_started'
  | 'plan_step_updated'
  | 'tool_call_started'
  | 'tool_call_finished'
  | 'approval_requested'
  | 'approval_resolved'
  | 'render_contract_emitted'
  | 'workspace_patch_emitted'
  | 'error'
  | 'run_finished'

export interface AgentSession {
  id: string
  createdAt: string
}

export interface AgentCommandDescriptor {
  id: string
  label: string
  description: string
  executionMode: AgentCommandExecutionMode
  argumentMode: AgentCommandArgumentMode
  requiresApproval: boolean
}

export interface AgentNaturalLanguageInput {
  kind: 'natural_language'
  text: string
}

export interface AgentCommandInput {
  kind: 'command'
  commandId: string
  rawArgs: string
}

export type AgentRunInput = AgentNaturalLanguageInput | AgentCommandInput

export interface AgentRunSubmitRequest {
  conversationId: ConversationId
  messageId: string
  input: AgentRunInput
}

export interface AgentApprovalActionResponse {
  conversationId: ConversationId
  sessionId: string
  approvalId: string
  resolved: 'confirmed' | 'cancelled'
  assistantMessage?: string
  renderContract?: TurnRenderContract
  workspacePatch?: WorkspacePatch
}

export interface AgentPlanStartedEvent {
  type: 'plan_started'
  runId: string
  steps: PlanStep[]
}

export interface AgentPlanStepUpdatedEvent {
  type: 'plan_step_updated'
  runId: string
  step: PlanStep
}

export interface AgentMessageTokenEvent {
  type: 'message_token'
  runId: string
  token: string
}

export interface AgentMessageDoneEvent {
  type: 'message_done'
  runId: string
}

export interface AgentToolCallStartedEvent {
  type: 'tool_call_started'
  runId: string
  trace: ToolTrace
}

export interface AgentToolCallFinishedEvent {
  type: 'tool_call_finished'
  runId: string
  trace: ToolTrace
}

export interface AgentApprovalRequestedEvent {
  type: 'approval_requested'
  runId: string
  approval: PendingApproval
}

export interface AgentApprovalResolvedEvent {
  type: 'approval_resolved'
  runId: string
  approvalId: string
  resolved: 'confirmed' | 'cancelled'
}

export interface AgentRenderContractEmittedEvent {
  type: 'render_contract_emitted'
  runId: string
  renderContract: TurnRenderContract
}

export interface AgentWorkspacePatchEmittedEvent {
  type: 'workspace_patch_emitted'
  runId: string
  patch: WorkspacePatch
}

export interface AgentErrorEvent {
  type: 'error'
  runId: string
  message: string
  retryable: boolean
}

export interface AgentRunFinishedEvent {
  type: 'run_finished'
  runId: string
  status: AgentRunStatus
}

export type AgentRunEvent =
  | AgentPlanStartedEvent
  | AgentPlanStepUpdatedEvent
  | AgentMessageTokenEvent
  | AgentMessageDoneEvent
  | AgentToolCallStartedEvent
  | AgentToolCallFinishedEvent
  | AgentApprovalRequestedEvent
  | AgentApprovalResolvedEvent
  | AgentRenderContractEmittedEvent
  | AgentWorkspacePatchEmittedEvent
  | AgentErrorEvent
  | AgentRunFinishedEvent

export type MockAgentIntentType =
  | 'show_requirements'
  | 'show_bugs'
  | 'create_bug'
  | 'update_requirement_owner'

export interface MockAgentIntent {
  type: MockAgentIntentType
  userMessage: string
  title?: string
  commandId?: string
  rawArgs?: string
  ownerName?: string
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
  protocol?: WidgetProtocol
  legacy?: Record<string, unknown>
}

export interface QueryField {
  key: string
}

export interface QueryFilter {
  field: string
  op: QueryFilterOp
  value: unknown
}

export interface QuerySort {
  field: string
  direction: SortDirection
}

export interface QueryGroupBy {
  field: string
}

export interface QueryMetric {
  type: MetricType
  field?: string
  as: string
}

export interface QueryRelation {
  key: string
  fields: QueryField[]
}

export interface QueryPagination {
  page: number
  pageSize: number
}

export interface QuerySchema {
  id?: string
  topic: string
  entity: string
  rendererType: string
  dataShape: string
  mode: QueryMode
  fields?: QueryField[]
  filters?: QueryFilter[]
  sort?: QuerySort[]
  pagination?: QueryPagination
  groupBy?: QueryGroupBy[]
  metrics?: QueryMetric[]
  relations?: QueryRelation[]
}

export type QueryValidationIssueKind =
  | 'unsupported_topic_entity'
  | 'unsupported_renderer'
  | 'unsupported_mode'
  | 'unsupported_feature'
  | 'missing_fields'
  | 'field_limit_exceeded'
  | 'unknown_field'
  | 'duplicate_field'
  | 'invalid_filter_field'
  | 'invalid_filter_op'
  | 'invalid_sort_field'
  | 'invalid_sort_direction'
  | 'invalid_pagination'

export interface QueryValidationIssue {
  kind: QueryValidationIssueKind
  field?: string
  op?: QueryFilterOp | string
  message: string
}

export interface QueryRepairHint {
  dropFields?: string[]
  dropSortFields?: string[]
  dropFilterFields?: string[]
  fallbackFields?: string[]
}

export type QueryResolutionStrategy = 'candidate' | 'repair' | 'fallback'

export interface QuerySchemaResolutionMetadata {
  source: QueryResolutionStrategy
  fallbackFields?: string[]
}

export interface WorkbenchQueryErrorPayload {
  code: 'INVALID_QUERY_SCHEMA'
  message: string
  details: QueryValidationIssue[]
  repairHint?: QueryRepairHint
}

export interface FieldOption {
  label: string
  value: string
}

export interface EditorDefinition {
  type: 'text' | 'select' | 'readonly'
  placeholder?: string
  options?: FieldOption[]
}

export interface FieldDefinition {
  key: string
  label: string
  valueType: ValueType
  sourcePath: string
  readable: boolean
  writable: boolean
  sortable: boolean
  filterableOps: QueryFilterOp[]
  groupable: boolean
  aggregatableMetrics: MetricType[]
  rendererTypes: string[]
  editor?: EditorDefinition
  enumOptions?: FieldOption[]
  relationKey?: string
}

export interface RendererDefinition {
  rendererType: string
  dataShape: string
  supportedEntities: string[]
  requiredFieldSets: string[][]
  optionalFieldSets: string[][]
  supportedActions: BlockActionType[]
  capabilities: Record<string, boolean>
}

export interface CommandDefinition {
  deltaType: string
  entity: string
  writableFields: string[]
  requiredPermissions: string[]
  requiresPreview: boolean
  requiresApprovalRule: boolean
  supportedRendererTypes: string[]
}

export interface BlockDefinitionDescriptor {
  blockType: string
  rendererType: string
  dataShape: string
  entity: string
  supportedActions: BlockActionType[]
  capabilities: Record<string, boolean>
}

export interface WorkbenchCatalogResponse {
  entities: Array<{
    topic: string
    entity: string
    blockTypes: string[]
  }>
  fields: FieldDefinition[]
  renderers: RendererDefinition[]
  commands: CommandDefinition[]
  blocks: BlockDefinitionDescriptor[]
}

export interface DataGridColumnSchema {
  key: string
  label: string
  valueType: ValueType
  editable: boolean
  width?: number
  editor?: EditorDefinition
}

export interface SlicePayload {
  rendererType: string
  dataShape: string
  schema: Record<string, unknown>
  data: Record<string, unknown>
  capabilities: Record<string, boolean>
  meta?: {
    querySchemaId?: string
    entity?: string
    totalCount?: number
  }
}

export interface WorkbenchQueryResolutionSuccess {
  ok: true
  querySchema: QuerySchema
  metadata: QuerySchemaResolutionMetadata
  slicePayload: SlicePayload
  attempts: number
  usedFallback: boolean
  resolutionStrategy: QueryResolutionStrategy
}

export interface WorkbenchQueryResolutionFailure {
  ok: false
  attempts: number
  lastQuerySchema: QuerySchema
  metadata: QuerySchemaResolutionMetadata
  usedFallback: boolean
  resolutionStrategy: QueryResolutionStrategy
  errorMessage: string
}

export type WorkbenchQueryResolutionResult =
  | WorkbenchQueryResolutionSuccess
  | WorkbenchQueryResolutionFailure

export interface DataGridRow {
  id: string
  version?: number
  values: Record<string, unknown>
}

export interface DataGridSlicePayload extends SlicePayload {
  rendererType: 'data-grid/v1'
  dataShape: string
  schema: {
    columns: DataGridColumnSchema[]
  }
  data: {
    rows: DataGridRow[]
  }
}

export interface GanttSliceItem {
  id: string
  version?: number
  title: string
  startDate: string
  endDate: string
  status: RequirementStatus
  ownerName?: string
  projectName?: string
  progress?: number
}

export interface GanttSlicePayload extends SlicePayload {
  rendererType: 'gantt/v1'
  dataShape: 'requirement-schedule'
  schema: {
    fields: string[]
  }
  data: {
    items: GanttSliceItem[]
    dependencies: Array<{ from: string; to: string }>
  }
}

export interface KanbanLane {
  key: string
  title: string
  statuses: RequirementStatus[]
}

export interface KanbanCard {
  id: string
  version?: number
  lane: string
  title: string
  priority: RequirementPriority
  ownerName?: string
  projectName?: string
  endDate?: string
  progress?: number
}

export interface KanbanSlicePayload extends SlicePayload {
  rendererType: 'kanban/v1'
  dataShape: 'requirement-board'
  schema: {
    lanes: KanbanLane[]
  }
  data: {
    cards: KanbanCard[]
  }
}

export interface BlockActionTarget {
  entity: string
  id?: string
  ids?: string[]
  field?: string
}

export interface BlockAction {
  actionType: BlockActionType
  rendererType: string
  dataShape: string
  widgetId: string
  workspaceId?: string
  target: BlockActionTarget
  payload: Record<string, unknown>
}

export interface TableCellEditCommittedPayload {
  rowId: string
  field: string
  value: unknown
  previousValue?: unknown
  rowVersion?: number
}

export interface TableRowSelectionChangedPayload {
  rowIds: string[]
}

export interface TableRequestAddColumnPayload {
  field: string
}

export interface TableRequestSortChangePayload {
  field: string
  direction: SortDirection
}

export interface TableRequestFilterChangePayload {
  field: string
  op: QueryFilterOp
  value: unknown
}

export interface MutationDelta {
  requestId?: string
  deltaType: string
  entity: string
  target: { ids: string[] }
  changes: Record<string, unknown>
  concurrency?: {
    targetVersions: Record<string, number>
    policy: 'reject_on_conflict'
  }
  context: {
    topic: string
    rendererType: string
    dataShape: string
    widgetId?: string
    workspaceId?: string
    querySchemaId?: string
  }
}

export interface CommandPreviewChange {
  field: string
  before: unknown
  after: unknown
}

export interface CommandPreview {
  deltaType: string
  entity: string
  targetIds: string[]
  summary: string
  changes: CommandPreviewChange[]
}

export interface WorkspaceRefreshPolicy {
  mode: RefreshMode
  querySchemaId?: string
  widgetId?: string
  workspaceId?: string
  slicePayload?: SlicePayload
}

export interface WorkspacePatch {
  patches: WorkspacePatchOperation[]
}

export interface MutationPreviewRequest {
  delta: MutationDelta
}

export interface MutationPreviewResponse {
  previewToken: string
  commandPreview: CommandPreview
  affectedVersions: Record<string, number>
  requiresApproval: boolean
  workspacePatchPlan?: WorkspacePatch
}

export interface MutationExecuteRequest {
  delta: MutationDelta
  previewToken: string
  idempotencyKey: string
}

export interface MutationResult {
  commandPreview: CommandPreview
  workspacePatch?: WorkspacePatch
  refreshPolicy: WorkspaceRefreshPolicy
  affectedVersions: Record<string, number>
}

export interface WidgetProtocol {
  blockType: string
  rendererType: string
  dataShape: string
  querySchemaId?: string
  slicePayload?: SlicePayload
  capabilities?: Record<string, boolean>
  fieldMapping?: RequirementProtocolFieldMapping
}

export interface RequirementProtocolFieldMapping {
  legacyToCanonical: Record<string, string>
  canonicalToLegacy: Record<string, string>
}

export const REQUIREMENT_FIELD_MAPPING: RequirementProtocolFieldMapping = {
  legacyToCanonical: {
    title: 'requirement.title',
    priority: 'requirement.priority',
    ownerName: 'requirement.owner.displayName',
    projectName: 'requirement.project.name',
    startDate: 'requirement.plannedStartDate',
    endDate: 'requirement.plannedEndDate',
    status: 'requirement.status',
    progress: 'requirement.progress',
  },
  canonicalToLegacy: {
    'requirement.title': 'title',
    'requirement.priority': 'priority',
    'requirement.owner.displayName': 'ownerName',
    'requirement.project.name': 'projectName',
    'requirement.plannedStartDate': 'startDate',
    'requirement.plannedEndDate': 'endDate',
    'requirement.status': 'status',
    'requirement.progress': 'progress',
  },
}

export type PrimaryListItem = RequirementListItem
export type PrimaryFieldMapping = RequirementProtocolFieldMapping
export const PRIMARY_FIELD_MAPPING: PrimaryFieldMapping = REQUIREMENT_FIELD_MAPPING
export const PRIMARY_TITLE_FIELD = PRIMARY_FIELD_MAPPING.legacyToCanonical.title
export const PRIMARY_OWNER_EMAIL_FIELD = 'requirement.owner.email'

export const REQUIREMENT_DATA_GRID_QUERY_EXAMPLE: QuerySchema = {
  id: 'query_requirement_grid_example',
  topic: 'requirement',
  entity: 'requirement',
  rendererType: 'data-grid/v1',
  dataShape: 'requirement-records',
  mode: 'record',
  fields: [
    { key: 'requirement.title' },
    { key: 'requirement.priority' },
    { key: 'requirement.owner.displayName' },
    { key: 'requirement.project.name' },
    { key: 'requirement.plannedStartDate' },
    { key: 'requirement.plannedEndDate' },
    { key: 'requirement.status' },
    { key: 'requirement.progress' },
  ],
  sort: [{ field: 'requirement.plannedStartDate', direction: 'asc' }],
  pagination: { page: 1, pageSize: 50 },
}

export const REQUIREMENT_UPDATE_FIELDS_DELTA_EXAMPLE: MutationDelta = {
  requestId: 'delta_requirement_update_example',
  deltaType: 'update_fields',
  entity: 'requirement',
  target: { ids: ['requirement_wallet_pool'] },
  changes: {
    ownerId: 'user_zhangsan',
    status: 'in_progress',
  },
  concurrency: {
    targetVersions: {
      requirement_wallet_pool: 3,
    },
    policy: 'reject_on_conflict',
  },
  context: {
    topic: 'requirement',
    rendererType: 'data-grid/v1',
    dataShape: 'requirement-records',
    widgetId: 'widget_requirement_table',
    workspaceId: 'workspace_requirement_example',
    querySchemaId: 'query_requirement_grid_example',
  },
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
      type: 'protocolDataGrid'
      items: Array<Record<string, unknown>>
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
  template:
    | 'bug_dashboard'
    | 'knowledge_brief'
    | 'revenue_dashboard'
    | 'requirement_workspace'
    | 'project_dashboard'
    | 'protocol_workspace'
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
