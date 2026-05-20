import { db } from './appDb'
import type {
  BugEntity,
  BugTableItem,
  GanttTaskItem,
  ProjectEntity,
  RequirementListItem,
  TreeTableItem,
  RelatedProjectRow,
  RevenuePoint,
} from '../shared/protocols'
import { formatMonthRange, makeId } from '../shared/utils'

const getUsersMap = async () => {
  const users = await db.users.toArray()
  return new Map(users.map((user) => [user.id, user]))
}

const getProjectsMap = async () => {
  const projects = await db.projects.toArray()
  return new Map(projects.map((project) => [project.id, project]))
}

const requirementToListItem = (
  requirement: {
    id: string
    title: string
    priority: 'P0' | 'P1' | 'P2'
    status: 'planned' | 'in_progress' | 'review' | 'done'
    ownerId: string
    projectId: string
    startDate: string
    endDate: string
    progress: number
    parentId?: string
  },
  usersMap: Map<string, Awaited<ReturnType<typeof db.users.toArray>>[number]>,
  projectsMap: Map<string, ProjectEntity>,
): RequirementListItem => ({
  id: requirement.id,
  title: requirement.title,
  priority: requirement.priority,
  ownerName: usersMap.get(requirement.ownerId)?.name ?? '未知',
  projectName: projectsMap.get(requirement.projectId)?.name ?? '未知项目',
  startDate: requirement.startDate,
  endDate: requirement.endDate,
  status: requirement.status,
  progress: requirement.progress,
  parentId: requirement.parentId,
})

export const conversationRepository = {
  list: () => db.conversations.orderBy('createdAt').reverse().toArray(),
  rename: async (conversationId: string, title: string) => {
    await db.conversations.update(conversationId, { title })
  },
  remove: async (conversationId: string) => {
    const workspaceIds = (
      await db.workspaces.where('conversationId').equals(conversationId).toArray()
    ).map((workspace) => workspace.id)

    await db.transaction(
      'rw',
      [
        db.conversations,
        db.messages,
        db.workspaces,
        db.workspaceEvents,
        db.anchors,
        db.retrievalHits,
        db.traces,
        db.approvals,
        db.personalWorkbenches,
      ],
      async () => {
        await db.conversations.delete(conversationId)
        await db.messages.where('conversationId').equals(conversationId).delete()
        await db.workspaces.where('conversationId').equals(conversationId).delete()
        await db.anchors.where('conversationId').equals(conversationId).delete()
        await db.retrievalHits.where('conversationId').equals(conversationId).delete()
        await db.traces.where('conversationId').equals(conversationId).delete()
        await db.approvals.where('conversationId').equals(conversationId).delete()
        await db.workspaceEvents.where('conversationId').equals(conversationId).delete()
        if (workspaceIds.length) {
          await db.personalWorkbenches
            .where('sourceConversationId')
            .equals(conversationId)
            .delete()
        }
      },
    )
  },
}

export const bugRepository = {
  async queryByPrompt(input: string) {
    const { start, end } = formatMonthRange(input)
    const usersMap = await getUsersMap()
    const rows = await db.bugs
      .filter((bug) => bug.createdAt >= start && bug.createdAt <= end)
      .toArray()

    const items: BugTableItem[] = rows.map((bug) => ({
      id: bug.id,
      title: bug.title,
      severity: bug.severity,
      assigneeName: usersMap.get(bug.assigneeId)?.name ?? '未知',
      createdAt: bug.createdAt,
      status: bug.status,
    }))

    return {
      rangeLabel: input.includes('5月') || input.includes('6月') ? '2026年5月-6月' : '最近两个月',
      items,
      total: items.length,
      highCount: items.filter((item) => item.severity === 'high').length,
      openCount: items.filter((item) => item.status !== 'closed').length,
    }
  },
  async createAndAssign(payload: {
    title: string
    severity: BugEntity['severity']
    assigneeName: string
  }) {
    const users = await db.users.toArray()
    const assignee = users.find((user) => user.name === payload.assigneeName) ?? users[0]
    const bug: BugEntity = {
      id: makeId('bug'),
      title: payload.title,
      severity: payload.severity,
      status: 'open',
      assigneeId: assignee.id,
      projectId: 'project_wallet_growth',
      createdAt: '2026-06-28',
      dueDate: '2026-07-03',
    }

    await db.bugs.add(bug)

    return {
      bug,
      item: {
        id: bug.id,
        title: bug.title,
        severity: bug.severity,
        assigneeName: assignee.name,
        createdAt: bug.createdAt,
        status: bug.status,
      } satisfies BugTableItem,
    }
  },
}

