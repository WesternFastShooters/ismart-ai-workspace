import type { PrismaClient } from '@prisma/client'

const pad = (value: number, size = 3) => String(value).padStart(size, '0')

const addDays = (date: string, offset: number) => {
  const next = new Date(`${date}T00:00:00.000Z`)
  next.setUTCDate(next.getUTCDate() + offset)
  return next.toISOString().slice(0, 10)
}

const addMonths = (date: string, offset: number) => {
  const next = new Date(`${date}T00:00:00.000Z`)
  next.setUTCMonth(next.getUTCMonth() + offset)
  return next.toISOString().slice(0, 10)
}

const pick = <T>(items: T[], index: number) => items[index % items.length]

const generateChineseName = (index: number) => {
  const surnames = [
    '赵',
    '钱',
    '孙',
    '李',
    '周',
    '吴',
    '郑',
    '王',
    '冯',
    '陈',
    '褚',
    '卫',
    '蒋',
    '沈',
    '韩',
    '杨',
  ]
  const givenA = ['子', '思', '嘉', '宇', '一', '若', '佳', '瑞', '昊', '晨', '天', '可', '乐', '安', '云', '泽']
  const givenB = ['宁', '远', '航', '然', '瑶', '轩', '彤', '琪', '阳', '溪', '峰', '航', '泽', '萌', '涵', '彬']

  const surname = surnames[index % surnames.length]
  const first = givenA[Math.floor(index / surnames.length) % givenA.length]
  const second = givenB[Math.floor(index / (surnames.length * givenA.length)) % givenB.length]
  return `${surname}${first}${second}`
}

const baseUsers = [
  { id: 'user_zhangsan', name: '张三', title: '高级 PMO' },
  { id: 'user_lisi', name: '李四', title: '项目经理' },
  { id: 'user_wangmin', name: '王敏', title: '钱包科技负责人' },
  { id: 'user_chenchen', name: '陈晨', title: '研发负责人' },
]

const userTitles = [
  '高级 PMO',
  '项目经理',
  '研发负责人',
  '产品经理',
  '测试负责人',
  '数据分析师',
  '业务负责人',
  '交付经理',
]

const users = [
  ...baseUsers,
  ...Array.from({ length: 116 }, (_, index) => ({
    id: `user_extra_${pad(index + 1)}`,
    name: generateChineseName(index),
    title: userTitles[index % userTitles.length],
  })),
]

