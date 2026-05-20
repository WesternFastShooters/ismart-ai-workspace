import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const parseEnvValue = (value: string) => {
  const trimmed = value.trim()

  if (!trimmed) {
    return ''
  }

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1)
  }

  return trimmed
}

const loadEnvFile = (filename: string) => {
  const fullPath = path.resolve(process.cwd(), filename)
  if (!existsSync(fullPath)) {
    return
  }

  const source = readFileSync(fullPath, 'utf8')
  for (const line of source.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      continue
    }

    const separatorIndex = trimmed.indexOf('=')
    if (separatorIndex <= 0) {
      continue
    }

    const key = trimmed.slice(0, separatorIndex).trim()
    const rawValue = trimmed.slice(separatorIndex + 1)

    if (!key || process.env[key] !== undefined) {
      continue
    }

    process.env[key] = parseEnvValue(rawValue)
  }
}

loadEnvFile('.env')
loadEnvFile('.env.local')

const env = process.env as Record<string, string | undefined>

export const apiEnv = {
  agentMode: env.AGENT_MODE?.trim() || 'hybrid',
  deepseekApiKey: env.DEEPSEEK_API_KEY?.trim() || '',
  deepseekBaseUrl: env.DEEPSEEK_BASE_URL?.trim() || 'https://api.deepseek.com',
  deepseekModel: env.DEEPSEEK_MODEL?.trim() || 'deepseek-v4-flash',
}
