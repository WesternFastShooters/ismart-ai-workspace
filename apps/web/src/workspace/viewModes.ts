import { PRIMARY_TEMPLATE, PROTOCOL_TEMPLATE } from '../shared/protocols'
import type { WorkspaceSession } from '../shared/protocols'

export type WorkspaceViewMode = 'dashboard' | 'table' | 'gantt' | 'kanban' | 'tree'

const templateViewModes: Record<WorkspaceSession['template'], WorkspaceViewMode[]> = {
  bug_dashboard: ['table', 'kanban'],
  revenue_dashboard: ['dashboard', 'table'],
  knowledge_brief: ['dashboard'],
  [PRIMARY_TEMPLATE]: ['table', 'gantt', 'kanban', 'tree', 'dashboard'],
  [PROTOCOL_TEMPLATE]: ['table'],
  project_dashboard: ['dashboard', 'table'],
}

const templateDefaultView: Record<WorkspaceSession['template'], WorkspaceViewMode> = {
  bug_dashboard: 'table',
  revenue_dashboard: 'dashboard',
  knowledge_brief: 'dashboard',
  [PRIMARY_TEMPLATE]: 'table',
  [PROTOCOL_TEMPLATE]: 'table',
  project_dashboard: 'dashboard',
}

export const getAllowedViewModes = (workspace?: WorkspaceSession): WorkspaceViewMode[] => {
  if (!workspace) {
    return ['dashboard']
  }

  return templateViewModes[workspace.template]
}

export const getDefaultViewMode = (workspace?: WorkspaceSession): WorkspaceViewMode => {
  if (!workspace) {
    return 'dashboard'
  }

  return templateDefaultView[workspace.template]
}
