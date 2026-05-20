import { mkdirSync, symlinkSync, existsSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const command = process.argv[2]

if (!command) {
  console.error('Missing Prisma command mode.')
  process.exit(1)
}

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..')
const aliasRoot = '/tmp/aiworkspace'
const aliasApiDir = `${aliasRoot}/apps/api`
const devDbPath = resolve(repoRoot, 'apps/api/prisma/dev.db')

mkdirSync('/tmp', { recursive: true })

if (!existsSync(aliasRoot)) {
  symlinkSync(repoRoot, aliasRoot, 'dir')
}

if (!existsSync(devDbPath)) {
  writeFileSync(devDbPath, '')
}

const run = (args, options = {}) => {
  const result = spawnSync('npx', ['prisma', ...args], {
    cwd: aliasApiDir,
    stdio: options.capture ? 'pipe' : 'inherit',
    env: process.env,
    encoding: 'utf8',
  })

  if (typeof result.status === 'number' && result.status !== 0) {
    process.exit(result.status)
  }

  if (result.error) {
    console.error(result.error)
    process.exit(1)
  }

  return result
}

if (command === 'generate') {
  run(['generate'])
  process.exit(0)
}

if (command === 'migrate') {
  const diff = run(
    [
      'migrate',
      'diff',
      '--from-empty',
      '--to-schema-datamodel',
      'prisma/schema.prisma',
      '--script',
    ],
    { capture: true },
  )

  const migrationsDir = resolve(repoRoot, 'apps/api/prisma/migrations/0001_init')
  mkdirSync(migrationsDir, { recursive: true })
  writeFileSync(resolve(migrationsDir, 'migration.sql'), diff.stdout)
  writeFileSync(
    resolve(repoRoot, 'apps/api/prisma/migrations/migration_lock.toml'),
    'provider = "sqlite"\n',
  )
  run(['db', 'push', '--skip-generate'])
  process.exit(0)
}

console.error(`Unsupported Prisma command mode: ${command}`)
process.exit(1)
