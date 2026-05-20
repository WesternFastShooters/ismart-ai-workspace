import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { pmoService } from '../services/pmoService'

const createBugSchema = z.object({
  title: z.string().min(1),
  severity: z.enum(['low', 'medium', 'high']),
  assigneeName: z.string().min(1),
})

export const bugRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/bugs', async (request) => {
    const query = z
      .object({
        q: z.string().optional(),
      })
      .parse(request.query)

    return pmoService.queryBugs(query.q ?? '最近两个月')
  })

  app.post('/api/bugs', async (request, reply) => {
    const body = createBugSchema.parse(request.body)
    const result = await pmoService.createBug(body)
    reply.status(201)
    return result
  })
}
