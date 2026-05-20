import type { FastifyPluginAsync } from 'fastify'
import { pmoService } from '../services/pmoService'

export const taskRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/tasks', async () => {
    return { items: await pmoService.queryTasks() }
  })
}
