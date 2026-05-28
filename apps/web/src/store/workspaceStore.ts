import { create } from 'zustand'
import type {
  ConversationId,
  QuerySchema,
  SlicePayload,
  WidgetId,
  WidgetSchema,
  WorkspaceRefreshPolicy,
  WorkspacePatchOperation,
  WorkspaceSession,
} from '../shared/protocols'
import { nowIso } from '../shared/utils'
import {
  getOrderedWidgetEntries,
  normalizeWorkspaceLayout,
  reindexWidgetOrders,
} from '../workspace/gridLayout'

interface WorkspaceState {
  workspacesByConversation: Record<ConversationId, WorkspaceSession[]>
  setConversationWorkspaces: (conversationId: ConversationId, workspaces: WorkspaceSession[]) => void
  upsertWorkspace: (workspace: WorkspaceSession) => void
  applyPatches: (patches: WorkspacePatchOperation[]) => void
  applyRefreshPolicy: (
    refreshPolicy: WorkspaceRefreshPolicy,
    options?: { slicePayload?: SlicePayload; querySchema?: QuerySchema },
  ) => void
  duplicateWidget: (workspaceId: string, widgetId: WidgetId) => void
  removeWidget: (workspaceId: string, widgetId: WidgetId) => void
  updateWidget: (workspaceId: string, widgetId: WidgetId, updater: (widget: WidgetSchema) => WidgetSchema) => void
  reorderWidget: (workspaceId: string, widgetId: WidgetId, direction: 'up' | 'down') => void
  moveWidgetToIndex: (workspaceId: string, widgetId: WidgetId, targetIndex: number) => void
  getActiveWorkspace: (conversationId: ConversationId) => WorkspaceSession | undefined
}

const replaceWidget = (
  workspace: WorkspaceSession,
  widgetId: string,
  nextWidget: WorkspaceSession['widgetsByRegion'][keyof WorkspaceSession['widgetsByRegion']][number],
) => {
  const nextRegions = { ...workspace.widgetsByRegion }
  for (const region of Object.keys(nextRegions) as Array<keyof typeof nextRegions>) {
    nextRegions[region] = nextRegions[region].map((widget) =>
      widget.id === widgetId ? nextWidget : widget,
    )
  }
  return { ...workspace, widgetsByRegion: nextRegions }
}

const appendWidgetItems = (workspace: WorkspaceSession, widgetId: string, items: unknown[]) => {
  const nextRegions = { ...workspace.widgetsByRegion }
  for (const region of Object.keys(nextRegions) as Array<keyof typeof nextRegions>) {
    nextRegions[region] = nextRegions[region].map((widget) => {
      if (widget.id !== widgetId) return widget
      if ('items' in widget && Array.isArray(widget.items)) {
        return {
          ...widget,
          items: [...widget.items, ...items] as never[],
        }
      }
      return widget
    })
  }
  return { ...workspace, widgetsByRegion: nextRegions }
}

const cloneWidget = (widget: WidgetSchema): WidgetSchema => ({
  ...widget,
  id: `${widget.id}_copy_${Date.now()}`,
  title: widget.title ? `${widget.title}（副本）` : widget.title,
})

