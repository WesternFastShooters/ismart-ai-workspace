import '@testing-library/jest-dom'
import 'fake-indexeddb/auto'
import { afterAll, beforeAll } from 'vitest'
import { buildApp } from '../../../api/src/app'
import { prisma } from '../../../api/src/lib/prisma'
import { seedDemoData } from '../../../api/src/seedDemoData'

let apiServer: Awaited<ReturnType<typeof buildApp>> | undefined
let ownsServer = false

beforeAll(async () => {
  await prisma.$connect()
  await seedDemoData(prisma)

  try {
    apiServer = await buildApp()
    await apiServer.listen({ host: '127.0.0.1', port: 3001 })
    ownsServer = true
  } catch (error) {
    const maybeError = error as NodeJS.ErrnoException
    if (maybeError.code !== 'EADDRINUSE') {
      throw error
    }
  }
})

afterAll(async () => {
  if (ownsServer && apiServer) {
    await apiServer.close()
  }
  await prisma.$disconnect()
})
