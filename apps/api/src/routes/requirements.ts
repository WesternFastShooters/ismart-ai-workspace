import type { FastifyPluginAsync } from 'fastify'
import { pmoService } from '../services/pmoService'

export const requirementRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/requirements', async () => {
    const data = await pmoService.queryRequirements()
    return { items: data.items, kanbanItems: data.kanbanItems }
  })

  app.get('/api/requirements/views/gantt', async () => {
    const data = await pmoService.queryRequirements()
    return { items: data.ganttItems }
  })

  app.get('/api/requirements/views/tree', async () => {
    const data = await pmoService.queryRequirements()
    return { items: data.treeItems }
  })

  app.get('/api/requirements/views/chart', async () => {
    const data = await pmoService.queryRequirements()
    return { items: data.chartItems }
  })
}
