import { llmRuntime } from './llmRuntime'
import type { Citation } from '../shared/protocols'

const citationContext = (citations: Citation[]) =>
  citations
    .map((citation, index) => {
      return `${index + 1}. ${citation.title}\n来源：${citation.source}\n摘要：${citation.snippet}`
    })
    .join('\n\n')

export const responseComposer = {
  async composeKnowledgeReply(input: string, summary: string, citations: Citation[]) {
    if (!llmRuntime.isEnabled) {
      return summary
    }

    try {
      const result = await llmRuntime.chat(
        [
          {
            role: 'system',
            content:
              '你是 ismart AI Workspace 的知识助手。你只能基于给定知识摘要和引用来回答，语气专业、简洁、面向项目管理与 PMO 场景，不要编造未提供的事实。',
          },
          {
            role: 'user',
            content: `用户问题：${input}\n\n知识摘要：${summary}\n\n参考引用：\n${citationContext(citations)}`,
          },
        ],
        0.3,
      )

      return result ?? summary
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error(
        `DeepSeek knowledge reply failed: ${message}; llm=${JSON.stringify({
          mode: llmRuntime.mode,
          model: llmRuntime.model,
          baseUrl: llmRuntime.baseUrl,
          isEnabled: llmRuntime.isEnabled,
        })}`,
      )
      return summary
    }
  },

  async composePureChatReply(input: string) {
    if (!llmRuntime.isEnabled) {
      return '这轮我先按聊天回答你。如果你愿意，我也可以继续把它转成 bug、知识问答或营收分析工作台。'
    }

    try {
      const result = await llmRuntime.chat(
        [
          {
            role: 'system',
            content:
              '你是 ismart AI Workspace 的企业项目管理助手。回答要简洁、有条理、偏 PMO/项目管理视角，除非用户明确要求，否则不要输出长篇大论。',
          },
          {
            role: 'user',
            content: input,
          },
        ],
        0.5,
      )

      return result ?? '这轮我先按聊天回答你。如果你愿意，我也可以继续把它转成 bug、知识问答或营收分析工作台。'
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error(
        `DeepSeek pure chat failed: ${message}; llm=${JSON.stringify({
          mode: llmRuntime.mode,
          model: llmRuntime.model,
          baseUrl: llmRuntime.baseUrl,
          isEnabled: llmRuntime.isEnabled,
        })}`,
      )
      return '这轮我先按聊天回答你。如果你愿意，我也可以继续把它转成 bug、知识问答或营收分析工作台。'
    }
  },
}
