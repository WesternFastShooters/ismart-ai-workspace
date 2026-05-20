import { buildApp } from './app'
import { prisma } from './lib/prisma'

const start = async () => {
  const app = await buildApp()

  try {
    await prisma.$connect()
    await app.listen({ host: '127.0.0.1', port: 3001 })
  } catch (error) {
    app.log.error(error)
    process.exit(1)
  }
}

void start()
