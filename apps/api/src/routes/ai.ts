import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { llmService } from '../services/llmService'

const llmMessageSchema = z.object({
  role: z.enum(['system', 'user', 'assistant']),
  content: z.string().min(1),
})

export const aiRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/ai/status', async () => llmService.getStatus())

  app.post('/api/ai/chat', async (request) => {
    const body = z
      .object({
        messages: z.array(llmMessageSchema).min(1),
        temperature: z.number().min(0).max(2).optional(),
      })
      .parse(request.body)

    return llmService.chat(body.messages, body.temperature ?? 0.4)
  })
}
