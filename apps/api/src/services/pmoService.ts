import type {
  AnalyticChartDatum,
  BugQueryResponse,
  CreateBugRequest,
  CreateBugResponse,
  MilestoneListItem,
  GanttTaskItem,
  KnowledgeSearchResponse,
  MetricCardItem,
  ProjectDashboardCard,
  ProjectDashboardResponse,
  RelatedProjectRow,
  RequirementListItem,
  RequirementPoolResponse,
  TaskListItem,
  RevenueSummaryResponse,
  TreeTableItem,
} from '@ismart/shared/protocols'
import { nowIso } from '@ismart/shared/utils'
import { pmoRepository } from '../repositories/pmoRepository'

const formatMonthRange = (input: string) => {
  const hasMay = /5\s*月/.test(input)
  const hasJune = /6\s*月/.test(input)

  if (hasMay && hasJune) return { start: '2026-05-01', end: '2026-06-30', label: '2026年5月-6月' }
  if (hasMay) return { start: '2026-05-01', end: '2026-05-31', label: '2026年5月' }
  if (hasJune) return { start: '2026-06-01', end: '2026-06-30', label: '2026年6月' }
  return { start: '2026-05-01', end: '2026-06-30', label: '最近两个月' }
}

const buildRequirementTree = (items: RequirementListItem[]): TreeTableItem[] => {
  const nodeMap = new Map<string, TreeTableItem>()
  items.forEach((item) => nodeMap.set(item.id, { ...item, children: [] }))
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

const isOverdue = (dueDate: string, status: string) => {
  const today = new Date().toISOString().slice(0, 10)
  return dueDate < today && status !== 'done'
}

const buildProjectDashboardCards = async (): Promise<ProjectDashboardResponse> => {
  const [projects, bugs, requirements, tasks, milestones, users] = await Promise.all([
    pmoRepository.listProjects(),
    pmoRepository.listBugs(),
    pmoRepository.listRequirements(),
    pmoRepository.listTasks(),
    pmoRepository.listMilestones(),
    pmoRepository.listUsers(),
  ])

  const userMap = new Map(users.map((user) => [user.id, user]))

  const projectCards: ProjectDashboardCard[] = projects.map((project) => {
    const projectBugs = bugs.filter((bug) => bug.projectId === project.id)
    const projectRequirements = requirements.filter((req) => req.projectId === project.id)
    const projectTasks = tasks.filter((task) => task.projectId === project.id)
    const projectMilestones = milestones.filter((milestone) => milestone.projectId === project.id)

    return {
      id: project.id,
      orgName: project.orgName,
      projectName: project.name,
      ownerName: userMap.get(project.ownerId)?.name ?? '未知',
      timeRange: `${project.startDate} ~ ${project.endDate}`,
      status: project.status,
      bugCount: projectBugs.length,
      requirementCount: projectRequirements.length,
      taskCount: projectTasks.length,
      openTaskCount: projectTasks.filter((task) => task.status !== 'done').length,
      milestoneCount: projectMilestones.length,
      riskMilestoneCount: projectMilestones.filter((milestone) => milestone.status === 'at_risk').length,
    }
  })

  const summaryCards: MetricCardItem[] = [
    {
      key: 'project_total',
      label: '项目总数',
      value: String(projectCards.length),
      trend: `${projectCards.filter((card) => card.status === 'healthy').length} 个健康`,
    },
    {
      key: 'project_risk',
      label: '风险项目',
      value: String(projectCards.filter((card) => card.status !== 'healthy').length),
      trend: `${projectCards.filter((card) => card.status === 'delayed').length} 个延期`,
    },
    {
      key: 'open_bug',
      label: '未关闭 bug',
      value: String(bugs.filter((bug) => bug.status !== 'closed').length),
      trend: `${bugs.filter((bug) => bug.severity === 'high').length} 个高危`,
    },
    {
      key: 'risk_milestone',
      label: '风险里程碑',
      value: String(milestones.filter((milestone) => milestone.status === 'at_risk').length),
      trend: `${tasks.filter((task) => isOverdue(task.dueDate, task.status)).length} 个任务逾期`,
    },
  ]

  return {
    summaryCards,
    projectCards,
  }
}

const summarizeKnowledge = (input: string, docs: Array<{ content: string; category: string }>) => {
  if (input.includes('实习生')) {
    return '先从会议纪要、风险清单、周报和 action item 跟进做起，再逐步接手里程碑推进与跨团队协同。'
  }
  if (input.includes('领导') && input.includes('看法')) {
    return '从现有知识条目看，领导更关心交付节奏、跨团队依赖暴露是否及时、风险是否有 owner，以及项目对业务目标的直接影响。'
  }
  return docs[0]?.content ?? '当前知识库未检索到足够信息。'
}

export const pmoService = {
  async queryBugs(input: string): Promise<BugQueryResponse> {
    const { start, end, label } = formatMonthRange(input)
    const [bugs, users] = await Promise.all([pmoRepository.listBugs(), pmoRepository.listUsers()])
    const usersMap = new Map(users.map((user) => [user.id, user]))
    const items = bugs
      .filter((bug) => bug.createdAt >= start && bug.createdAt <= end)
      .map((bug) => ({
        id: bug.id,
        title: bug.title,
        severity: bug.severity,
        assigneeName: usersMap.get(bug.assigneeId)?.name ?? '未知',
        createdAt: bug.createdAt,
        status: bug.status,
      }))

    return {
      rangeLabel: label,
      items,
      total: items.length,
      highCount: items.filter((item) => item.severity === 'high').length,
      openCount: items.filter((item) => item.status !== 'closed').length,
    }
  },

  createBug: (payload: CreateBugRequest): Promise<CreateBugResponse> => pmoRepository.createBug(payload),

  async queryRequirements(): Promise<RequirementPoolResponse> {
    const [requirements, users, projects] = await Promise.all([
      pmoRepository.listRequirements(),
      pmoRepository.listUsers(),
      pmoRepository.listProjects(),
    ])

    const usersMap = new Map(users.map((user) => [user.id, user]))
    const projectsMap = new Map(projects.map((project) => [project.id, project]))
    const items: RequirementListItem[] = requirements.map((item) => ({
      id: item.id,
      title: item.title,
      priority: item.priority,
      ownerName: usersMap.get(item.ownerId)?.name ?? '未知',
      projectName: projectsMap.get(item.projectId)?.name ?? '未知项目',
      startDate: item.startDate,
      endDate: item.endDate,
      status: item.status,
      progress: item.progress,
      parentId: item.parentId,
    }))

    const ganttItems: GanttTaskItem[] = items.map((item) => ({ ...item }))
    const chartItems: AnalyticChartDatum[] = [
      { label: '规划中', value: items.filter((item) => item.status === 'planned').length },
      { label: '进行中', value: items.filter((item) => item.status === 'in_progress').length },
      { label: '评审中', value: items.filter((item) => item.status === 'review').length },
      { label: '已完成', value: items.filter((item) => item.status === 'done').length },
    ]

    return {
      items,
      ganttItems,
      treeItems: buildRequirementTree(items),
      chartItems,
      kanbanItems: items,
    }
  },

  async queryTasks(): Promise<TaskListItem[]> {
    const [tasks, users, projects] = await Promise.all([
      pmoRepository.listTasks(),
      pmoRepository.listUsers(),
      pmoRepository.listProjects(),
    ])

    const userMap = new Map(users.map((user) => [user.id, user]))
    const projectMap = new Map(projects.map((project) => [project.id, project]))

    return tasks.map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      priority: task.priority,
      assigneeName: userMap.get(task.assigneeId)?.name ?? '未知',
      projectName: projectMap.get(task.projectId)?.name ?? '未知项目',
      startDate: task.startDate,
      dueDate: task.dueDate,
      progress: task.progress,
      parentId: task.parentId,
    }))
  },

  async queryMilestones(): Promise<MilestoneListItem[]> {
    const [milestones, users, projects] = await Promise.all([
      pmoRepository.listMilestones(),
      pmoRepository.listUsers(),
      pmoRepository.listProjects(),
    ])

    const userMap = new Map(users.map((user) => [user.id, user]))
    const projectMap = new Map(projects.map((project) => [project.id, project]))

    return milestones.map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      description: milestone.description,
      status: milestone.status,
      ownerName: userMap.get(milestone.ownerId)?.name ?? '未知',
      projectName: projectMap.get(milestone.projectId)?.name ?? '未知项目',
      dueDate: milestone.dueDate,
      progress: milestone.progress,
      order: milestone.order,
    }))
  },

  queryProjectDashboard: async (): Promise<ProjectDashboardResponse> => buildProjectDashboardCards(),

  async queryRevenueSummary(orgName: string): Promise<RevenueSummaryResponse> {
    const snapshots = (await pmoRepository.listRevenueSnapshots()).filter((row) => row.orgName.includes(orgName))
    const latest = snapshots.at(-1)
    return {
      orgName,
      points: snapshots.map((item) => ({
        month: item.month,
        revenue: item.revenue,
        target: item.target,
      })),
      latestRevenue: latest?.revenue ?? 0,
      latestTarget: latest?.target ?? 0,
      yoy: latest?.yoy ?? 0,
      relatedProjectIds: latest?.relatedProjectIds ?? [],
    }
  },

  async queryRelatedProjects(orgName: string): Promise<RelatedProjectRow[]> {
    const [summary, projects, users] = await Promise.all([
      this.queryRevenueSummary(orgName),
      pmoRepository.listProjects(),
      pmoRepository.listUsers(),
    ])
    const projectMap = new Map(projects.map((project) => [project.id, project]))
    const userMap = new Map(users.map((user) => [user.id, user]))

    return summary.relatedProjectIds
      .map((projectId) => projectMap.get(projectId))
      .filter((project): project is NonNullable<typeof project> => Boolean(project))
      .map((project) => ({
        id: project.id,
        ownerName: userMap.get(project.ownerId)?.name ?? '未知',
        projectName: project.name,
        projectTime: `${project.startDate} ~ ${project.endDate}`,
        status: project.status,
      }))
  },

  async searchKnowledge(query: string, conversationId: string): Promise<KnowledgeSearchResponse> {
    const docs = await pmoRepository.listKnowledgeDocs()
    const matched = docs
      .map((doc) => {
        let score = 0
        for (const tag of doc.tags) {
          if (query.includes(tag)) score += 2
        }
        if (query.includes('实习生') && doc.category === 'career') score += 3
        if (query.includes('领导') && doc.category === 'leadership') score += 3
        if (query.includes('钱包科技') && doc.category === 'project') score += 2
        return { doc, score }
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.doc)

    return {
      summary: summarizeKnowledge(query, matched),
      citations: matched.map((doc) => ({
        id: doc.id,
        title: doc.title,
        snippet: doc.content.slice(0, 72),
        source: doc.source,
      })),
      retrievalHit: matched.length
        ? {
            id: `retrieval_${conversationId}_${matched.length}`,
            conversationId,
            query,
            matchedDocumentIds: matched.map((doc) => doc.id),
            createdAt: nowIso(),
          }
        : undefined,
    }
  },
}
