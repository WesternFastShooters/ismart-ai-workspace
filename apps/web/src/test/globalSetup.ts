import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { spawn, type ChildProcess } from 'node:child_process'

let apiServer: ChildProcess | undefined
let tempDir: string | undefined

export default async function globalSetup() {
  const repoRoot = path.resolve(__dirname, '../../../..')
  const apiPort = '3001'

  tempDir = await mkdtemp(path.join(os.tmpdir(), 'ismart-web-tests-'))
  const testDbPath = path.join(tempDir, 'api-test.db')
  await killPortListeners(3001)

  await runCommand(repoRoot, 'npm', ['run', 'db:bootstrap', '--workspace', '@ismart/api'], {
    API_RUNTIME: 'go',
    API_DB_PATH: testDbPath,
    API_PORT: apiPort,
  })

  apiServer = spawn('npm', ['run', 'dev', '--workspace', '@ismart/api'], {
    cwd: repoRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      API_RUNTIME: 'go',
      API_DB_PATH: testDbPath,
      API_PORT: apiPort,
      AGENT_MODE: process.env.AGENT_MODE ?? 'mock',
    },
  })

  await waitForHealthy(apiPort)

  return async () => {
    if (apiServer && apiServer.exitCode == null) {
      apiServer.kill('SIGTERM')
      await new Promise<void>((resolve) => {
        apiServer?.once('exit', () => resolve())
        setTimeout(resolve, 3_000)
      })
    }

    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true })
    }
  }
}

async function isHealthy(port: string) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/health`)
    return response.ok
  } catch {
    return false
  }
}

async function waitForHealthy(port: string) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (await isHealthy(port)) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }

  throw new Error('Timed out waiting for Go API test server to become healthy.')
}

async function runCommand(
  cwd: string,
  command: string,
  args: string[],
  extraEnv: Record<string, string>,
) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      env: {
        ...process.env,
        ...extraEnv,
      },
    })

    child.on('exit', (code) => {
      if (code === 0) {
        resolve()
        return
      }
      reject(new Error(`${command} ${args.join(' ')} exited with code ${code ?? 'unknown'}`))
    })
    child.on('error', reject)
  })
}

async function killPortListeners(port: number) {
  const pids = await captureCommand('lsof', ['-tiTCP:' + String(port), '-sTCP:LISTEN'], path.resolve(__dirname, '../../../..'))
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
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
}

async function captureCommand(command: string, args: string[], cwd: string) {
  return new Promise<string>((resolve, reject) => {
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
