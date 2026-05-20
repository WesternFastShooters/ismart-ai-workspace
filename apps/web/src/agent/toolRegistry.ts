import { pmoApi } from '../api/pmoApi'
import type { PendingApproval } from '../shared/protocols'

export const toolRegistry = {
  queryBugs(input: string) {
    return pmoApi.queryBugs(input)
  },
  createBug(payload: PendingApproval['payload']) {
    return pmoApi.createBug(payload)
  },
  revenueSummary(orgName: string) {
    return pmoApi.revenueSummary(orgName)
  },
  requirementPool() {
    return pmoApi.queryRequirementPool()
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
}
