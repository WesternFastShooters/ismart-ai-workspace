import type { FastifyPluginAsync } from 'fastify'
import { pmoService } from '../services/pmoService'

export const projectRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/projects/dashboard', async () => {
    return pmoService.queryProjectDashboard()
  })
}
