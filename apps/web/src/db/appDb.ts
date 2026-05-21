import Dexie, { type Table } from 'dexie'
import type {
  ChatMessage,
  ContextAnchor,
  ConversationEntity,
  PendingApproval,
  PersonalWorkbenchSnapshot,
  RetrievalHit,
  ToolTrace,
  WorkspaceEvent,
  WorkspaceSession,
} from '../shared/protocols'

export class AppDb extends Dexie {
  conversations!: Table<ConversationEntity, string>
  messages!: Table<ChatMessage, string>
  workspaces!: Table<WorkspaceSession, string>
  anchors!: Table<ContextAnchor, string>
  retrievalHits!: Table<RetrievalHit, string>
  traces!: Table<ToolTrace, string>
  approvals!: Table<PendingApproval, string>
  workspaceEvents!: Table<WorkspaceEvent, string>
  personalWorkbenches!: Table<PersonalWorkbenchSnapshot, string>

  constructor() {
    super('ismart-ai-workspace-demo')

    this.version(5).stores({
      users: null,
      projects: null,
      bugs: null,
      requirements: null,
      revenueSnapshots: null,
      knowledgeDocs: null,
      conversations: 'id, createdAt',
      messages: 'id, conversationId, createdAt',
      workspaces: 'id, conversationId, updatedAt',
      workspaceEvents: 'id, conversationId, workspaceId, createdAt',
      anchors: 'id, conversationId, workspaceId, createdAt',
      retrievalHits: 'id, conversationId, createdAt',
      traces: 'id, conversationId, createdAt',
      approvals: 'id, conversationId',
      personalWorkbenches: 'id, active, updatedAt, sourceConversationId, sourceWorkspaceId',
    })
  }
}

export const db = new AppDb()
