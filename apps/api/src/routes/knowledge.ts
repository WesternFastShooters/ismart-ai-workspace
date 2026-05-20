import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { pmoService } from '../services/pmoService'

export const knowledgeRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/knowledge/search', async (request) => {
    const query = z
      .object({
        query: z.string().min(1),
        conversationId: z.string().min(1).default('conversation_default'),
      })
      .parse(request.query)

    return pmoService.searchKnowledge(query.query, query.conversationId)
  })
}
