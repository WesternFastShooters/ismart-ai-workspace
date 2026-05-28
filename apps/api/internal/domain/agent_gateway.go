package domain

type AgentInputMode string

const (
	AgentInputModeNaturalLanguage AgentInputMode = "natural_language"
	AgentInputModeCommand         AgentInputMode = "command"
)

type AgentRunStatus string

const (
	AgentRunStatusRunning          AgentRunStatus = "running"
	AgentRunStatusAwaitingApproval AgentRunStatus = "awaiting_approval"
	AgentRunStatusCompleted        AgentRunStatus = "completed"
	AgentRunStatusFailed           AgentRunStatus = "failed"
	AgentRunStatusCancelled        AgentRunStatus = "cancelled"
)

type AgentCommandExecutionMode string

const (
	AgentCommandExecutionModeRead  AgentCommandExecutionMode = "read"
	AgentCommandExecutionModeWrite AgentCommandExecutionMode = "write"
)

type AgentCommandDescriptor struct {
	ID               string                    `json:"id"`
	Label            string                    `json:"label"`
	Description      string                    `json:"description"`
	ExecutionMode    AgentCommandExecutionMode `json:"executionMode"`
	ArgumentMode     string                    `json:"argumentMode"`
	RequiresApproval bool                      `json:"requiresApproval"`
}

type AgentCommandInput struct {
	Kind      AgentInputMode `json:"kind"`
	CommandID string         `json:"commandId"`
	RawArgs   string         `json:"rawArgs"`
}

type AgentNaturalLanguageInput struct {
	Kind AgentInputMode `json:"kind"`
	Text string         `json:"text"`
}

type AgentRunInput struct {
	Kind      AgentInputMode `json:"kind"`
	Text      string         `json:"text,omitempty"`
	CommandID string         `json:"commandId,omitempty"`
	RawArgs   string         `json:"rawArgs,omitempty"`
}

type AgentRunSubmitRequest struct {
	ConversationID string        `json:"conversationId"`
	MessageID      string        `json:"messageId"`
	Input          AgentRunInput `json:"input"`
}

type AgentSession struct {
	ID        string `json:"id"`
	CreatedAt string `json:"createdAt"`
}

type AgentApprovalActionResponse struct {
	ConversationID   string          `json:"conversationId"`
	SessionID        string          `json:"sessionId"`
	ApprovalID       string          `json:"approvalId"`
	Resolved         string          `json:"resolved"`
	AssistantMessage string          `json:"assistantMessage,omitempty"`
	RenderContract   *RenderContract `json:"renderContract,omitempty"`
	WorkspacePatch   *WorkspacePatch `json:"workspacePatch,omitempty"`
}

type PlanStep struct {
	ID     string `json:"id"`
	Title  string `json:"title"`
	Status string `json:"status"`
}

type ToolTrace struct {
	ID             string `json:"id"`
	ConversationID string `json:"conversationId"`
	Title          string `json:"title"`
	Detail         string `json:"detail"`
	Status         string `json:"status"`
	CreatedAt      string `json:"createdAt"`
}

type PendingApproval struct {
	ID             string         `json:"id"`
	ConversationID string         `json:"conversationId"`
	ActionType     string         `json:"actionType"`
	Summary        string         `json:"summary"`
	Source         string         `json:"source,omitempty"`
	SessionID      string         `json:"sessionId,omitempty"`
	RunID          string         `json:"runId,omitempty"`
	ApprovalID     string         `json:"approvalId,omitempty"`
	CommandID      string         `json:"commandId,omitempty"`
	Payload        map[string]any `json:"payload"`
}

type RenderContract struct {
	ID             string                    `json:"id"`
	ConversationID string                    `json:"conversationId"`
	TopicKey       string                    `json:"topicKey"`
	TopicDomain    string                    `json:"topicDomain"`
	WorkspaceOp    string                    `json:"workspaceOp"`
	ActivationMode string                    `json:"activationMode"`
	Workspace      map[string]any            `json:"workspace,omitempty"`
	Patches        []WorkspacePatchOperation `json:"patches,omitempty"`
}

type AgentRunEvent struct {
	Type           string           `json:"type"`
	RunID          string           `json:"runId"`
	Token          string           `json:"token,omitempty"`
	Steps          []PlanStep       `json:"steps,omitempty"`
	Step           *PlanStep        `json:"step,omitempty"`
	Trace          *ToolTrace       `json:"trace,omitempty"`
	Approval       *PendingApproval `json:"approval,omitempty"`
	ApprovalID     string           `json:"approvalId,omitempty"`
	Resolved       string           `json:"resolved,omitempty"`
	RenderContract *RenderContract  `json:"renderContract,omitempty"`
	Patch          *WorkspacePatch  `json:"patch,omitempty"`
	Message        string           `json:"message,omitempty"`
	Retryable      bool             `json:"retryable,omitempty"`
	Status         AgentRunStatus   `json:"status,omitempty"`
}
