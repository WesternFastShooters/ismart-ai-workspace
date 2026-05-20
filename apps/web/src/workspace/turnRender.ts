import type {
  OrchestratorResult,
  TurnRenderContract,
  WorkspacePatchOperation,
  WorkspaceSession,
} from '../shared/protocols'
import { makeId } from '../shared/utils'

const inferWorkspaceOp = (patches: WorkspacePatchOperation[]) => {
  if (patches.some((patch) => patch.op === 'appendRegionWidget')) {
    return 'append_slice' as const
  }

  if (patches.some((patch) => patch.op === 'removeWidget')) {
    return 'remove_slice' as const
  }

  return 'patch_slice' as const
}

export const createTurnRenderContract = (params: {
  conversationId: string
  activeWorkspace?: WorkspaceSession
  result: OrchestratorResult
  activationMode: 'manual_play' | 'immediate_apply'
}): TurnRenderContract | undefined => {
  if (params.result.renderContract) {
    return {
      ...params.result.renderContract,
      activationMode: params.activationMode,
    }
  }

  if (params.result.workspace) {
    return {
      id: makeId('render'),
      conversationId: params.conversationId,
      topicKey: params.result.workspace.topicKey,
      topicDomain: params.result.workspace.domain,
      workspaceOp: 'replace_topic',
      activationMode: params.activationMode,
      workspace: params.result.workspace,
    }
  }

  if (params.result.patches?.length && params.activeWorkspace) {
    return {
      id: makeId('render'),
      conversationId: params.conversationId,
      topicKey: params.activeWorkspace.topicKey,
      topicDomain: params.activeWorkspace.domain,
      workspaceOp: inferWorkspaceOp(params.result.patches),
      activationMode: params.activationMode,
      patches: params.result.patches,
    }
  }

  return undefined
}
