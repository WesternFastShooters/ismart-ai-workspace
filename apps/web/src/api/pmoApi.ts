import type {
  BugQueryResponse,
  CreateBugRequest,
  CreateBugResponse,
  MilestoneListItem,
  KnowledgeSearchResponse,
  LlmChatMessage,
  LlmChatResponse,
  ProjectDashboardResponse,
  RelatedProjectRow,
  RequirementPoolResponse,
  TaskListItem,
  RevenueSummaryResponse,
} from '@ismart/shared/protocols'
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
      apiRequest<{ items: RequirementPoolResponse['items']; kanbanItems: RequirementPoolResponse['kanbanItems'] }>(
        '/api/requirements',
      ),
      apiRequest<{ items: RequirementPoolResponse['ganttItems'] }>('/api/requirements/views/gantt'),
      apiRequest<{ items: RequirementPoolResponse['treeItems'] }>('/api/requirements/views/tree'),
      apiRequest<{ items: RequirementPoolResponse['chartItems'] }>('/api/requirements/views/chart'),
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
    (await apiRequest<{ items: RelatedProjectRow[] }>(
      withQuery('/api/revenue/related-projects', { orgName }),
    )).items,

  knowledgeSearch: (query: string, conversationId: string) =>
    apiRequest<KnowledgeSearchResponse>(
      withQuery('/api/knowledge/search', { query, conversationId }),
    ),

  queryTasks: () => apiRequest<{ items: TaskListItem[] }>('/api/tasks'),

  queryMilestones: () => apiRequest<{ items: MilestoneListItem[] }>('/api/milestones'),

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
