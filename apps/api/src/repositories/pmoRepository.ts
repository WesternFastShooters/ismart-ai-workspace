import { prisma } from '../lib/prisma'
import type {
  BugEntity,
  CreateBugRequest,
  CreateBugResponse,
  KnowledgeDocEntity,
  MilestoneEntity,
  ProjectEntity,
  RequirementEntity,
  RevenueSnapshotEntity,
  TaskEntity,
  UserEntity,
} from '@ismart/shared/protocols'
import { makeId } from '@ismart/shared/utils'

const parseJsonArray = (value: string | null | undefined) => {
  if (!value) return [] as string[]
  try {
    return JSON.parse(value) as string[]
  } catch {
    return []
  }
}

const mapUser = (row: { id: string; name: string; title: string }): UserEntity => ({
  id: row.id,
  name: row.name,
  title: row.title,
})

const mapProject = (row: {
  id: string
  orgName: string
  name: string
  ownerId: string
  startDate: string
  endDate: string
  status: string
  relatedRevenue: boolean
}): ProjectEntity => ({
  id: row.id,
  orgName: row.orgName,
  name: row.name,
  ownerId: row.ownerId,
  startDate: row.startDate,
  endDate: row.endDate,
  status: row.status as ProjectEntity['status'],
  relatedRevenue: row.relatedRevenue,
})

const mapBug = (row: {
  id: string
  title: string
  severity: string
  status: string
  assigneeId: string
  projectId: string
  createdAt: string
  dueDate: string
}): BugEntity => ({
  id: row.id,
  title: row.title,
  severity: row.severity as BugEntity['severity'],
  status: row.status as BugEntity['status'],
  assigneeId: row.assigneeId,
  projectId: row.projectId,
  createdAt: row.createdAt,
  dueDate: row.dueDate,
})

const mapRequirement = (row: {
  id: string
  title: string
  priority: string
  status: string
  ownerId: string
  projectId: string
  startDate: string
  endDate: string
  progress: number
  parentId: string | null
}): RequirementEntity => ({
  id: row.id,
  title: row.title,
  priority: row.priority as RequirementEntity['priority'],
  status: row.status as RequirementEntity['status'],
  ownerId: row.ownerId,
  projectId: row.projectId,
  startDate: row.startDate,
  endDate: row.endDate,
  progress: row.progress,
  parentId: row.parentId ?? undefined,
})

const mapTask = (row: {
  id: string
  title: string
  status: string
  priority: string
  assigneeId: string
  projectId: string
  startDate: string
  dueDate: string
  progress: number
  parentId: string | null
}): TaskEntity => ({
  id: row.id,
  title: row.title,
  status: row.status as TaskEntity['status'],
  priority: row.priority as TaskEntity['priority'],
  assigneeId: row.assigneeId,
  projectId: row.projectId,
  startDate: row.startDate,
  dueDate: row.dueDate,
  progress: row.progress,
  parentId: row.parentId ?? undefined,
})

const mapMilestone = (row: {
  id: string
  title: string
  description: string
  status: string
  ownerId: string
  projectId: string
  dueDate: string
  progress: number
  order: number
}): MilestoneEntity => ({
  id: row.id,
  title: row.title,
  description: row.description,
  status: row.status as MilestoneEntity['status'],
  ownerId: row.ownerId,
  projectId: row.projectId,
  dueDate: row.dueDate,
  progress: row.progress,
  order: row.order,
})

const mapRevenueSnapshot = (row: {
  id: string
  orgName: string
  month: string
  revenue: number
  target: number
  yoy: number
  relatedProjectIdsJson: string
}): RevenueSnapshotEntity => ({
  id: row.id,
  orgName: row.orgName,
  month: row.month,
  revenue: row.revenue,
  target: row.target,
  yoy: row.yoy,
  relatedProjectIds: parseJsonArray(row.relatedProjectIdsJson),
})

const mapKnowledgeDoc = (row: {
  id: string
  title: string
  category: string
  content: string
  tagsJson: string
  source: string
}): KnowledgeDocEntity => ({
  id: row.id,
  title: row.title,
  category: row.category as KnowledgeDocEntity['category'],
  content: row.content,
  tags: parseJsonArray(row.tagsJson),
  source: row.source,
})

export const pmoRepository = {
  listUsers: async () => (await prisma.user.findMany()).map(mapUser),
  listProjects: async () => (await prisma.project.findMany()).map(mapProject),
  listBugs: async () => (await prisma.bug.findMany({ orderBy: { createdAt: 'asc' } })).map(mapBug),
  listRequirements: async () =>
    (await prisma.requirement.findMany({ orderBy: [{ startDate: 'asc' }, { id: 'asc' }] })).map(
      mapRequirement,
    ),
  listTasks: async () =>
    (await prisma.task.findMany({ orderBy: [{ startDate: 'asc' }, { id: 'asc' }] })).map(mapTask),
  listMilestones: async () =>
    (await prisma.milestone.findMany({ orderBy: [{ dueDate: 'asc' }, { order: 'asc' }] })).map(
      mapMilestone,
    ),
  listRevenueSnapshots: async () =>
    (await prisma.revenueSnapshot.findMany({ orderBy: { month: 'asc' } })).map(mapRevenueSnapshot),
  listKnowledgeDocs: async () => (await prisma.knowledgeDoc.findMany()).map(mapKnowledgeDoc),
  async createBug(payload: CreateBugRequest): Promise<CreateBugResponse> {
    const assignee =
      (await prisma.user.findFirst({ where: { name: payload.assigneeName } })) ??
      (await prisma.user.findFirstOrThrow({ orderBy: { id: 'asc' } }))

    const bugRow = await prisma.bug.create({
      data: {
        id: makeId('bug'),
        title: payload.title,
        severity: payload.severity,
        status: 'open',
        assigneeId: assignee.id,
        projectId: 'project_wallet_growth',
        createdAt: '2026-06-28',
        dueDate: '2026-07-03',
      },
    })

    const bug = mapBug(bugRow)

    return {
      bug,
      item: {
        id: bug.id,
        title: bug.title,
        severity: bug.severity,
        assigneeName: assignee.name,
        createdAt: bug.createdAt,
        status: bug.status,
      },
    }
  },
}
