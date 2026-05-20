import { describe, expect, it } from 'vitest'
import { getAllowedViewModes, getDefaultViewMode } from './viewModes'
import type { WorkspaceSession } from '../shared/protocols'

const makeWorkspace = (
  template: WorkspaceSession['template'],
): WorkspaceSession => ({
  id: `workspace_${template}`,
  conversationId: 'conversation_default',
  domain:
    template === 'bug_dashboard'
      ? 'bug'
      : template === 'revenue_dashboard'
        ? 'revenue'
        : template === 'requirement_workspace'
          ? 'requirement'
          : 'knowledge',
  topicKey: `${template}.topic`,
  title: template,
  template,
  status: 'active',
  meta: {},
  createdAt: '2026-05-18T00:00:00.000Z',
  updatedAt: '2026-05-18T00:00:00.000Z',
  widgetsByRegion: {
    summary: [],
    main: [],
    secondary: [],
    activity: [],
  },
})

describe('workspace view modes', () => {
  it('constrains bug workspace modes to table and kanban', () => {
    expect(getAllowedViewModes(makeWorkspace('bug_dashboard'))).toEqual(['table', 'kanban'])
    expect(getDefaultViewMode(makeWorkspace('bug_dashboard'))).toBe('table')
  })

  it('constrains revenue workspace modes to dashboard and table', () => {
    expect(getAllowedViewModes(makeWorkspace('revenue_dashboard'))).toEqual(['dashboard', 'table'])
    expect(getDefaultViewMode(makeWorkspace('revenue_dashboard'))).toBe('dashboard')
  })

  it('exposes requirement workspaces as table, gantt, kanban, tree, and dashboard modes', () => {
    expect(getAllowedViewModes(makeWorkspace('requirement_workspace'))).toEqual([
      'table',
      'gantt',
      'kanban',
      'tree',
      'dashboard',
    ])
    expect(getDefaultViewMode(makeWorkspace('requirement_workspace'))).toBe('table')
  })

  it('falls back to dashboard when there is no active workspace', () => {
    expect(getAllowedViewModes()).toEqual(['dashboard'])
    expect(getDefaultViewMode()).toBe('dashboard')
  })
})
