import { beforeEach, describe, expect, it } from 'vitest'
import { usePersonalWorkbenchStore } from './personalWorkbenchStore'
import { createBugWorkspace } from '../workspace/factories'

const makeWorkspace = () =>
  createBugWorkspace({
    conversationId: 'conversation_default',
    rangeLabel: '最近两个月',
    metrics: [
      { key: 'total', label: 'Bug 总数', value: '4' },
      { key: 'high', label: '高优先级', value: '2' },
    ],
    rows: [
      {
        id: 'bug_1',
        title: '支付页验证码重复发送',
        severity: 'high',
        assigneeName: '张三',
        createdAt: '2026-05-08',
        status: 'open',
      },
    ],
    activity: [
      {
        id: 'activity_1',
        title: '识别 bug 查询意图',
        description: '准备从本地索引中读取 bug 数据',
        status: 'info',
      },
    ],
  })

describe('personalWorkbenchStore', () => {
  beforeEach(() => {
    usePersonalWorkbenchStore.setState({
      snapshots: [],
    })
  })

  it('creates an exact-copy snapshot from the visible AI workspace composition', () => {
    const workspace = makeWorkspace()
    const snapshot = usePersonalWorkbenchStore.getState().createSnapshotFromWorkspace(workspace)

    expect(snapshot.sourceConversationId).toBe(workspace.conversationId)
    expect(snapshot.sourceWorkspaceId).toBe(workspace.id)
    expect(snapshot.sourceTopicKey).toBe(workspace.topicKey)
    expect(snapshot.title).toBe('Bug 工作台 · 最近两个月 副本 1')
    expect(snapshot.mode).toBe('preview')
    expect(snapshot.widgetsByRegion.main[0]?.id).toBe('widget_bug_table')
    expect(snapshot.widgetsByRegion.main[0]?.layout?.span).toBe(
      workspace.widgetsByRegion.main[0]?.layout?.span,
    )
    expect(usePersonalWorkbenchStore.getState().snapshots).toHaveLength(1)
  })

  it('increments snapshot titles for repeated saves from the same workspace', () => {
    const workspace = makeWorkspace()
    const first = usePersonalWorkbenchStore.getState().createSnapshotFromWorkspace(workspace)
    const second = usePersonalWorkbenchStore.getState().createSnapshotFromWorkspace(workspace)

    expect(first.title).toBe('Bug 工作台 · 最近两个月 副本 1')
    expect(second.title).toBe('Bug 工作台 · 最近两个月 副本 2')
    expect(usePersonalWorkbenchStore.getState().snapshots.at(-1)?.active).toBe(true)
  })

  it('persists edit and preview mode transitions on the active snapshot', () => {
    const workspace = makeWorkspace()
    const snapshot = usePersonalWorkbenchStore.getState().createSnapshotFromWorkspace(workspace)

    usePersonalWorkbenchStore.getState().setSnapshotMode(snapshot.id, 'edit')
    expect(usePersonalWorkbenchStore.getState().getActiveSnapshot()?.mode).toBe('edit')

    usePersonalWorkbenchStore.getState().setSnapshotMode(snapshot.id, 'preview')
    expect(usePersonalWorkbenchStore.getState().getActiveSnapshot()?.mode).toBe('preview')
  })
})
