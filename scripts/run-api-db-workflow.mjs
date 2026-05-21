import { spawn } from 'node:child_process'

const action = process.argv[2]

if (!action) {
  console.error('Usage: node scripts/run-api-db-workflow.mjs <generate|migrate|seed|bootstrap>')
  process.exit(1)
}

const workflows = {
  generate: ['go', ['run', 'github.com/sqlc-dev/sqlc/cmd/sqlc@v1.30.0', 'generate', '-f', 'sqlc.yaml']],
  migrate: ['go', ['run', './cmd/dbtool', 'migrate']],
  seed: ['go', ['run', './cmd/dbtool', 'bootstrap']],
  bootstrap: ['go', ['run', './cmd/dbtool', 'bootstrap']],
}

const command = workflows[action]
if (!command) {
  console.error(`Unsupported db action "${action}". Expected one of ${Object.keys(workflows).join(', ')}.`)
  process.exit(1)
}

const [bin, args] = command
const child = spawn(bin, args, {
  stdio: 'inherit',
  shell: false,
  env: process.env,
  cwd: process.cwd(),
})

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exit(code ?? 0)
})
