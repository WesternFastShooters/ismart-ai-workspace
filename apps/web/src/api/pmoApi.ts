import type {
  BugQueryResponse,
  ChartItemsResponse,
  CreateBugRequest,
  CreateBugResponse,
  GanttItemsResponse,
  KnowledgeSearchResponse,
  LlmChatMessage,
  LlmChatResponse,
  MilestoneListItem,
  MilestoneListResponse,
  ProjectDashboardResponse,
  RelatedProjectRow,
  RelatedProjectsResponse,
  RequirementPoolTableResponse,
  TaskListItem,
  TaskListResponse,
  TreeItemsResponse,
  RevenueSummaryResponse,
} from '@ismart/shared/generated'
import type { RequirementPoolResponse } from '@ismart/shared/protocols'
import { apiRequest } from './client'

const withQuery = (path: string, query: Record<string, string | undefined>) => {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value) params.set(key, value)
  })
  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}

export const pmoApi = {
  queryBugs: (q: string) =>
    apiRequest<BugQueryResponse>(withQuery('/api/bugs', { q })),

  createBug: (payload: CreateBugRequest) =>
    apiRequest<CreateBugResponse>('/api/bugs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  async queryRequirementPool(): Promise<RequirementPoolResponse> {
    const [table, gantt, tree, chart] = await Promise.all([
      apiRequest<RequirementPoolTableResponse>('/api/requirements'),
      apiRequest<GanttItemsResponse>('/api/requirements/views/gantt'),
      apiRequest<TreeItemsResponse>('/api/requirements/views/tree'),
      apiRequest<ChartItemsResponse>('/api/requirements/views/chart'),
    ])

    return {
      items: table.items,
      kanbanItems: table.kanbanItems,
      ganttItems: gantt.items,
      treeItems: tree.items,
      chartItems: chart.items,
    }
  },

  revenueSummary: (orgName: string) =>
    apiRequest<RevenueSummaryResponse>(withQuery('/api/revenue/summary', { orgName })),

  relatedProjects: async (orgName: string) =>
    (await apiRequest<RelatedProjectsResponse>(withQuery('/api/revenue/related-projects', { orgName }))).items,

  knowledgeSearch: (query: string, conversationId: string) =>
    apiRequest<KnowledgeSearchResponse>(
      withQuery('/api/knowledge/search', { query, conversationId }),
    ),

  queryTasks: async (): Promise<{ items: TaskListItem[] }> => apiRequest<TaskListResponse>('/api/tasks'),

  queryMilestones: async (): Promise<{ items: MilestoneListItem[] }> =>
    apiRequest<MilestoneListResponse>('/api/milestones'),

  projectDashboard: () => apiRequest<ProjectDashboardResponse>('/api/projects/dashboard'),

  llmChat: (messages: LlmChatMessage[], temperature?: number) =>
    apiRequest<LlmChatResponse>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        messages,
        temperature,
      }),
    }),
}
