import { useEffect } from 'react'
import { useNavigate, useParams } from '@umijs/max'
import { AppShell } from '@/shell/AppShell'
import { useConversationStore } from '@/store/conversationStore'

const WorkspacePage = () => {
  const params = useParams<{ conversationId?: string }>()
  const navigate = useNavigate()
  const conversations = useConversationStore((state) => state.conversations)
  const activeConversationId = useConversationStore((state) => state.activeConversationId)

  useEffect(() => {
    if (!params.conversationId && activeConversationId) {
      navigate(`/ai/workspace/${activeConversationId}`, { replace: true })
    }
  }, [activeConversationId, navigate, params.conversationId])

  useEffect(() => {
    if (params.conversationId && conversations.length > 0) {
      const match = conversations.find((item) => item.id === params.conversationId)
      if (!match && activeConversationId) {
        navigate(`/ai/workspace/${activeConversationId}`, { replace: true })
      }
    }
  }, [activeConversationId, conversations, navigate, params.conversationId])

  return (
    <AppShell
      routeConversationId={params.conversationId}
      onConversationRouteChange={(conversationId) => {
        navigate(`/ai/workspace/${conversationId}`)
      }}
    />
  )
}

export default WorkspacePage
