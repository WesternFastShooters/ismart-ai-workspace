import { beforeEach, describe, expect, it } from 'vitest'
import {
  GRID_BLOCK_KIND,
  GRID_DATA_SHAPE,
  GRID_WIDGET_KIND,
  PRIMARY_DOMAIN,
  PRIMARY_OWNER_EMAIL_FIELD,
  PRIMARY_TEMPLATE,
  PRIMARY_TITLE_FIELD,
} from '../shared/protocols'
import type { WorkspaceSession } from '../shared/protocols'
import { useWorkspaceStore } from './workspaceStore'

const makeWorkspace = (overrides?: Partial<WorkspaceSession>): WorkspaceSession => ({
  id: 'workspace_primary',
  conversationId: 'conversation_default',
  domain: PRIMARY_DOMAIN,
  topicKey: 'topic.primary.active',
  title: '主工作台',
  template: PRIMARY_TEMPLATE,
  status: 'active',
  meta: {},
  createdAt: '2026-05-18T00:00:00.000Z',
  updatedAt: '2026-05-18T00:00:00.000Z',
  widgetsByRegion: {
    summary: [],
    main: [{ id: 'widget_grid_main', type: GRID_WIDGET_KIND, items: [] }],
    secondary: [],
    activity: [],
  },
  ...overrides,
})

describe('workspaceStore', () => {
  beforeEach(() => {
    useWorkspaceStore.setState({ workspacesByConversation: {} })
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

  it('applies replace_slice refresh policies to protocol widgets', () => {
    const workspace = makeWorkspace({
      widgetsByRegion: {
        summary: [],
        main: [
          {
            id: 'widget_grid_main',
            type: GRID_WIDGET_KIND,
            items: [],
            protocol: {
              blockType: GRID_BLOCK_KIND,
              rendererType: 'data-grid/v1',
              dataShape: GRID_DATA_SHAPE,
              querySchemaId: 'qs_old',
              slicePayload: {
                rendererType: 'data-grid/v1',
                dataShape: GRID_DATA_SHAPE,
                schema: { columns: [] },
                data: { rows: [] },
                capabilities: { editable: true },
              },
            },
          },
        ],
        secondary: [],
        activity: [],
      },
    })

    useWorkspaceStore.getState().setConversationWorkspaces('conversation_default', [workspace])
    useWorkspaceStore.getState().applyRefreshPolicy({
      mode: 'replace_slice',
      workspaceId: 'workspace_primary',
      widgetId: 'widget_grid_main',
      querySchemaId: 'qs_new',
      slicePayload: {
        rendererType: 'data-grid/v1',
        dataShape: GRID_DATA_SHAPE,
        schema: { columns: [{ key: PRIMARY_OWNER_EMAIL_FIELD }] },
        data: { rows: [] },
        capabilities: { editable: true },
      },
    })

    const next = useWorkspaceStore.getState().getActiveWorkspace('conversation_default')
    const widget = next?.widgetsByRegion.main[0]
    expect(widget?.protocol?.querySchemaId).toBe('qs_new')
    expect(widget?.protocol?.slicePayload?.schema).toEqual({
      columns: [{ key: PRIMARY_OWNER_EMAIL_FIELD }],
    })
  })

  it('applies requery refresh policies and preserves query schema context', () => {
    const workspace = makeWorkspace({
      widgetsByRegion: {
        summary: [],
        main: [
          {
            id: 'widget_grid_main',
            type: GRID_WIDGET_KIND,
            items: [{ id: 'row_1', title: '旧数据' }],
            protocol: {
              blockType: GRID_BLOCK_KIND,
              rendererType: 'data-grid/v1',
              dataShape: GRID_DATA_SHAPE,
              querySchemaId: 'qs_old',
              slicePayload: {
                rendererType: 'data-grid/v1',
                dataShape: GRID_DATA_SHAPE,
                schema: { columns: [{ key: PRIMARY_TITLE_FIELD }] },
                data: { rows: [{ id: 'row_1' }] },
                capabilities: { editable: true },
              },
            },
          },
        ],
        secondary: [],
        activity: [],
      },
    })

    useWorkspaceStore.getState().setConversationWorkspaces('conversation_default', [workspace])
    useWorkspaceStore.getState().applyRefreshPolicy(
      {
        mode: 'requery',
        workspaceId: 'workspace_primary',
        widgetId: 'widget_grid_main',
        querySchemaId: 'qs_latest',
      },
      {
        querySchema: {
          id: 'qs_latest',
          topic: PRIMARY_DOMAIN,
          entity: PRIMARY_DOMAIN,
          rendererType: 'data-grid/v1',
          dataShape: GRID_DATA_SHAPE,
          mode: 'record',
          fields: [{ key: PRIMARY_TITLE_FIELD }],
        },
      },
    )

    const next = useWorkspaceStore.getState().getActiveWorkspace('conversation_default')
    const widget = next?.widgetsByRegion.main[0]
    expect(widget?.items).toEqual([])
    expect(widget?.protocol?.querySchemaId).toBe('qs_latest')
    expect(widget?.legacy?.querySchema).toMatchObject({
      id: 'qs_latest',
      topic: PRIMARY_DOMAIN,
    })
  })
})
