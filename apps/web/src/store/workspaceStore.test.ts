import { beforeEach, describe, expect, it } from 'vitest'
import { useWorkspaceStore } from './workspaceStore'
import type { WorkspaceSession } from '../shared/protocols'

const makeWorkspace = (overrides?: Partial<WorkspaceSession>): WorkspaceSession => ({
  id: 'workspace_bug',
  conversationId: 'conversation_default',
  domain: 'bug',
  topicKey: 'bug.query.active',
  title: 'Bug 工作台',
  template: 'bug_dashboard',
  status: 'active',
  meta: {},
  createdAt: '2026-05-18T00:00:00.000Z',
  updatedAt: '2026-05-18T00:00:00.000Z',
  widgetsByRegion: {
    summary: [],
    main: [{ id: 'widget_bug_table', type: 'bugTable', items: [] }],
    secondary: [],
    activity: [],
  },
  ...overrides,
})

describe('workspaceStore', () => {
  beforeEach(() => {
    useWorkspaceStore.setState({
      workspacesByConversation: {},
    })
  })

  it('marks prior workspaces as history when a new one becomes active', () => {
    const first = makeWorkspace()
    const second = makeWorkspace({
      id: 'workspace_revenue',
      domain: 'revenue',
      title: '营收工作台',
      template: 'revenue_dashboard',
    })

    useWorkspaceStore.getState().upsertWorkspace(first)
    useWorkspaceStore.getState().upsertWorkspace(second)

    const workspaces = useWorkspaceStore.getState().workspacesByConversation.conversation_default
    expect(workspaces).toHaveLength(2)
    expect(workspaces[0]?.status).toBe('history')
    expect(workspaces[1]?.status).toBe('active')
  })

  it('updates timestamp when patching a workspace', () => {
    const workspace = makeWorkspace()
    useWorkspaceStore.getState().setConversationWorkspaces('conversation_default', [workspace])

    useWorkspaceStore.getState().applyPatches([
      {
        op: 'appendWidgetItems',
        workspaceId: 'workspace_bug',
        widgetId: 'widget_bug_table',
        items: [
          {
            id: 'bug_99',
            title: '新建 bug',
            severity: 'high',
            assigneeName: '张三',
            createdAt: '2026-06-28',
            status: 'open',
          },
        ],
      },
    ])

    const next = useWorkspaceStore.getState().getActiveWorkspace('conversation_default')
    expect(next?.updatedAt).not.toBe('2026-05-18T00:00:00.000Z')
    expect(
      next?.widgetsByRegion.main[0] && 'items' in next.widgetsByRegion.main[0]
        ? next.widgetsByRegion.main[0].items
        : [],
    ).toHaveLength(1)
  })

  it('moves a widget to a specific ordered index for drag-and-drop layout changes', () => {
    const workspace = makeWorkspace({
      widgetsByRegion: {
        summary: [{ id: 'widget_bug_metrics', type: 'metricCards', items: [] }],
        main: [{ id: 'widget_bug_table', type: 'bugTable', items: [] }],
        secondary: [{ id: 'widget_bug_related', type: 'relatedProjectsTable', items: [] }],
        activity: [{ id: 'widget_bug_activity', type: 'activityTimeline', items: [] }],
      },
    })

    useWorkspaceStore.getState().setConversationWorkspaces('conversation_default', [workspace])
    useWorkspaceStore.getState().moveWidgetToIndex('workspace_bug', 'widget_bug_activity', 1)

    const next = useWorkspaceStore.getState().getActiveWorkspace('conversation_default')
    const ordered = Object.values(next?.widgetsByRegion ?? {})
      .flat()
      .sort((left, right) => (left.layout?.order ?? 0) - (right.layout?.order ?? 0))
      .map((widget) => widget.id)

    expect(ordered).toEqual([
      'widget_bug_metrics',
      'widget_bug_activity',
      'widget_bug_table',
      'widget_bug_related',
    ])
  })
})
