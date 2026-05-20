import Dexie, { type Table } from 'dexie'
import type {
  BugEntity,
  ChatMessage,
  ContextAnchor,
  ConversationEntity,
  KnowledgeDocEntity,
  PendingApproval,
  PersonalWorkbenchSnapshot,
  ProjectEntity,
  RequirementEntity,
  RetrievalHit,
  RevenueSnapshotEntity,
  ToolTrace,
  UserEntity,
  WorkspaceEvent,
  WorkspaceSession,
} from '../shared/protocols'

export class AppDb extends Dexie {
  users!: Table<UserEntity, string>
  projects!: Table<ProjectEntity, string>
  bugs!: Table<BugEntity, string>
  requirements!: Table<RequirementEntity, string>
  revenueSnapshots!: Table<RevenueSnapshotEntity, string>
  knowledgeDocs!: Table<KnowledgeDocEntity, string>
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

    this.version(4).stores({
      users: 'id, name',
      projects: 'id, orgName, ownerId',
      bugs: 'id, createdAt, assigneeId, projectId',
      requirements: 'id, projectId, ownerId, status, priority, startDate, endDate, parentId',
      revenueSnapshots: 'id, orgName, month',
      knowledgeDocs: 'id, category, *tags',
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
