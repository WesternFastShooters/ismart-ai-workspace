import { create } from 'zustand'
import type {
  PersonalWorkbenchId,
  PersonalWorkbenchSnapshot,
  RegionId,
  WidgetSchema,
  WidgetId,
  WorkspaceSession,
} from '../shared/protocols'
import { makeId, nowIso } from '../shared/utils'
import {
  type OrderedWidgetEntry,
  normalizeSnapshotLayout,
  normalizeWidgetLayout,
  reindexWidgetOrders,
} from '../workspace/gridLayout'

interface SnapshotOrderedEntry {
  region: RegionId
  widget: WidgetSchema
}

interface PersonalWorkbenchState {
  snapshots: PersonalWorkbenchSnapshot[]
  setSnapshots: (snapshots: PersonalWorkbenchSnapshot[]) => void
  createSnapshotFromWorkspace: (workspace: WorkspaceSession) => PersonalWorkbenchSnapshot
  setActiveSnapshot: (snapshotId: PersonalWorkbenchId) => void
  setSnapshotMode: (snapshotId: PersonalWorkbenchId, mode: PersonalWorkbenchSnapshot['mode']) => void
  duplicateWidget: (snapshotId: PersonalWorkbenchId, widgetId: WidgetId) => void
  removeWidget: (snapshotId: PersonalWorkbenchId, widgetId: WidgetId) => void
  updateWidget: (
    snapshotId: PersonalWorkbenchId,
    widgetId: WidgetId,
    updater: (widget: WidgetSchema) => WidgetSchema,
  ) => void
  reorderWidget: (snapshotId: PersonalWorkbenchId, widgetId: WidgetId, direction: 'up' | 'down') => void
  moveWidgetToIndex: (snapshotId: PersonalWorkbenchId, widgetId: WidgetId, targetIndex: number) => void
  getActiveSnapshot: () => PersonalWorkbenchSnapshot | undefined
}

const REGION_ORDER: RegionId[] = ['summary', 'main', 'secondary', 'activity']

const cloneValue = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const buildSnapshotTitle = (workspace: WorkspaceSession, existingSnapshots: PersonalWorkbenchSnapshot[]) => {
  const siblings = existingSnapshots.filter((snapshot) => snapshot.sourceWorkspaceId === workspace.id).length
  return `${workspace.title} 副本 ${siblings + 1}`
}

const normalizeWidgetsByRegion = (widgetsByRegion: PersonalWorkbenchSnapshot['widgetsByRegion']) => {
  let nextOrder = 0
  return Object.fromEntries(
    REGION_ORDER.map((region) => [
      region,
      widgetsByRegion[region].map((widget) => normalizeWidgetLayout(widget, nextOrder++)),
    ]),
  ) as PersonalWorkbenchSnapshot['widgetsByRegion']
}

const normalizeSnapshot = (snapshot: PersonalWorkbenchSnapshot): PersonalWorkbenchSnapshot =>
  normalizeSnapshotLayout({
    ...snapshot,
    widgetsByRegion: normalizeWidgetsByRegion(snapshot.widgetsByRegion),
  })

const getOrderedSnapshotEntries = (snapshot: PersonalWorkbenchSnapshot): SnapshotOrderedEntry[] =>
  REGION_ORDER.flatMap((region) =>
    snapshot.widgetsByRegion[region].map((widget) => ({
      region,
      widget,
    })),
  ).sort((left, right) => (left.widget.layout?.order ?? 0) - (right.widget.layout?.order ?? 0))

const rebuildSnapshotWithOrderedEntries = (
  snapshot: PersonalWorkbenchSnapshot,
  entries: SnapshotOrderedEntry[],
): PersonalWorkbenchSnapshot =>
  normalizeSnapshot({
    ...snapshot,
    widgetsByRegion: Object.fromEntries(
      REGION_ORDER.map((region) => [
        region,
        entries.filter((entry) => entry.region === region).map((entry) => entry.widget),
      ]),
    ) as PersonalWorkbenchSnapshot['widgetsByRegion'],
  })

const cloneWidget = (widget: WidgetSchema): WidgetSchema => ({
  ...cloneValue(widget),
  id: `${widget.id}_copy_${Date.now()}`,
  title: widget.title ? `${widget.title}（副本）` : widget.title,
})