const rebuildWorkspaceWithOrderedEntries = (
  workspace: WorkspaceSession,
  entries: ReturnType<typeof reindexWidgetOrders>,
) => {
  return normalizeWorkspaceLayout({
    ...workspace,
    widgetsByRegion: Object.fromEntries(
      (Object.keys(workspace.widgetsByRegion) as Array<keyof WorkspaceSession['widgetsByRegion']>).map((region) => [
        region,
        entries
          .filter((entry) => entry.region === region)
          .map((entry) => entry.widget),
      ],
      ),
    ) as WorkspaceSession['widgetsByRegion'],
  })
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspacesByConversation: {},
  setConversationWorkspaces: (conversationId, workspaces) =>
    set((state) => ({
      workspacesByConversation: {
        ...state.workspacesByConversation,
        [conversationId]: workspaces.map((workspace) => normalizeWorkspaceLayout(workspace)),
      },
    })),
  upsertWorkspace: (workspace) =>
    set((state) => {
      const normalizedWorkspace = normalizeWorkspaceLayout(workspace)
      const current = state.workspacesByConversation[normalizedWorkspace.conversationId] ?? []
      const next = current.filter((item) => item.id !== workspace.id).map((item) => ({
        ...item,
        status: 'history' as const,
      }))

      return {
        workspacesByConversation: {
          ...state.workspacesByConversation,
          [normalizedWorkspace.conversationId]: [...next, normalizedWorkspace],
        },
      }
    }),
  applyPatches: (patches) =>
    set((state) => {
      const nextMap = { ...state.workspacesByConversation }
      for (const patch of patches) {
        for (const [conversationId, workspaces] of Object.entries(nextMap)) {
          nextMap[conversationId] = workspaces.map((workspace) => {
            if (workspace.id !== patch.workspaceId) return workspace
            const touchedAt = nowIso()
            if (patch.op === 'replaceWidget') {
              return normalizeWorkspaceLayout({
                ...replaceWidget(workspace, patch.widgetId, patch.widget),
                updatedAt: touchedAt,
              })
            }
            if (patch.op === 'appendWidgetItems') {
              return normalizeWorkspaceLayout({
                ...appendWidgetItems(workspace, patch.widgetId, patch.items),
                updatedAt: touchedAt,
              })
            }
            if (patch.op === 'appendRegionWidget') {
              const nextOrder =
                Math.max(
                  -1,
                  ...getOrderedWidgetEntries(workspace).map((entry) => entry.widget.layout?.order ?? -1),
                ) + 1
              return normalizeWorkspaceLayout({
                ...workspace,
                updatedAt: touchedAt,
                widgetsByRegion: {
                  ...workspace.widgetsByRegion,
                  [patch.region]: [
                    ...workspace.widgetsByRegion[patch.region],
                    {
                      ...patch.widget,
                      layout: {
                        role: patch.widget.layout?.role ?? 'block',
                        span: patch.widget.layout?.span ?? 12,
                        rowSpan: patch.widget.layout?.rowSpan ?? 6,
                        order: patch.widget.layout?.order ?? nextOrder,
                      },
                    },
                  ],
                },
              })
            }
            if (patch.op === 'removeWidget') {
              const nextRegions = { ...workspace.widgetsByRegion }
              for (const region of Object.keys(nextRegions) as Array<keyof typeof nextRegions>) {
                nextRegions[region] = nextRegions[region].filter((widget) => widget.id !== patch.widgetId)
              }
              return normalizeWorkspaceLayout({
                ...workspace,
                updatedAt: touchedAt,
                widgetsByRegion: nextRegions,
              })
            }
            if (patch.op === 'updateWorkspaceMeta') {
              return {
                ...workspace,
                updatedAt: touchedAt,
                meta: { ...workspace.meta, ...patch.meta },
              }
            }
            return workspace
          })
        }
      }
      return { workspacesByConversation: nextMap }
    }),
  applyRefreshPolicy: (refreshPolicy, options) =>
    set((state) => {
      if (refreshPolicy.mode === 'none' || !refreshPolicy.workspaceId || !refreshPolicy.widgetId) {
        return state
      }

      const nextMap = { ...state.workspacesByConversation }
      for (const [conversationId, workspaces] of Object.entries(nextMap)) {
        nextMap[conversationId] = workspaces.map((workspace) => {
          if (workspace.id !== refreshPolicy.workspaceId) return workspace

          const nextSlicePayload =
            options?.slicePayload ?? refreshPolicy.slicePayload ?? undefined
          return normalizeWorkspaceLayout({
            ...workspace,
            updatedAt: nowIso(),
            widgetsByRegion: Object.fromEntries(
              (Object.keys(workspace.widgetsByRegion) as Array<keyof WorkspaceSession['widgetsByRegion']>).map(
                (region) => [
                  region,
                  workspace.widgetsByRegion[region].map((widget) => {
                    if (widget.id !== refreshPolicy.widgetId || !widget.protocol) {
                      return widget
                    }
                    return {
                      ...widget,
                      items: [],
                      protocol: {
                        ...widget.protocol,
                        querySchemaId: refreshPolicy.querySchemaId ?? widget.protocol.querySchemaId,
                        slicePayload: nextSlicePayload ?? widget.protocol.slicePayload,
                      },
                      legacy: options?.querySchema
                        ? { ...(widget.legacy ?? {}), querySchema: options.querySchema }
                        : widget.legacy,
                    }
                  }),
                ],
              ),
            ) as WorkspaceSession['widgetsByRegion'],
          })
        })
      }
      return { workspacesByConversation: nextMap }
    }),
  duplicateWidget: (workspaceId, widgetId) =>
    set((state) => {
      const nextMap = { ...state.workspacesByConversation }
      for (const [conversationId, workspaces] of Object.entries(nextMap)) {
        nextMap[conversationId] = workspaces.map((workspace) => {
          if (workspace.id !== workspaceId) return workspace
          const ordered = getOrderedWidgetEntries(workspace)
          const sourceIndex = ordered.findIndex((entry) => entry.widget.id === widgetId)
          const source = ordered[sourceIndex]?.widget
          if (!source) return workspace
          const region = ordered[sourceIndex]?.region
          if (!region) return workspace
          const duplicated = cloneWidget(source)
          const nextOrdered = [...ordered]
          nextOrdered.splice(sourceIndex + 1, 0, {
            region,
            widget: duplicated,
          })
          return {
            ...rebuildWorkspaceWithOrderedEntries(workspace, reindexWidgetOrders(nextOrdered)),
            updatedAt: nowIso(),
          }
        })
      }
      return { workspacesByConversation: nextMap }
    }),
  removeWidget: (workspaceId, widgetId) =>
    set((state) => {
      const nextMap = { ...state.workspacesByConversation }
      for (const [conversationId, workspaces] of Object.entries(nextMap)) {
        nextMap[conversationId] = workspaces.map((workspace) => {
          if (workspace.id !== workspaceId) return workspace
          const nextRegions = { ...workspace.widgetsByRegion }
          for (const region of Object.keys(nextRegions) as Array<keyof typeof nextRegions>) {
            nextRegions[region] = nextRegions[region].filter((widget) => widget.id !== widgetId)
          }
          return normalizeWorkspaceLayout({ ...workspace, updatedAt: nowIso(), widgetsByRegion: nextRegions })
        })
      }
      return { workspacesByConversation: nextMap }
    }),
  updateWidget: (workspaceId, widgetId, updater) =>
    set((state) => {
      const nextMap = { ...state.workspacesByConversation }
      for (const [conversationId, workspaces] of Object.entries(nextMap)) {
        nextMap[conversationId] = workspaces.map((workspace) => {
          if (workspace.id !== workspaceId) return workspace
          return normalizeWorkspaceLayout({
            ...workspace,
            updatedAt: nowIso(),
            widgetsByRegion: Object.fromEntries(
              (Object.keys(workspace.widgetsByRegion) as Array<keyof WorkspaceSession['widgetsByRegion']>).map(
                (region) => [
                  region,
                  workspace.widgetsByRegion[region].map((widget) =>
                    widget.id === widgetId ? updater(widget) : widget,
                  ),
                ],
              ),
            ) as WorkspaceSession['widgetsByRegion'],
          })
        })
      }
      return { workspacesByConversation: nextMap }
    }),
  reorderWidget: (workspaceId, widgetId, direction) =>
    set((state) => {
      const nextMap = { ...state.workspacesByConversation }
      for (const [conversationId, workspaces] of Object.entries(nextMap)) {
        nextMap[conversationId] = workspaces.map((workspace) => {
          if (workspace.id !== workspaceId) return workspace
          const ordered = getOrderedWidgetEntries(workspace)
          const index = ordered.findIndex((entry) => entry.widget.id === widgetId)
          if (index === -1) return workspace
          const targetIndex = direction === 'up' ? index - 1 : index + 1
          if (targetIndex < 0 || targetIndex >= ordered.length) return workspace
          const [entry] = ordered.splice(index, 1)
          ordered.splice(targetIndex, 0, entry)
          return {
            ...rebuildWorkspaceWithOrderedEntries(workspace, reindexWidgetOrders(ordered)),
            updatedAt: nowIso(),
          }
        })
      }
      return { workspacesByConversation: nextMap }
    }),
  moveWidgetToIndex: (workspaceId, widgetId, targetIndex) =>
    set((state) => {
      const nextMap = { ...state.workspacesByConversation }
      for (const [conversationId, workspaces] of Object.entries(nextMap)) {
        nextMap[conversationId] = workspaces.map((workspace) => {
          if (workspace.id !== workspaceId) return workspace
          const ordered = getOrderedWidgetEntries(workspace)
          const currentIndex = ordered.findIndex((entry) => entry.widget.id === widgetId)
          if (currentIndex === -1) return workspace
          const [entry] = ordered.splice(currentIndex, 1)
          const boundedIndex = Math.max(0, Math.min(targetIndex, ordered.length))
          ordered.splice(boundedIndex, 0, entry)
          return {
            ...rebuildWorkspaceWithOrderedEntries(workspace, reindexWidgetOrders(ordered)),
            updatedAt: nowIso(),
          }
        })
      }
      return { workspacesByConversation: nextMap }
    }),
  getActiveWorkspace: (conversationId) =>
    (get().workspacesByConversation[conversationId] ?? []).find((workspace) => workspace.status === 'active'),
}))
