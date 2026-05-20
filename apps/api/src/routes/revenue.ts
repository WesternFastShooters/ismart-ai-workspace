import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { pmoService } from '../services/pmoService'

const querySchema = z.object({
  orgName: z.string().min(1).default('钱包科技'),
})

export const revenueRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/revenue/summary', async (request) => {
    const query = querySchema.parse(request.query)
    return pmoService.queryRevenueSummary(query.orgName)
  })

  app.get('/api/revenue/related-projects', async (request) => {
    const query = querySchema.parse(request.query)
    return { items: await pmoService.queryRelatedProjects(query.orgName) }
  })
}
