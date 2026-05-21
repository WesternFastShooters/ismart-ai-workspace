import type { ConversationEntity } from '../shared/protocols'
import { makeId, nowIso } from '../shared/utils'
import { db } from './appDb'

const conversation: ConversationEntity = {
  id: 'conversation_default',
  title: 'ismart AI 工作台',
  createdAt: nowIso(),
}

export const ensureLocalState = async () => {
  const count = await db.conversations.count()
  if (count > 0) {
    return
  }

  await db.conversations.add(conversation)
}

export const createConversationSeed = (): ConversationEntity => ({
  id: makeId('conversation'),
  title: '新会话',
  createdAt: nowIso(),
})
