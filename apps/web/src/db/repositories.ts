import { db } from './appDb'

export const conversationRepository = {
  list: () => db.conversations.orderBy('createdAt').reverse().toArray(),
  rename: async (conversationId: string, title: string) => {
    await db.conversations.update(conversationId, { title })
  },
  remove: async (conversationId: string) => {
    await db.transaction(
      'rw',
      [
        db.conversations,
        db.messages,
        db.workspaces,
        db.workspaceEvents,
        db.anchors,
        db.retrievalHits,
        db.traces,
        db.approvals,
        db.personalWorkbenches,
      ],
      async () => {
        await db.conversations.delete(conversationId)
        await db.messages.where('conversationId').equals(conversationId).delete()
        await db.workspaces.where('conversationId').equals(conversationId).delete()
        await db.anchors.where('conversationId').equals(conversationId).delete()
        await db.retrievalHits.where('conversationId').equals(conversationId).delete()
        await db.traces.where('conversationId').equals(conversationId).delete()
        await db.approvals.where('conversationId').equals(conversationId).delete()
        await db.workspaceEvents.where('conversationId').equals(conversationId).delete()
        await db.personalWorkbenches
          .where('sourceConversationId')
          .equals(conversationId)
          .delete()
      },
    )
  },
}