export const knowledgeRepository = {
  listAll: () => db.knowledgeDocs.toArray(),
}

export const requirementRepository = {
  async queryPool() {
    const usersMap = await getUsersMap()
    const projectsMap = await getProjectsMap()
    const requirements = await db.requirements.toArray()
    const items = requirements.map((requirement) => requirementToListItem(requirement, usersMap, projectsMap))

    const chartItems = [
      { label: '规划中', value: items.filter((item) => item.status === 'planned').length },
      { label: '进行中', value: items.filter((item) => item.status === 'in_progress').length },
      { label: '评审中', value: items.filter((item) => item.status === 'review').length },
      { label: '已完成', value: items.filter((item) => item.status === 'done').length },
    ]

    return {
      items,
      ganttItems: items.map(
        (item) =>
          ({
            id: item.id,
            title: item.title,
            ownerName: item.ownerName,
            projectName: item.projectName,
            startDate: item.startDate,
            endDate: item.endDate,
            status: item.status,
            progress: item.progress,
            parentId: item.parentId,
          }) satisfies GanttTaskItem,
      ),
      treeItems: buildRequirementTree(items),
      chartItems,
    }
  },
}

const buildRequirementTree = (items: RequirementListItem[]): TreeTableItem[] => {
  const nodeMap = new Map<string, TreeTableItem>()
  items.forEach((item) => {
    nodeMap.set(item.id, { ...item, children: [] })
  })

  const roots: TreeTableItem[] = []

  nodeMap.forEach((node) => {
    if (node.parentId) {
      const parent = nodeMap.get(node.parentId)
      if (parent) {
        parent.children = [...(parent.children ?? []), node]
        return
      }
    }

    roots.push(node)
  })

  return roots
}

export const revenueRepository = {
  async summary(orgName: string) {
    const snapshots = await db.revenueSnapshots
      .filter((row) => row.orgName.includes(orgName))
      .toArray()

    const points: RevenuePoint[] = snapshots.map((item) => ({
      month: item.month,
      revenue: item.revenue,
      target: item.target,
    }))

    const latest = snapshots.at(-1)

    return {
      orgName,
      points,
      latestRevenue: latest?.revenue ?? 0,
      latestTarget: latest?.target ?? 0,
      yoy: latest?.yoy ?? 0,
      relatedProjectIds: latest?.relatedProjectIds ?? [],
    }
  },
  async relatedProjects(orgName: string) {
    const snapshots = await db.revenueSnapshots
      .filter((row) => row.orgName.includes(orgName))
      .toArray()
    const latest = snapshots.at(-1)
    const usersMap = await getUsersMap()
    const projectsMap = await getProjectsMap()

    const rows: RelatedProjectRow[] = (latest?.relatedProjectIds ?? [])
      .map((projectId) => projectsMap.get(projectId))
      .filter((project): project is ProjectEntity => Boolean(project))
      .map((project) => ({
        id: project.id,
        ownerName: usersMap.get(project.ownerId)?.name ?? '未知',
        projectName: project.name,
        projectTime: `${project.startDate} ~ ${project.endDate}`,
        status: project.status,
      }))

    return rows
  },
}
