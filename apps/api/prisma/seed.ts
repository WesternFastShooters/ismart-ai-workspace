import { PrismaClient } from '@prisma/client'
import { seedDemoData } from '../src/seedDemoData'

const prisma = new PrismaClient()

const main = async () => {
  await seedDemoData(prisma)
}

void main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
