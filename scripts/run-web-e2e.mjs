import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')
const webRoot = path.join(repoRoot, 'apps/web')

const apiEnv = {
  ...process.env,
  API_RUNTIME: 'go',
  AGENT_MODE: process.env.AGENT_MODE ?? 'mock',
  API_PORT: '3101',
  API_DB_PATH: 'apps/api/data/dev.db',
}

const webEnv = {
  ...process.env,
  UMI_APP_API_BASE_URL: 'http://127.0.0.1:3101',
}

let apiProcess
let webProcess
let shuttingDown = false

const cleanup = async () => {
  if (shuttingDown) {
    return
  }
  shuttingDown = true
  await Promise.all([stopProcess(webProcess), stopProcess(apiProcess)])
}

process.on('SIGINT', async () => {
  await cleanup()
  process.exit(130)
})

process.on('SIGTERM', async () => {
  await cleanup()
  process.exit(143)
})

try {
  await killPortListeners(3101)
  await killPortListeners(8000)
  await runCommand('npm', ['run', 'db:bootstrap', '--workspace', '@ismart/api'], repoRoot, apiEnv)

  apiProcess = spawn('npm', ['run', 'dev', '--workspace', '@ismart/api'], {
    cwd: repoRoot,
    env: apiEnv,
    stdio: 'inherit',
  })

  webProcess = spawn('npm', ['run', 'dev', '--workspace', '@ismart/web'], {
    cwd: repoRoot,
    env: webEnv,
    stdio: 'inherit',
  })

  await waitForUrl('http://127.0.0.1:3101/health', 120000)
  await waitForUrl('http://127.0.0.1:8000/ai/workspace', 120000)

  const playwrightArgs = ['playwright', 'test', ...process.argv.slice(2)]
  const code = await runCommand('npx', playwrightArgs, webRoot, process.env)
  await cleanup()
  process.exit(code)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  await cleanup()
  process.exit(1)
}

async function waitForUrl(url, timeoutMs) {
  const startedAt = Date.now()
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url)
      if (response.ok) {
        return
      }
    } catch {
      // retry
    }
    await sleep(500)
  }
  throw new Error(`Timed out waiting for ${url}`)
}

async function runCommand(command, args, cwd, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: 'inherit',
    })

    child.on('error', reject)
    child.on('exit', (code, signal) => {
      if (signal) {
        reject(new Error(`${command} ${args.join(' ')} exited via signal ${signal}`))
        return
      }
      resolve(code ?? 0)
    })
  })
}

async function stopProcess(child) {
  if (!child || child.exitCode != null) {
    return
  }

  child.kill('SIGTERM')
  await new Promise((resolve) => {
    child.once('exit', resolve)
    setTimeout(resolve, 5000)
  })
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function killPortListeners(port) {
  const pids = await captureCommand('lsof', ['-tiTCP:' + String(port), '-sTCP:LISTEN'], repoRoot)
  const targets = pids
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)

  for (const pid of targets) {
    try {
      process.kill(Number(pid), 'SIGTERM')
    } catch {
      // ignore stale pid
    }
  }

  if (targets.length > 0) {
    await sleep(1000)
  }
}

async function captureCommand(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk)
    })
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk)
    })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0 || code === 1) {
        resolve(stdout)
        return
      }
      reject(new Error(stderr || `${command} ${args.join(' ')} exited with code ${code ?? 'unknown'}`))
    })
  })
}