export const usePersonalWorkbenchStore = create<PersonalWorkbenchState>((set, get) => ({
  snapshots: [],
  setSnapshots: (snapshots) =>
    set(() => {
      const normalized = snapshots.map((snapshot) => normalizeSnapshot(snapshot))
      const hasActive = normalized.some((snapshot) => snapshot.active)
      return {
        snapshots: normalized.map((snapshot, index) => ({
          ...snapshot,
          active: hasActive ? snapshot.active : index === 0,
        })),
      }
    }),
  createSnapshotFromWorkspace: (workspace) => {
    const snapshot: PersonalWorkbenchSnapshot = normalizeSnapshot({
      id: makeId('my_workbench'),
      title: buildSnapshotTitle(workspace, get().snapshots),
      sourceConversationId: workspace.conversationId,
      sourceWorkspaceId: workspace.id,
      sourceTopicKey: workspace.topicKey,
      widgetsByRegion: cloneValue(workspace.widgetsByRegion),
      active: true,
      mode: 'preview',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    })

    set((state) => ({
      snapshots: [
        ...state.snapshots.map((item) => ({
          ...item,
          active: false,
        })),
        snapshot,
      ],
    }))

    return snapshot
  },
  setActiveSnapshot: (snapshotId) =>
    set((state) => ({
      snapshots: state.snapshots.map((snapshot) => ({
        ...snapshot,
        active: snapshot.id === snapshotId,
      })),
    })),
  setSnapshotMode: (snapshotId, mode) =>
    set((state) => ({
      snapshots: state.snapshots.map((snapshot) =>
        snapshot.id === snapshotId
          ? {
              ...snapshot,
              mode,
              updatedAt: nowIso(),
            }
          : snapshot,
      ),
    })),
  duplicateWidget: (snapshotId, widgetId) =>
    set((state) => ({
      snapshots: state.snapshots.map((snapshot) => {
        if (snapshot.id !== snapshotId) return snapshot
        const ordered = getOrderedSnapshotEntries(snapshot)
        const sourceIndex = ordered.findIndex((entry) => entry.widget.id === widgetId)
        if (sourceIndex === -1) return snapshot
        const region = ordered[sourceIndex]?.region
        const source = ordered[sourceIndex]?.widget
        if (!region || !source) return snapshot
        const nextOrdered = [...ordered]
        nextOrdered.splice(sourceIndex + 1, 0, {
          region,
          widget: cloneWidget(source),
        })
        return {
          ...rebuildSnapshotWithOrderedEntries(
            snapshot,
            reindexWidgetOrders(nextOrdered as OrderedWidgetEntry[]) as SnapshotOrderedEntry[],
          ),
          updatedAt: nowIso(),
        }
      }),
    })),
  removeWidget: (snapshotId, widgetId) =>
    set((state) => ({
      snapshots: state.snapshots.map((snapshot) => {
        if (snapshot.id !== snapshotId) return snapshot
        const nextRegions = { ...snapshot.widgetsByRegion }
        for (const region of REGION_ORDER) {
          nextRegions[region] = nextRegions[region].filter((widget) => widget.id !== widgetId)
        }
        return normalizeSnapshot({
          ...snapshot,
          widgetsByRegion: nextRegions,
          updatedAt: nowIso(),
        })
      }),
    })),
  updateWidget: (snapshotId, widgetId, updater) =>
    set((state) => ({
      snapshots: state.snapshots.map((snapshot) => {
        if (snapshot.id !== snapshotId) return snapshot
        return normalizeSnapshot({
          ...snapshot,
          updatedAt: nowIso(),
          widgetsByRegion: Object.fromEntries(
            REGION_ORDER.map((region) => [
              region,
              snapshot.widgetsByRegion[region].map((widget) =>
                widget.id === widgetId ? updater(widget) : widget,
              ),
            ]),
          ) as PersonalWorkbenchSnapshot['widgetsByRegion'],
        })
      }),
    })),
  reorderWidget: (snapshotId, widgetId, direction) =>
    set((state) => ({
      snapshots: state.snapshots.map((snapshot) => {
        if (snapshot.id !== snapshotId) return snapshot
        const ordered = getOrderedSnapshotEntries(snapshot)
        const index = ordered.findIndex((entry) => entry.widget.id === widgetId)
        const targetIndex = direction === 'up' ? index - 1 : index + 1
        if (index === -1 || targetIndex < 0 || targetIndex >= ordered.length) {
          return snapshot
        }
        const [entry] = ordered.splice(index, 1)
        ordered.splice(targetIndex, 0, entry)
        return {
          ...rebuildSnapshotWithOrderedEntries(
            snapshot,
            reindexWidgetOrders(ordered as OrderedWidgetEntry[]) as SnapshotOrderedEntry[],
          ),
          updatedAt: nowIso(),
        }
      }),
    })),
  moveWidgetToIndex: (snapshotId, widgetId, targetIndex) =>
    set((state) => ({
      snapshots: state.snapshots.map((snapshot) => {
        if (snapshot.id !== snapshotId) return snapshot
        const ordered = getOrderedSnapshotEntries(snapshot)
        const currentIndex = ordered.findIndex((entry) => entry.widget.id === widgetId)
        if (currentIndex === -1) return snapshot
        const [entry] = ordered.splice(currentIndex, 1)
        const boundedIndex = Math.max(0, Math.min(targetIndex, ordered.length))
        ordered.splice(boundedIndex, 0, entry)
        return {
          ...rebuildSnapshotWithOrderedEntries(
            snapshot,
            reindexWidgetOrders(ordered as OrderedWidgetEntry[]) as SnapshotOrderedEntry[],
          ),
          updatedAt: nowIso(),
        }
      }),
    })),
  getActiveSnapshot: () => get().snapshots.find((snapshot) => snapshot.active),
}))
