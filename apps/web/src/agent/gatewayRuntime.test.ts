import { describe, expect, it } from 'vitest'
import type { PendingApproval, TurnRenderContract } from '../shared/protocols'
import {
  buildAgentRunInput,
  createGatewayRunState,
  parseSlashCommand,
  reduceGatewayRunEvent,
  shouldUseGateway,
} from './gatewayRuntime'

describe('gatewayRuntime', () => {
  it('parses slash commands and preserves raw args', () => {
    expect(parseSlashCommand('/create-bug 修复支付报错')).toEqual({
      commandId: 'create-bug',
      rawArgs: '修复支付报错',
    })
    expect(parseSlashCommand(' 展示需求池 ')).toBeNull()
  })

  it('builds command and natural-language envelopes deterministically', () => {
    expect(buildAgentRunInput('/show-bugs')).toEqual({
      mode: 'command',
      input: {
        kind: 'command',
        commandId: 'show-bugs',
        rawArgs: '',
      },
    })
    expect(buildAgentRunInput('展示需求池')).toEqual({
      mode: 'natural_language',
      input: {
        kind: 'natural_language',
        text: '展示需求池',
      },
    })
  })

  it('routes slash commands to gateway under commands mode and natural language only under all mode', () => {
    expect(shouldUseGateway('/show-bugs', 'commands')).toBe(true)
    expect(shouldUseGateway('展示需求池', 'commands')).toBe(false)
    expect(shouldUseGateway('展示需求池', 'all')).toBe(true)
    expect(shouldUseGateway('/show-bugs', 'off')).toBe(false)
  })

  it('reduces token, approval, render, error and terminal events', () => {
    const approval: PendingApproval = {
      id: 'approval_1',
      conversationId: 'conversation_1',
      actionType: 'agent_command',
      summary: '创建 bug',
      source: 'gateway',
      sessionId: 'session_1',
      runId: 'run_1',
      approvalId: 'approval_1',
      commandId: 'create-bug',
      payload: {
        title: '修复支付报错',
        severity: 'high',
        assigneeName: '张三',
      },
    }
    const renderContract: TurnRenderContract = {
      id: 'render_1',
      conversationId: 'conversation_1',
      topicKey: 'requirement.query.active',
      topicDomain: 'requirement',
      workspaceOp: 'replace_topic',
      activationMode: 'manual_play',
    }

    let state = createGatewayRunState('conversation_1')
    state = reduceGatewayRunEvent(state, {
      type: 'message_token',
      runId: 'run_1',
      token: '我正在读取需求池',
    })
    state = reduceGatewayRunEvent(state, {
      type: 'plan_started',
      runId: 'run_1',
      steps: [{ id: 'step_1', title: '解析输入', status: 'running' }],
    })
    state = reduceGatewayRunEvent(state, {
      type: 'approval_requested',
      runId: 'run_1',
      approval,
    })
    state = reduceGatewayRunEvent(state, {
      type: 'render_contract_emitted',
      runId: 'run_1',
      renderContract,
    })
    state = reduceGatewayRunEvent(state, {
      type: 'approval_resolved',
      runId: 'run_1',
      approvalId: 'approval_1',
      resolved: 'confirmed',
    })
    state = reduceGatewayRunEvent(state, {
      type: 'error',
      runId: 'run_1',
      message: 'stream failed',
      retryable: true,
    })
    state = reduceGatewayRunEvent(state, {
      type: 'run_finished',
      runId: 'run_1',
      status: 'failed',
    })

    expect(state.content).toContain('我正在读取需求池')
    expect(state.content).toContain('stream failed')
    expect(state.pendingApproval).toBeNull()
    expect(state.renderContract).toEqual(renderContract)
    expect(state.traces).toHaveLength(1)
    expect(state.error).toEqual({ message: 'stream failed', retryable: true })
    expect(state.finishedStatus).toBe('failed')
  })
})
