import { describe, expect, it } from 'vitest'
import {
  clampGridRowSpan,
  clampGridSpan,
  computeEmptyGridDropZones,
  computeEmptyGridDropZonesFromPlacements,
  computeGridPlacements,
  getOrderedWidgetEntries,
  normalizeWorkspaceLayout,
} from './gridLayout'
import type { WorkspaceSession } from '../shared/protocols'

const makeWorkspace = (): WorkspaceSession => ({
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
    summary: [{ id: 'widget_bug_metrics', type: 'metricCards', items: [] }],
    main: [{ id: 'widget_bug_table', type: 'bugTable', items: [] }],
    secondary: [],
    activity: [{ id: 'widget_bug_activity', type: 'activityTimeline', items: [] }],
  },
})

describe('gridLayout', () => {
  it('clamps span and row span into the supported grid bounds', () => {
    expect(clampGridSpan(1)).toBe(2)
    expect(clampGridSpan(15)).toBe(12)
    expect(clampGridRowSpan(2)).toBe(4)
    expect(clampGridRowSpan(20)).toBe(14)
  })

  it('hydrates missing layout metadata with defaults and stable orders', () => {
    const normalized = normalizeWorkspaceLayout(makeWorkspace())
    const ordered = getOrderedWidgetEntries(normalized)

    expect(ordered.map((entry) => entry.widget.id)).toEqual([
      'widget_bug_metrics',
      'widget_bug_table',
      'widget_bug_activity',
    ])
    expect(ordered[0]?.widget.layout?.span).toBe(6)
    expect(ordered[1]?.widget.layout?.rowSpan).toBe(8)
    expect(ordered[2]?.widget.layout?.order).toBe(2)
  })

  it('computes grid placements in row order and exposes exact-fit drag drop zones', () => {
    const normalized = normalizeWorkspaceLayout(makeWorkspace())
    const ordered = getOrderedWidgetEntries(normalized)
    const stationary = ordered.filter((entry) => entry.widget.id !== 'widget_bug_metrics')
    const placements = computeGridPlacements(stationary)
    const emptyZones = computeEmptyGridDropZones(stationary, {
      minSpan: 6,
      minRowSpan: 4,
      trailingRows: 6,
    })

    expect(placements.map((placement) => ({
      widgetId: placement.widgetId,
      rowStart: placement.rowStart,
      colStart: placement.colStart,
    }))).toEqual([
      { widgetId: 'widget_bug_table', rowStart: 1, colStart: 1 },
      { widgetId: 'widget_bug_activity', rowStart: 9, colStart: 1 },
    ])
    expect(
      emptyZones.some(
        (zone) =>
          zone.colStart === 7 &&
          zone.rowStart === 9 &&
          zone.targetIndex === 2 &&
          zone.colSpan === 6 &&
          zone.rowSpan === 4,
      ),
    ).toBe(true)
    expect(emptyZones.every((zone) => zone.colSpan === 6 && zone.rowSpan === 4)).toBe(true)
  })

  it('respects explicit grid coordinates when a widget is manually placed into an empty zone', () => {
    const workspace = normalizeWorkspaceLayout({
      ...makeWorkspace(),
      widgetsByRegion: {
        summary: [
          {
            id: 'widget_bug_metrics',
            type: 'metricCards',
            items: [],
            layout: {
              role: 'inline-block',
              span: 6,
              rowSpan: 4,
              order: 0,
              colStart: 7,
              rowStart: 1,
            },
          },
        ],
        main: [],
        secondary: [],
        activity: [],
      },
    })

    const placements = computeGridPlacements(getOrderedWidgetEntries(workspace))

    expect(placements).toEqual([
      expect.objectContaining({
        widgetId: 'widget_bug_metrics',
        colStart: 7,
        rowStart: 1,
        colSpan: 6,
        rowSpan: 4,
      }),
    ])
  })

  it('pins explicitly positioned widgets before auto-flow widgets so dropped blocks stay in the chosen gap', () => {
    const workspace = normalizeWorkspaceLayout({
      ...makeWorkspace(),
      widgetsByRegion: {
        summary: [
          {
            id: 'widget_bug_metrics',
            type: 'metricCards',
            items: [],
            layout: {
              role: 'inline-block',
              span: 6,
              rowSpan: 4,
              order: 1,
              colStart: 7,
              rowStart: 1,
            },
          },
        ],
        main: [{ id: 'widget_bug_table', type: 'bugTable', items: [] }],
        secondary: [],
        activity: [],
      },
    })

    const placements = computeGridPlacements(getOrderedWidgetEntries(workspace))

    expect(placements).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          widgetId: 'widget_bug_metrics',
          colStart: 7,
          rowStart: 1,
        }),
        expect.objectContaining({
          widgetId: 'widget_bug_table',
          colStart: 1,
          rowStart: 5,
        }),
      ]),
    )
  })

  it('preserves empty gaps from existing placements when deriving drop zones during drag', () => {
    const placements = [
      {
        widgetId: 'widget_bug_table',
        index: 1,
        rowStart: 1,
        rowSpan: 8,
        colStart: 7,
        colSpan: 6,
      },
      {
        widgetId: 'widget_bug_activity',
        index: 2,
        rowStart: 9,
        rowSpan: 6,
        colStart: 1,
        colSpan: 6,
      },
    ]

    const emptyZones = computeEmptyGridDropZonesFromPlacements(placements, 2, {
      minSpan: 6,
      minRowSpan: 4,
      trailingRows: 6,
    })

    expect(
      emptyZones.some(
        (zone) =>
          zone.colStart === 1 &&
          zone.rowStart === 1 &&
          zone.colSpan === 6 &&
          zone.rowSpan === 4 &&
          zone.targetIndex === 1,
      ),
    ).toBe(true)
  })
})
