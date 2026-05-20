import type { FastifyPluginAsync } from 'fastify'
import { pmoService } from '../services/pmoService'

export const milestoneRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/milestones', async () => {
    return { items: await pmoService.queryMilestones() }
  })
}
