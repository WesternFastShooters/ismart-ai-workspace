export const corpusSeed = 20260521
export const supportedFormats = ['md', 'docx', 'pptx', 'xlsx', 'png', 'pdf']

export const categoryLabels = {
  career: 'PMO 成长',
  leadership: '管理视角',
  project: '项目治理',
}

export const categoryTopicPools = {
  career: ['PMO 周报模板', '需求跟进方法', '风险识别清单', '会议纪要闭环', '里程碑巡检', '跨团队协作', '状态汇报技巧', '项目台账维护'],
  leadership: ['管理层看项目的方式', 'BG 周会关注重点', '风险暴露原则', '项目健康度判断', '交付节奏评估', '跨部门依赖管理', '业务目标对齐', '里程碑异常识别'],
  project: ['项目大盘解读', '任务清单治理', '里程碑风险识别', '缺陷趋势分析', '需求池管理', '工作台编排', '报表联动分析', '项目看板设计'],
}

export const titlePatterns = [
  '{{topic}} 手册',
  '{{topic}} 操作指引',
  '{{topic}} 周会纪要模板',
  '{{topic}} 经验总结',
  '{{topic}} 复盘草案',
  '{{topic}} Checklist',
]

export const paragraphPatterns = {
  career: [
    '在 {{topic}} 场景里，PMO 新人要先保证节奏稳定，再逐步接手跨团队沟通、风险跟踪和 action item 闭环。',
    '建议把 {{topic}} 拆成周目标、责任人、风险点和回收标准四部分，避免会议结束后没有真正推进。',
    '如果你是实习生转 PMO，做 {{topic}} 时先把模板做扎实，再去优化表达和推动方式。',
  ],
  leadership: [
    '管理层在 {{topic}} 场景里最先关注延期风险、owner 是否明确、对业务目标的影响以及纠偏动作是否可执行。',
    '围绕 {{topic}} 的材料不需要写得很长，但必须让领导一眼看出状态、风险和决策点。',
    '如果 {{topic}} 已经进入红色区，建议同步给出时限、责任人和需要上级拍板的事项。',
  ],
  project: [
    '围绕 {{topic}}，建议把任务、缺陷、里程碑和经营数据放到同一个工作台切片中联动查看。',
    '{{topic}} 不应该只停留在报表层，最好能继续下钻到具体项目、负责人和时间窗口。',
    '在项目治理语境下，{{topic}} 的核心是让信息组织更快服务于行动，而不是只做静态展示。',
  ],
}

export const bulletPatterns = [
  '当前目标：{{goal}}',
  '本周动作：{{action}}',
  '风险提示：{{risk}}',
  '协作对象：{{stakeholder}}',
]

export const goalPool = ['统一项目节奏', '压缩延期需求', '明确审批链路', '提升支付成功率', '完善经营看板', '降低跨部门扯皮']
export const actionPool = ['更新周报并确认责任人', '回收里程碑状态并补齐风险', '梳理需求池字段和筛选器', '组织专项同步会并沉淀结论', '对齐项目大盘指标口径', '输出整改任务并跟进进展']
export const riskPool = ['跨部门依赖尚未锁定', '需求评审周期超出预期', '关键接口回归资源不足', '业务侧审批人尚未明确', '数据口径存在解释分歧', '项目 owner 时间窗口冲突']
export const stakeholderPool = ['PMO 团队', '研发负责人', '产品经理', '业务 owner', '测试团队', '经营分析团队']

export const slideTitlePatterns = ['{{topic}} 执行概览', '{{topic}} 风险与动作', '{{topic}} 数据摘要']

export function renderTemplate(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => String(vars[key] ?? ''))
}
