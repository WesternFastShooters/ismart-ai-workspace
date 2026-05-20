import type {
  BugEntity,
  ConversationEntity,
  KnowledgeDocEntity,
  ProjectEntity,
  RequirementEntity,
  RevenueSnapshotEntity,
  UserEntity,
} from '../shared/protocols'
import { makeId, nowIso } from '../shared/utils'
import { db } from './appDb'

const users: UserEntity[] = [
  { id: 'user_zhangsan', name: '张三', title: '高级 PMO' },
  { id: 'user_lisi', name: '李四', title: '项目经理' },
  { id: 'user_wangmin', name: '王敏', title: '钱包科技负责人' },
  { id: 'user_chenchen', name: '陈晨', title: '研发负责人' },
]

const projects: ProjectEntity[] = [
  {
    id: 'project_wallet_growth',
    orgName: '钱包科技',
    name: '钱包拉新增长项目',
    ownerId: 'user_wangmin',
    startDate: '2026-04-03',
    endDate: '2026-07-18',
    status: 'healthy',
    relatedRevenue: true,
  },
  {
    id: 'project_wallet_risk',
    orgName: '钱包科技',
    name: '支付风控升级项目',
    ownerId: 'user_chenchen',
    startDate: '2026-05-06',
    endDate: '2026-08-01',
    status: 'risk',
    relatedRevenue: true,
  },
  {
    id: 'project_bg_delivery',
    orgName: '粤港澳大湾区BG',
    name: 'BG 重点项目交付治理',
    ownerId: 'user_lisi',
    startDate: '2026-03-12',
    endDate: '2026-06-30',
    status: 'delayed',
    relatedRevenue: false,
  },
]

const bugs: BugEntity[] = [
  {
    id: 'bug_1',
    title: '支付页验证码重复发送',
    severity: 'high',
    status: 'open',
    assigneeId: 'user_zhangsan',
    projectId: 'project_wallet_growth',
    createdAt: '2026-05-08',
    dueDate: '2026-05-12',
  },
  {
    id: 'bug_2',
    title: '风控规则回滚后白名单失效',
    severity: 'high',
    status: 'in_progress',
    assigneeId: 'user_chenchen',
    projectId: 'project_wallet_risk',
    createdAt: '2026-05-16',
    dueDate: '2026-05-22',
  },
  {
    id: 'bug_3',
    title: '账单页导出为空',
    severity: 'medium',
    status: 'open',
    assigneeId: 'user_lisi',
    projectId: 'project_wallet_growth',
    createdAt: '2026-06-03',
    dueDate: '2026-06-11',
  },
  {
    id: 'bug_4',
    title: '移动端审批状态不同步',
    severity: 'medium',
    status: 'closed',
    assigneeId: 'user_zhangsan',
    projectId: 'project_bg_delivery',
    createdAt: '2026-06-17',
    dueDate: '2026-06-21',
  },
]

const requirements: RequirementEntity[] = [
  {
    id: 'req_1',
    title: '统一需求池入口',
    priority: 'P0',
    status: 'in_progress',
    ownerId: 'user_zhangsan',
    projectId: 'project_bg_delivery',
    startDate: '2026-05-06',
    endDate: '2026-05-28',
    progress: 72,
  },
  {
    id: 'req_1_1',
    title: '需求分组与标签',
    priority: 'P1',
    status: 'review',
    ownerId: 'user_lisi',
    projectId: 'project_bg_delivery',
    startDate: '2026-05-09',
    endDate: '2026-05-18',
    progress: 92,
    parentId: 'req_1',
  },
  {
    id: 'req_1_2',
    title: '审批人字段扩展',
    priority: 'P0',
    status: 'in_progress',
    ownerId: 'user_chenchen',
    projectId: 'project_bg_delivery',
    startDate: '2026-05-12',
    endDate: '2026-05-26',
    progress: 66,
    parentId: 'req_1',
  },
  {
    id: 'req_2',
    title: '钱包支付成功率提升',
    priority: 'P0',
    status: 'planned',
    ownerId: 'user_wangmin',
    projectId: 'project_wallet_growth',
    startDate: '2026-06-01',
    endDate: '2026-06-24',
    progress: 18,
  },
  {
    id: 'req_2_1',
    title: '支付链路埋点补齐',
    priority: 'P1',
    status: 'planned',
    ownerId: 'user_zhangsan',
    projectId: 'project_wallet_growth',
    startDate: '2026-06-02',
    endDate: '2026-06-10',
    progress: 8,
    parentId: 'req_2',
  },
  {
    id: 'req_2_2',
    title: '优惠券核销页体验优化',
    priority: 'P2',
    status: 'done',
    ownerId: 'user_lisi',
    projectId: 'project_wallet_growth',
    startDate: '2026-05-02',
    endDate: '2026-05-17',
    progress: 100,
    parentId: 'req_2',
  },
  {
    id: 'req_3',
    title: '风控白名单配置台',
    priority: 'P1',
    status: 'review',
    ownerId: 'user_chenchen',
    projectId: 'project_wallet_risk',
    startDate: '2026-05-20',
    endDate: '2026-06-12',
    progress: 84,
  },
]

