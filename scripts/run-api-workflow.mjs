import { spawn } from 'node:child_process'

const action = process.argv[2]

if (!action) {
  console.error('Usage: node scripts/run-api-workflow.mjs <dev|build|test>')
  process.exit(1)
}

const workflows = {
  dev: ['go', ['run', './cmd/server']],
  build: ['go', ['build', '-o', './.bin/api-server', './cmd/server']],
  test: ['go', ['test', './...']],
}

const command = workflows[action]

if (!command) {
  console.error(`Unsupported action "${action}". Expected one of ${Object.keys(workflows).join(', ')}.`)
  process.exit(1)
}

const [bin, args] = command

const child = spawn(bin, args, {
  stdio: 'inherit',
  shell: false,
  env: process.env,
})

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exit(code ?? 0)
})
