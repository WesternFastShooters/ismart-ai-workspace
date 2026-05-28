import type {
  AgentInputMode,
  AgentRunEvent,
  AgentRunInput,
  AgentRunStatus,
  ChatMessage,
  PendingApproval,
  ToolTrace,
  TurnRenderContract,
} from '../shared/protocols'
import { makeId, nowIso } from '../shared/utils'

export type GatewayMode = 'off' | 'commands' | 'all'

export interface ParsedSlashCommand {
  commandId: string
  rawArgs: string
}

export interface GatewayRunState {
  conversationId: string
  content: string
  kind?: ChatMessage['kind']
  pendingApproval: PendingApproval | null
  traces: ToolTrace[]
  renderContract?: TurnRenderContract
  finishedStatus?: AgentRunStatus
  error?: {
    message: string
    retryable: boolean
  }
}

export const normalizeGatewayMode = (value: string | undefined): GatewayMode => {
  const normalized = value?.trim().toLowerCase()
  if (normalized === 'off' || normalized === 'commands' || normalized === 'all') {
    return normalized
  }
  return 'commands'
}

export const parseSlashCommand = (value: string): ParsedSlashCommand | null => {
  const normalized = value.trim()
  if (!normalized.startsWith('/')) {
    return null
  }
  const withoutSlash = normalized.slice(1).trim()
  if (!withoutSlash) {
    return null
  }
  const [commandId, ...args] = withoutSlash.split(/\s+/)
  if (!commandId) {
    return null
  }
  return {
    commandId,
    rawArgs: args.join(' ').trim(),
  }
}

export const buildAgentRunInput = (
  value: string,
): { mode: AgentInputMode; input: AgentRunInput } => {
  const parsedCommand = parseSlashCommand(value)
  if (parsedCommand) {
    return {
      mode: 'command',
      input: {
        kind: 'command',
        commandId: parsedCommand.commandId,
        rawArgs: parsedCommand.rawArgs,
      },
    }
  }
  return {
    mode: 'natural_language',
    input: {
      kind: 'natural_language',
      text: value.trim(),
    },
  }
}

export const shouldUseGateway = (value: string, gatewayMode: GatewayMode) => {
  if (gatewayMode === 'off') {
    return false
  }
  if (parseSlashCommand(value)) {
    return true
  }
  return gatewayMode === 'all'
}

export const createGatewayRunState = (conversationId: string): GatewayRunState => ({
  conversationId,
  content: '',
  kind: 'text',
  pendingApproval: null,
  traces: [],
})

export const reduceGatewayRunEvent = (
  state: GatewayRunState,
  event: AgentRunEvent,
): GatewayRunState => {
  switch (event.type) {
    case 'message_token':
      return {
        ...state,
        content: state.content + event.token,
      }
    case 'approval_requested':
      return {
        ...state,
        kind: 'approval',
        pendingApproval: event.approval,
      }
    case 'approval_resolved':
      return {
        ...state,
        kind: state.kind === 'approval' ? 'text' : state.kind,
        pendingApproval:
          state.pendingApproval?.id === event.approvalId ? null : state.pendingApproval,
      }
    case 'render_contract_emitted':
      return {
        ...state,
        renderContract: event.renderContract,
      }
    case 'plan_started':
      return {
        ...state,
        traces: [
          ...state.traces,
          ...event.steps.map((step) =>
            makeTrace(state.conversationId, `计划: ${step.title}`, `状态: ${step.status}`),
          ),
        ],
      }
    case 'plan_step_updated':
      return {
        ...state,
        traces: [
          ...state.traces,
          makeTrace(state.conversationId, `计划更新: ${event.step.title}`, `状态: ${event.step.status}`),
        ],
      }
    case 'tool_call_started':
    case 'tool_call_finished':
      return {
        ...state,
        traces: [...state.traces, event.trace],
      }
    case 'error':
      return {
        ...state,
        content: state.content ? `${state.content}\n${event.message}` : event.message,
        error: {
          message: event.message,
          retryable: event.retryable,
        },
      }
    case 'run_finished':
      return {
        ...state,
        finishedStatus: event.status,
      }
    case 'message_done':
    case 'workspace_patch_emitted':
      return state
    default:
      return state
  }
}

const makeTrace = (conversationId: string, title: string, detail: string): ToolTrace => ({
  id: makeId('trace'),
  conversationId,
  title,
  detail,
  status: 'info',
  createdAt: nowIso(),
})
