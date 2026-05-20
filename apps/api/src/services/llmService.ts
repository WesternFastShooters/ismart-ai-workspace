import type { LlmChatMessage, LlmChatResponse } from '@ismart/shared/protocols'
import { apiEnv } from '../config/env'

interface DeepSeekChoice {
  message?: {
    content?: string
  }
}

interface DeepSeekResponse {
  choices?: DeepSeekChoice[]
}

const isEnabled = () => Boolean(apiEnv.deepseekApiKey) && apiEnv.agentMode !== 'mock'

export const llmService = {
  getStatus(): Pick<LlmChatResponse, 'model' | 'mode' | 'isEnabled'> {
    return {
      model: apiEnv.deepseekModel,
      mode: apiEnv.agentMode,
      isEnabled: isEnabled(),
    }
  },

  async chat(messages: LlmChatMessage[], temperature = 0.4): Promise<LlmChatResponse> {
    const status = this.getStatus()

    if (!status.isEnabled) {
      return {
        ...status,
        content: null,
      }
    }

    const requestUrl = `${apiEnv.deepseekBaseUrl.replace(/\/$/, '')}/chat/completions`
    const response = await fetch(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiEnv.deepseekApiKey}`,
      },
      body: JSON.stringify({
        model: apiEnv.deepseekModel,
        stream: false,
        temperature,
        messages,
      }),
    })

    if (!response.ok) {
      const detail = await response.text()
      throw new Error(`DeepSeek request failed: ${response.status} ${detail.slice(0, 160)}`)
    }

    const rawText = await response.text()
    const contentType = response.headers.get('content-type') ?? ''

    if (!contentType.includes('application/json')) {
      throw new Error(
        `DeepSeek response is not JSON: contentType=${contentType}; body=${rawText.slice(0, 160)}`,
      )
    }

    const data = JSON.parse(rawText) as DeepSeekResponse

    return {
      ...status,
      content: data.choices?.[0]?.message?.content?.trim() ?? null,
    }
  },
}