const baseProjects = [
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

const projectOrgPool = ['钱包科技', '粤港澳大湾区BG', '客户运营BG', '数据平台BG', '供应链BG', '支付业务BG']
const projectThemePool = ['增长', '风控', '交付', '治理', '运营', '数据', '协同', '体验', '效率', '流程']
const projectStatusPool = ['healthy', 'risk', 'delayed'] as const

const projects = [
  ...baseProjects,
  ...Array.from({ length: 100 }, (_, index) => {
    const orgName = projectOrgPool[index % projectOrgPool.length]
    const startDate = addDays('2026-01-06', index * 2)
    const endDate = addDays(startDate, 50 + (index % 30))
    const ownerId = users[index % users.length].id
    return {
      id: `project_extra_${pad(index + 1)}`,
      orgName,
      name: `${orgName}${projectThemePool[index % projectThemePool.length]}专项${pad(index + 1)}`,
      ownerId,
      startDate,
      endDate,
      status: projectStatusPool[index % projectStatusPool.length],
      relatedRevenue: orgName === '钱包科技' || index % 4 === 0,
    }
  }),
]

const bugTitlePool = [
  '审批流按钮重复提交',
  '列表筛选条件未记忆',
  '看板拖拽顺序错乱',
  '甘特图时间轴偏移',
  '导出 CSV 缺少表头',
  '移动端卡片溢出',
  '字段校验提示错误',
  '消息通知延迟发送',
  '标签颜色渲染异常',
  '详情页面包屑缺失',
  '附件上传后无法预览',
  '搜索结果分页异常',
  '统计图表刷新不及时',
  '权限不足时仍可点击按钮',
  '表单校验顺序混乱',
  '项目卡片状态错误',
  '列表行高异常',
  '负责人下拉为空',
]

const baseBugs = [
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

const bugs = [
  ...baseBugs,
  ...Array.from({ length: 120 }, (_, index) => {
    const project = projects[index % projects.length]
    const assignee = users[(index + 7) % users.length]
    const createdAt = addDays('2026-05-01', index)
    return {
      id: `bug_extra_${pad(index + 1)}`,
      title: `${bugTitlePool[index % bugTitlePool.length]} ${pad(index + 1)}`,
      severity: pick(['low', 'medium', 'high', 'medium'], index),
      status: pick(['open', 'in_progress', 'closed', 'open'], index),
      assigneeId: assignee.id,
      projectId: project.id,
      createdAt,
      dueDate: addDays(createdAt, 4 + (index % 5)),
    }
  }),
]

const requirementRootTitles = [
  '统一需求池入口',
  '需求分组与标签',
  '审批人字段扩展',
  '钱包支付成功率提升',
  '支付链路埋点补齐',
  '优惠券核销页体验优化',
  '风控白名单配置台',
  '项目治理流程标准化',
  '经营数据看板建设',
  '风险处理自动化',
  '跨部门协作台账升级',
  '里程碑状态同步',
  '需求流转自动化',
  '项目通知中心',
  '角色权限矩阵',
]

const requirementChildTitles = ['字段配置', '流程配置', '权限校验']

const baseRequirements = [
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
    parentId: null,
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
    parentId: null,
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
    parentId: null,
  },
]

const requirements = [
  ...baseRequirements,
  ...Array.from({ length: 30 }, (_, groupIndex) => {
    const rootIndex = groupIndex * 4
    const rootId = `req_extra_${pad(rootIndex + 1)}`
    const rootTitle = requirementRootTitles[groupIndex % requirementRootTitles.length]
    const project = projects[groupIndex % projects.length]
    const owner = users[(groupIndex + 11) % users.length]
    return [
      {
        id: rootId,
        title: `${rootTitle}`,
        priority: pick(['P0', 'P1', 'P2'], groupIndex),
        status: pick(['planned', 'in_progress', 'review', 'done'], groupIndex),
        ownerId: owner.id,
        projectId: project.id,
        startDate: addDays('2026-05-08', groupIndex * 2),
        endDate: addDays('2026-05-08', groupIndex * 2 + 14),
        progress: pick([10, 32, 54, 76, 88, 96], groupIndex),
        parentId: null,
      },
      ...Array.from({ length: 3 }, (_, childIndex) => {
        const itemIndex = rootIndex + childIndex + 1
        const childOwner = users[(groupIndex + childIndex + 17) % users.length]
        return {
          id: `req_extra_${pad(itemIndex + 1)}`,
          title: `${rootTitle} - ${requirementChildTitles[childIndex]}`,
          priority: pick(['P0', 'P1', 'P2'], groupIndex + childIndex + 1),
          status: pick(['planned', 'in_progress', 'review', 'done'], groupIndex + childIndex + 1),
          ownerId: childOwner.id,
          projectId: project.id,
          startDate: addDays('2026-05-08', groupIndex * 2 + childIndex + 1),
          endDate: addDays('2026-05-08', groupIndex * 2 + childIndex + 10),
          progress: pick([12, 28, 46, 64, 82, 94], groupIndex + childIndex),
          parentId: rootId,
        }
      }),
    ]
  }).flat(),
]

const taskRootTitles = [
  '项目周报例行准备',
  '需求池月度治理',
  '缺陷归因跟进',
  '里程碑对齐检查',
  '发布节奏管控',
  '数据口径统一',
  '风险清单更新',
  '负责人同步会',
  '跨团队依赖梳理',
  '工作台体验优化',
  '周会材料输出',
  '审批流状态核验',
  '看板与甘特图核对',
  '里程碑验收追踪',
  '风险闭环复盘',
]

const taskChildTitles = ['输出材料整理', '数据核对', '协作人确认', '回归验证']

const baseTasks = [
  {
    id: 'task_1',
    title: '梳理需求池字段与权限边界',
    status: 'done',
    priority: 'P0',
    assigneeId: 'user_zhangsan',
    projectId: 'project_bg_delivery',
    startDate: '2026-05-06',
    dueDate: '2026-05-12',
    progress: 100,
    parentId: null,
  },
  {
    id: 'task_1_1',
    title: '确认审批流字段映射',
    status: 'done',
    priority: 'P1',
    assigneeId: 'user_lisi',
    projectId: 'project_bg_delivery',
    startDate: '2026-05-07',
    dueDate: '2026-05-10',
    progress: 100,
    parentId: 'task_1',
  },
  {
    id: 'task_1_2',
    title: '补充需求池筛选器',
    status: 'in_progress',
    priority: 'P1',
    assigneeId: 'user_chenchen',
    projectId: 'project_bg_delivery',
    startDate: '2026-05-11',
    dueDate: '2026-05-18',
    progress: 78,
    parentId: 'task_1',
  },
  {
    id: 'task_2',
    title: '支付成功率埋点联调',
    status: 'in_progress',
    priority: 'P0',
    assigneeId: 'user_zhangsan',
    projectId: 'project_wallet_growth',
    startDate: '2026-06-01',
    dueDate: '2026-06-10',
    progress: 62,
    parentId: null,
  },
  {
    id: 'task_2_1',
    title: '埋点 SDK 版本升级',
    status: 'blocked',
    priority: 'P1',
    assigneeId: 'user_lisi',
    projectId: 'project_wallet_growth',
    startDate: '2026-06-03',
    dueDate: '2026-06-07',
    progress: 35,
    parentId: 'task_2',
  },
  {
    id: 'task_2_2',
    title: '支付漏斗看板核对',
    status: 'todo',
    priority: 'P2',
    assigneeId: 'user_wangmin',
    projectId: 'project_wallet_growth',
    startDate: '2026-06-08',
    dueDate: '2026-06-14',
    progress: 0,
    parentId: 'task_2',
  },
  {
    id: 'task_3',
    title: '风控升级灰度发布',
    status: 'todo',
    priority: 'P0',
    assigneeId: 'user_chenchen',
    projectId: 'project_wallet_risk',
    startDate: '2026-05-20',
    dueDate: '2026-05-29',
    progress: 15,
    parentId: null,
  },
  {
    id: 'task_3_1',
    title: '白名单策略回归测试',
    status: 'in_progress',
    priority: 'P1',
    assigneeId: 'user_lisi',
    projectId: 'project_wallet_risk',
    startDate: '2026-05-21',
    dueDate: '2026-05-27',
    progress: 48,
    parentId: 'task_3',
  },
]

const tasks = [
  ...baseTasks,
  ...Array.from({ length: 30 }, (_, groupIndex) => {
    const rootIndex = groupIndex * 4
    const rootId = `task_extra_${pad(rootIndex + 1)}`
    const rootTitle = taskRootTitles[groupIndex % taskRootTitles.length]
    const project = projects[(groupIndex + 5) % projects.length]
    const owner = users[(groupIndex + 19) % users.length]
    return [
      {
        id: rootId,
        title: rootTitle,
        status: pick(['todo', 'in_progress', 'blocked', 'done'], groupIndex),
        priority: pick(['P0', 'P1', 'P2'], groupIndex),
        assigneeId: owner.id,
        projectId: project.id,
        startDate: addDays('2026-05-01', groupIndex * 3),
        dueDate: addDays('2026-05-01', groupIndex * 3 + 7),
        progress: pick([0, 18, 36, 54, 72, 88], groupIndex),
        parentId: null,
      },
      ...Array.from({ length: 3 }, (_, childIndex) => {
        const itemIndex = rootIndex + childIndex + 1
        return {
          id: `task_extra_${pad(itemIndex + 1)}`,
          title: `${rootTitle} - ${taskChildTitles[childIndex]}`,
          status: pick(['todo', 'in_progress', 'blocked', 'done'], groupIndex + childIndex + 1),
          priority: pick(['P0', 'P1', 'P2'], groupIndex + childIndex + 1),
          assigneeId: users[(groupIndex + childIndex + 23) % users.length].id,
          projectId: project.id,
          startDate: addDays('2026-05-01', groupIndex * 3 + childIndex + 1),
          dueDate: addDays('2026-05-01', groupIndex * 3 + childIndex + 8),
          progress: pick([0, 16, 32, 48, 64, 80], groupIndex + childIndex),
          parentId: rootId,
        }
      }),
    ]
  }).flat(),
]

const milestoneTitles = [
  '治理方案评审',
  '首版看板上线',
  '试运行复盘',
  '流程固化完成',
  '指标口径锁定',
  '跨团队依赖清零',
  '系统灰度发布',
  '正式验收',
  '经营周报稳定输出',
  '需求池联动完成',
  '风险台账闭环',
  '团队 SOP 统一',
  '发布节奏收敛',
  '大盘指标稳定',
  '审批流升级完成',
]

const milestoneDescriptions = [
  '完成方案评审并冻结交付边界。',
  '可视化看板对业务方开放。',
  '试运行数据回收并形成改进项。',
  '治理流程纳入常态化机制。',
  '统一业务指标口径并发布说明。',
  '清理跨团队依赖并明确 owner。',
  '完成小流量灰度和回滚预案。',
  '完成验收并准备上线答辩。',
]

const baseMilestones = [
  {
    id: 'mile_1',
    title: '需求池 v1 上线',
    description: '统一入口完成，包含需求分组、审批人和标签能力。',
    status: 'done',
    ownerId: 'user_zhangsan',
    projectId: 'project_bg_delivery',
    dueDate: '2026-05-18',
    progress: 100,
    order: 1,
  },
  {
    id: 'mile_2',
    title: '支付成功率优化一期',
    description: '完成埋点补齐和关键漏斗可视化。',
    status: 'at_risk',
    ownerId: 'user_wangmin',
    projectId: 'project_wallet_growth',
    dueDate: '2026-06-14',
    progress: 68,
    order: 2,
  },
  {
    id: 'mile_3',
    title: '风控白名单配置台 Beta',
    description: '提供可配置白名单策略与发布回滚能力。',
    status: 'planned',
    ownerId: 'user_chenchen',
    projectId: 'project_wallet_risk',
    dueDate: '2026-06-22',
    progress: 24,
    order: 3,
  },
  {
    id: 'mile_4',
    title: 'BG 重点项目交付复盘',
    description: '完成各项目里程碑复盘和遗留风险清单。',
    status: 'planned',
    ownerId: 'user_lisi',
    projectId: 'project_bg_delivery',
    dueDate: '2026-06-28',
    progress: 5,
    order: 4,
  },
]

const milestones = [
  ...baseMilestones,
  ...Array.from({ length: 120 }, (_, index) => ({
    id: `mile_extra_${pad(index + 1)}`,
    title: `${milestoneTitles[index % milestoneTitles.length]} ${pad(index + 1)}`,
    description: milestoneDescriptions[index % milestoneDescriptions.length],
    status: pick(['planned', 'at_risk', 'done', 'planned'], index),
    ownerId: users[(index + 31) % users.length].id,
    projectId: projects[(index + 9) % projects.length].id,
    dueDate: addDays('2026-05-15', index * 2),
    progress: pick([5, 20, 38, 55, 73, 90], index),
    order: index + 5,
  })),
]

const baseRevenueSnapshots = [
  { id: 'rev_01', orgName: '钱包科技', month: '2026-01', revenue: 910, target: 1000, yoy: 0.08, relatedProjectIdsJson: JSON.stringify(['project_wallet_growth']) },
  { id: 'rev_02', orgName: '钱包科技', month: '2026-02', revenue: 980, target: 1000, yoy: 0.1, relatedProjectIdsJson: JSON.stringify(['project_wallet_growth']) },
  { id: 'rev_03', orgName: '钱包科技', month: '2026-03', revenue: 1050, target: 1020, yoy: 0.12, relatedProjectIdsJson: JSON.stringify(['project_wallet_growth', 'project_wallet_risk']) },
  { id: 'rev_04', orgName: '钱包科技', month: '2026-04', revenue: 1110, target: 1050, yoy: 0.13, relatedProjectIdsJson: JSON.stringify(['project_wallet_growth', 'project_wallet_risk']) },
  { id: 'rev_05', orgName: '钱包科技', month: '2026-05', revenue: 1090, target: 1080, yoy: 0.11, relatedProjectIdsJson: JSON.stringify(['project_wallet_growth', 'project_wallet_risk']) },
  { id: 'rev_06', orgName: '钱包科技', month: '2026-06', revenue: 1160, target: 1100, yoy: 0.15, relatedProjectIdsJson: JSON.stringify(['project_wallet_growth', 'project_wallet_risk']) },
]

const revenueOrgPool = ['钱包科技', '粤港澳大湾区BG', '客户运营BG', '数据平台BG']
const revenueRelatedProjects = {
  '钱包科技': ['project_wallet_growth', 'project_wallet_risk', 'project_risk_center'],
  '粤港澳大湾区BG': ['project_bg_delivery'],
  '客户运营BG': ['project_customer_ops'],
  '数据平台BG': ['project_data_portal'],
} as const

const revenueSnapshots = [
  ...baseRevenueSnapshots,
  ...Array.from({ length: 120 }, (_, index) => {
    const orgName = revenueOrgPool[index % revenueOrgPool.length]
    return {
      id: `rev_extra_${pad(index + 1)}`,
      orgName,
      month: addMonths('2025-01-01', index).slice(0, 7),
      revenue: 880 + index * 8 + (index % 5) * 11,
      target: 920 + index * 7,
      yoy: 0.06 + (index % 12) * 0.008,
      relatedProjectIdsJson: JSON.stringify(revenueRelatedProjects[orgName]),
    }
  }),
]

const baseKnowledgeDocs = [
  {
    id: 'doc_career_1',
    title: 'PMO 转岗成长路径',
    category: 'career',
    content: '实习生转 PMO 的关键是建立项目节奏感、风险识别能力、跨团队沟通和会议纪要闭环能力。建议先从周报、会议纪要、风险清单维护、里程碑跟踪做起。',
    tagsJson: JSON.stringify(['实习生', 'PMO', '成长路径']),
    source: 'ismart 知识库 / PMO Onboarding',
  },
  {
    id: 'doc_career_2',
    title: 'PMO 入门 checklist',
    category: 'career',
    content: 'PMO 新人前 30 天建议完成：熟悉项目台账，掌握需求/缺陷/里程碑三类对象，建立周会纪要模板，并能独立跟踪 action items。',
    tagsJson: JSON.stringify(['PMO', 'checklist', '入门']),
    source: 'ismart 知识库 / PMO Checklist',
  },
  {
    id: 'doc_leadership_1',
    title: '领导对 BG 项目交付的常见关注点',
    category: 'leadership',
    content: '领导通常关注项目是否按期交付、跨部门依赖是否被提前暴露、风险是否有 owner 和整改时限，以及项目对业务目标的直接影响。',
    tagsJson: JSON.stringify(['领导', '项目', '看法']),
    source: 'ismart 妙记摘录 / 重点项目周会',
  },
  {
    id: 'doc_project_1',
    title: '钱包科技营收联动项目说明',
    category: 'project',
    content: '钱包拉新增长项目与支付风控升级项目共同影响钱包科技营收表现，前者拉动新增交易规模，后者降低拦截误伤率并改善支付成功率。',
    tagsJson: JSON.stringify(['钱包科技', '营收', '相关项目']),
    source: 'ismart 项目周报 / 钱包科技经营专题',
  },
]

const knowledgeTopicPools = {
  career: [
    'PMO 周报模板',
    '需求跟进方法',
    '风险识别清单',
    '会议纪要闭环',
    '里程碑巡检',
    '跨团队协作',
    '状态汇报技巧',
    '项目台账维护',
  ],
  leadership: [
    '管理层看项目的方式',
    'BG 周会关注重点',
    '风险暴露原则',
    '项目健康度判断',
    '交付节奏评估',
    '跨部门依赖管理',
    '业务目标对齐',
    '里程碑异常识别',
  ],
  project: [
    '项目大盘解读',
    '任务清单治理',
    '里程碑风险识别',
    '缺陷趋势分析',
    '需求池管理',
    '工作台编排',
    '报表联动分析',
    '项目看板设计',
  ],
} as const

const knowledgeDocs = [
  ...baseKnowledgeDocs,
  ...Array.from({ length: 120 }, (_, index) => {
    const category = pick(['career', 'leadership', 'project'], index) as keyof typeof knowledgeTopicPools
    const topic = knowledgeTopicPools[category][index % knowledgeTopicPools[category].length]
    return {
      id: `doc_extra_${pad(index + 1)}`,
      title: `${topic} ${pad(index + 1)}`,
      category,
      content:
        category === 'career'
          ? `围绕 ${topic} 的实际做法是先稳定节奏，再把周会、周报、风险和里程碑拉成闭环。`
          : category === 'leadership'
            ? `管理层在 ${topic} 场景里通常先看是否延期、是否有 owner、是否影响业务结果。`
            : `在 ${topic} 场景下，建议把数据、任务、风险和动作放到同一个工作台里联动查看。`,
      tagsJson: JSON.stringify([category, topic, 'mock']),
      source: `ismart 知识库 / ${topic}`,
    }
  }),
]

export const seedDemoData = async (prisma: PrismaClient) => {
  await prisma.knowledgeDoc.deleteMany()
  await prisma.revenueSnapshot.deleteMany()
  await prisma.milestone.deleteMany()
  await prisma.task.deleteMany()
  await prisma.bug.deleteMany()
  await prisma.requirement.deleteMany()
  await prisma.project.deleteMany()
  await prisma.user.deleteMany()

  await prisma.user.createMany({ data: users })
  await prisma.project.createMany({ data: projects })
  await prisma.bug.createMany({ data: bugs })
  await prisma.requirement.createMany({ data: requirements })
  await prisma.task.createMany({ data: tasks })
  await prisma.milestone.createMany({ data: milestones })
  await prisma.revenueSnapshot.createMany({ data: revenueSnapshots })
  await prisma.knowledgeDoc.createMany({ data: knowledgeDocs })
}