const revenueSnapshots: RevenueSnapshotEntity[] = [
  { id: 'rev_01', orgName: '钱包科技', month: '2026-01', revenue: 910, target: 1000, yoy: 0.08, relatedProjectIds: ['project_wallet_growth'] },
  { id: 'rev_02', orgName: '钱包科技', month: '2026-02', revenue: 980, target: 1000, yoy: 0.1, relatedProjectIds: ['project_wallet_growth'] },
  { id: 'rev_03', orgName: '钱包科技', month: '2026-03', revenue: 1050, target: 1020, yoy: 0.12, relatedProjectIds: ['project_wallet_growth', 'project_wallet_risk'] },
  { id: 'rev_04', orgName: '钱包科技', month: '2026-04', revenue: 1110, target: 1050, yoy: 0.13, relatedProjectIds: ['project_wallet_growth', 'project_wallet_risk'] },
  { id: 'rev_05', orgName: '钱包科技', month: '2026-05', revenue: 1090, target: 1080, yoy: 0.11, relatedProjectIds: ['project_wallet_growth', 'project_wallet_risk'] },
  { id: 'rev_06', orgName: '钱包科技', month: '2026-06', revenue: 1160, target: 1100, yoy: 0.15, relatedProjectIds: ['project_wallet_growth', 'project_wallet_risk'] },
]

const knowledgeDocs: KnowledgeDocEntity[] = [
  {
    id: 'doc_career_1',
    title: 'PMO 转岗成长路径',
    category: 'career',
    content:
      '实习生转 PMO 的关键是建立项目节奏感、风险识别能力、跨团队沟通和会议纪要闭环能力。建议先从周报、会议纪要、风险清单维护、里程碑跟踪做起。',
    tags: ['实习生', 'PMO', '成长路径'],
    source: 'ismart 知识库 / PMO Onboarding',
  },
  {
    id: 'doc_career_2',
    title: 'PMO 入门 checklist',
    category: 'career',
    content:
      'PMO 新人前 30 天建议完成：熟悉项目台账，掌握需求/缺陷/里程碑三类对象，建立周会纪要模板，并能独立跟踪 action items。',
    tags: ['PMO', 'checklist', '入门'],
    source: 'ismart 知识库 / PMO Checklist',
  },
  {
    id: 'doc_leadership_1',
    title: '领导对 BG 项目交付的常见关注点',
    category: 'leadership',
    content:
      '领导通常关注项目是否按期交付、跨部门依赖是否被提前暴露、风险是否有 owner 和整改时限，以及项目对业务目标的直接影响。',
    tags: ['领导', '项目', '看法'],
    source: 'ismart 妙记摘录 / 重点项目周会',
  },
  {
    id: 'doc_project_1',
    title: '钱包科技营收联动项目说明',
    category: 'project',
    content:
      '钱包拉新增长项目与支付风控升级项目共同影响钱包科技营收表现，前者拉动新增交易规模，后者降低拦截误伤率并改善支付成功率。',
    tags: ['钱包科技', '营收', '相关项目'],
    source: 'ismart 项目周报 / 钱包科技经营专题',
  },
]

const conversation: ConversationEntity = {
  id: 'conversation_default',
  title: 'ismart AI 工作台',
  createdAt: nowIso(),
}

export const ensureSeedData = async () => {
  const count = await db.conversations.count()
  const requirementCount = await db.requirements.count()

  if (count > 0 && requirementCount > 0) {
    return
  }

  if (count > 0 && requirementCount === 0) {
    await db.requirements.bulkAdd(requirements)
    return
  }

  await db.transaction(
    'rw',
    [db.users, db.projects, db.bugs, db.requirements, db.revenueSnapshots, db.knowledgeDocs, db.conversations],
    async () => {
      await db.users.bulkAdd(users)
      await db.projects.bulkAdd(projects)
      await db.bugs.bulkAdd(bugs)
      await db.requirements.bulkAdd(requirements)
      await db.revenueSnapshots.bulkAdd(revenueSnapshots)
      await db.knowledgeDocs.bulkAdd(knowledgeDocs)
      await db.conversations.add(conversation)
    },
  )
}

export const createConversationSeed = (): ConversationEntity => ({
  id: makeId('conversation'),
  title: '新会话',
  createdAt: nowIso(),
})
