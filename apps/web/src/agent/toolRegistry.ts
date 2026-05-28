import { pmoApi } from '../api/pmoApi'
import type {
  CreateBugRequest,
  MutationExecuteRequest,
  MutationPreviewRequest,
  PendingApproval,
  QuerySchema,
} from '../shared/protocols'

export const toolRegistry = {
  queryBugs(input: string) {
    return pmoApi.queryBugs(input)
  },
  createBug(payload: PendingApproval['payload']) {
    return pmoApi.createBug(payload as CreateBugRequest)
  },
  revenueSummary(orgName: string) {
    return pmoApi.revenueSummary(orgName)
  },
  projectDashboard() {
    return pmoApi.projectDashboard()
  },
  queryTasks() {
    return pmoApi.queryTasks()
  },
  queryMilestones() {
    return pmoApi.queryMilestones()
  },
  relatedProjects(orgName: string) {
    return pmoApi.relatedProjects(orgName)
  },
  retrieveKnowledge(input: string, conversationId: string) {
    return pmoApi.knowledgeSearch(input, conversationId)
  },
  getWorkbenchCatalog() {
    return pmoApi.getWorkbenchCatalog()
  },
  queryWorkbench(payload: QuerySchema) {
    return pmoApi.queryWorkbench(payload)
  },
  previewWorkbenchDelta(payload: MutationPreviewRequest) {
    return pmoApi.previewWorkbenchDelta(payload)
  },
  executeWorkbenchDelta(payload: MutationExecuteRequest) {
    return pmoApi.executeWorkbenchDelta(payload)
  },
}
