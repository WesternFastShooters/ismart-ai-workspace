import type {
  BugQueryResponse,
  MutationExecuteRequest,
  MutationPreviewRequest,
  MutationPreviewResponse,
  MutationResult,
  CreateBugRequest,
  CreateBugResponse,
  KnowledgeSearchResponse,
  LlmChatMessage,
  LlmChatResponse,
  MilestoneListItem,
  MilestoneListResponse,
  ProjectDashboardResponse,
  QuerySchema,
  RelatedProjectsResponse,
  SlicePayload,
  TaskListItem,
  TaskListResponse,
  RevenueSummaryResponse,
  WorkbenchCatalogResponse,
} from '@ismart/shared/generated'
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

  getWorkbenchCatalog: () => apiRequest<WorkbenchCatalogResponse>('/api/workbench/catalog'),

  queryWorkbench: (payload: QuerySchema) =>
    apiRequest<SlicePayload>('/api/workbench/query', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  previewWorkbenchDelta: (payload: MutationPreviewRequest, actorId = 'user_zhangsan') =>
    apiRequest<MutationPreviewResponse>('/api/workbench/delta/preview', {
      method: 'POST',
      headers: { 'X-Demo-Actor-Id': actorId },
      body: JSON.stringify(payload),
    }),

  executeWorkbenchDelta: (payload: MutationExecuteRequest, actorId = 'user_zhangsan') =>
    apiRequest<MutationResult>('/api/workbench/delta/execute', {
      method: 'POST',
      headers: { 'X-Demo-Actor-Id': actorId },
      body: JSON.stringify(payload),
    }),
}
