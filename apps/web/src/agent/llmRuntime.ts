import type { LlmChatMessage } from '@ismart/shared/protocols'
import { pmoApi } from '../api/pmoApi'

export type AgentMode = 'mock' | 'hybrid' | 'deepseek'

const metaEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {}
const processEnv =
  typeof process !== 'undefined' && process.env
    ? (process.env as Record<string, string | undefined>)
    : {}

export const normalizeClientEnvValue = (value: string | undefined) => {
  if (!value) {
    return value
  }

  const trimmed = value.trim()

  if (!trimmed) {
    return ''
  }

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    try {
      const parsed = JSON.parse(trimmed) as unknown
      if (typeof parsed === 'string') {
        return normalizeClientEnvValue(parsed)
      }
    } catch {
      return trimmed.slice(1, -1)
    }
  }

  return trimmed
}

const agentMode = (normalizeClientEnvValue(
  metaEnv.VITE_AGENT_MODE ??
  processEnv.VITE_AGENT_MODE ??
  process.env.VITE_AGENT_MODE ??
  process.env.UMI_APP_AGENT_MODE,
) as AgentMode | undefined) ?? 'hybrid'

export const llmRuntime = {
  mode: agentMode,
  model: 'server-managed',
  baseUrl: '/api/ai/chat',
  isEnabled: agentMode !== 'mock',
  async chat(messages: LlmChatMessage[], temperature = 0.4) {
    if (agentMode === 'mock') {
      return null
    }

    const response = await pmoApi.llmChat(messages, temperature)
    return response.content?.trim() || null
  },
}
