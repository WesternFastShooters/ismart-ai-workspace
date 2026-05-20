import Fastify from 'fastify'
import cors from '@fastify/cors'
import { aiRoutes } from './routes/ai'
import { bugRoutes } from './routes/bugs'
import { knowledgeRoutes } from './routes/knowledge'
import { milestoneRoutes } from './routes/milestones'
import { projectRoutes } from './routes/projects'
import { requirementRoutes } from './routes/requirements'
import { revenueRoutes } from './routes/revenue'
import { taskRoutes } from './routes/tasks'

export const buildApp = async () => {
  const app = Fastify({ logger: true })
  await app.register(cors, { origin: true })

  app.get('/health', async () => ({ ok: true }))
  await app.register(aiRoutes)
  await app.register(bugRoutes)
  await app.register(taskRoutes)
  await app.register(milestoneRoutes)
  await app.register(projectRoutes)
  await app.register(requirementRoutes)
  await app.register(revenueRoutes)
  await app.register(knowledgeRoutes)

  return app
}
