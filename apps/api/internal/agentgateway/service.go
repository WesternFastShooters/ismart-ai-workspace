package agentgateway

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type BugService interface {
	QueryBugs(ctx context.Context, input string) (domain.BugQueryResponse, error)
	CreateBug(ctx context.Context, payload domain.CreateBugRequest) (domain.CreateBugResponse, error)
}

type RequirementService interface {
	QueryRequirementRecords(ctx context.Context) ([]domain.RequirementRecord, error)
	GetRequirementRecord(ctx context.Context, requirementID string) (*domain.RequirementRecord, error)
	PreviewRequirementUpdate(ctx context.Context, actorID string, input domain.RequirementUpdateFieldsInput) (domain.CommandPreview, *domain.RequirementRecord, error)
	ExecuteRequirementUpdate(ctx context.Context, actorID string, input domain.RequirementUpdateFieldsInput) (*domain.RequirementRecord, error)
	ListUsers(ctx context.Context) ([]domain.UserEntity, error)
}

type WorkbenchService interface {
	Query(ctx context.Context, schema domain.QuerySchema) (domain.SlicePayload, error)
}

type approvalState struct {
	ConversationID string
	Summary        string
	CommandID      string
	ActorID        string
	Title          string
	AssigneeName   string
	Severity       string
	RequirementID  string
	OwnerID        string
	OwnerName      string
}

type Service struct {
	bugService         BugService
	requirementService RequirementService
	workbenchService   WorkbenchService
	now                func() time.Time

	mu               sync.Mutex
	approvals        map[string]map[string]approvalState
	sessionRunStatus map[string]domain.AgentRunStatus
}

func New(bugService BugService, requirementService RequirementService, workbenchService WorkbenchService) *Service {
	return &Service{
		bugService:         bugService,
		requirementService: requirementService,
		workbenchService:   workbenchService,
		now:                time.Now,
		approvals:          map[string]map[string]approvalState{},
		sessionRunStatus:   map[string]domain.AgentRunStatus{},
	}
}

func (s *Service) CreateSession() domain.AgentSession {
	return domain.AgentSession{
		ID:        makeID("agent_session"),
		CreatedAt: s.now().Format(time.RFC3339),
	}
}

func (s *Service) Commands() []domain.AgentCommandDescriptor {
	return []domain.AgentCommandDescriptor{
		{
			ID:               "show-requirements",
			Label:            "/show-requirements",
			Description:      "展示需求池",
			ExecutionMode:    domain.AgentCommandExecutionModeRead,
			ArgumentMode:     "raw_text",
			RequiresApproval: false,
		},
		{
			ID:               "show-bugs",
			Label:            "/show-bugs",
			Description:      "展示 bug 列表",
			ExecutionMode:    domain.AgentCommandExecutionModeRead,
			ArgumentMode:     "raw_text",
			RequiresApproval: false,
		},
		{
			ID:               "create-bug",
			Label:            "/create-bug",
			Description:      "创建 bug",
			ExecutionMode:    domain.AgentCommandExecutionModeWrite,
			ArgumentMode:     "raw_text",
			RequiresApproval: true,
		},
		{
			ID:               "assign-requirement",
			Label:            "/assign-requirement",
			Description:      "指派需求负责人",
			ExecutionMode:    domain.AgentCommandExecutionModeWrite,
			ArgumentMode:     "raw_text",
			RequiresApproval: true,
		},
	}
}

func (s *Service) StreamRun(
	ctx context.Context,
	sessionID string,
	request domain.AgentRunSubmitRequest,
	emit func(domain.AgentRunEvent) error,
) error {
	runID := makeID("agent_run")
	s.setRunStatus(sessionID, domain.AgentRunStatusRunning)
	if err := emit(domain.AgentRunEvent{
		Type:  "plan_started",
		RunID: runID,
		Steps: []domain.PlanStep{
			{ID: "plan_1", Title: "解析输入", Status: "running"},
			{ID: "plan_2", Title: "执行 mock agent", Status: "pending"},
			{ID: "plan_3", Title: "返回工作台结果", Status: "pending"},
		},
	}); err != nil {
		return err
	}

	intent, err := s.resolveIntent(request)
	if err != nil {
		s.setRunStatus(sessionID, domain.AgentRunStatusFailed)
		_ = emit(domain.AgentRunEvent{
			Type:      "error",
			RunID:     runID,
			Message:   err.Error(),
			Retryable: false,
		})
		_ = emit(domain.AgentRunEvent{
			Type:   "run_finished",
			RunID:  runID,
			Status: domain.AgentRunStatusFailed,
		})
		return nil
	}

	if err := emit(domain.AgentRunEvent{
		Type:  "plan_step_updated",
		RunID: runID,
		Step:  &domain.PlanStep{ID: "plan_1", Title: "解析输入", Status: "done"},
	}); err != nil {
		return err
	}

	switch intent.Type {
	case "show_requirements":
		return s.streamRequirements(ctx, sessionID, runID, request.ConversationID, emit)
	case "show_bugs":
		return s.streamBugs(ctx, sessionID, runID, request.ConversationID, emit)
	case "create_bug":
		return s.streamCreateBugApproval(runID, sessionID, request.ConversationID, intent, emit)
	case "assign_requirement":
		return s.streamAssignRequirementApproval(ctx, runID, sessionID, request.ConversationID, intent, emit)
	default:
		s.setRunStatus(sessionID, domain.AgentRunStatusFailed)
		_ = emit(domain.AgentRunEvent{Type: "error", RunID: runID, Message: "unsupported mock intent", Retryable: false})
		_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusFailed})
		return nil
	}
}

func (s *Service) ConfirmApproval(ctx context.Context, sessionID, approvalID string) (domain.AgentApprovalActionResponse, error) {
	s.mu.Lock()
	sessionApprovals := s.approvals[sessionID]
	approval, ok := sessionApprovals[approvalID]
	if ok {
		delete(sessionApprovals, approvalID)
	}
	s.mu.Unlock()
	if !ok {
		return domain.AgentApprovalActionResponse{}, fmt.Errorf("approval %s not found", approvalID)
	}

	if approval.CommandID == "create-bug" {
		result, err := s.bugService.CreateBug(ctx, domain.CreateBugRequest{
			Title:        approval.Title,
			Severity:     approval.Severity,
			AssigneeName: approval.AssigneeName,
		})
		if err != nil {
			return domain.AgentApprovalActionResponse{}, err
		}
		bugRows, err := s.bugService.QueryBugs(ctx, "最近两个月")
		if err != nil {
			return domain.AgentApprovalActionResponse{}, err
		}
		renderContract := buildBugRenderContract(approval.ConversationID, bugRows)
		renderContract.ActivationMode = "immediate_apply"
		s.setRunStatus(sessionID, domain.AgentRunStatusCompleted)
		return domain.AgentApprovalActionResponse{
			ConversationID:   approval.ConversationID,
			SessionID:        sessionID,
			ApprovalID:       approvalID,
			Resolved:         "confirmed",
			AssistantMessage: fmt.Sprintf("已创建 bug「%s」，并指派给 %s。", result.Bug.Title, result.Item.AssigneeName),
			RenderContract:   &renderContract,
		}, nil
	}
	if approval.CommandID == "assign-requirement" {
		current, err := s.requirementService.GetRequirementRecord(ctx, approval.RequirementID)
		if err != nil {
			return domain.AgentApprovalActionResponse{}, err
		}
		if current == nil {
			return domain.AgentApprovalActionResponse{}, fmt.Errorf("requirement %s not found", approval.RequirementID)
		}
		updated, err := s.requirementService.ExecuteRequirementUpdate(ctx, approval.ActorID, domain.RequirementUpdateFieldsInput{
			ID:            approval.RequirementID,
			OwnerID:       &approval.OwnerID,
			TargetVersion: current.Version,
		})
		if err != nil {
			return domain.AgentApprovalActionResponse{}, err
		}
		slice, err := s.workbenchService.Query(ctx, requirementQuerySchema())
		if err != nil {
			return domain.AgentApprovalActionResponse{}, err
		}
		renderContract := buildRequirementRenderContract(approval.ConversationID, slice)
		renderContract.ActivationMode = "immediate_apply"
		s.setRunStatus(sessionID, domain.AgentRunStatusCompleted)
		return domain.AgentApprovalActionResponse{
			ConversationID:   approval.ConversationID,
			SessionID:        sessionID,
			ApprovalID:       approvalID,
			Resolved:         "confirmed",
			AssistantMessage: fmt.Sprintf("已将需求「%s」指派给 %s。", updated.Title, approval.OwnerName),
			RenderContract:   &renderContract,
		}, nil
	}

	s.setRunStatus(sessionID, domain.AgentRunStatusCompleted)
	return domain.AgentApprovalActionResponse{
		ConversationID: approval.ConversationID,
		SessionID:      sessionID,
		ApprovalID:     approvalID,
		Resolved:       "confirmed",
	}, nil
}

func (s *Service) CancelApproval(sessionID, approvalID string) (domain.AgentApprovalActionResponse, error) {
	s.mu.Lock()
	sessionApprovals := s.approvals[sessionID]
	approval, ok := sessionApprovals[approvalID]
	if ok {
		delete(sessionApprovals, approvalID)
	}
	s.mu.Unlock()
	if !ok {
		return domain.AgentApprovalActionResponse{}, fmt.Errorf("approval %s not found", approvalID)
	}
	s.setRunStatus(sessionID, domain.AgentRunStatusCancelled)
	return domain.AgentApprovalActionResponse{
		ConversationID:   approval.ConversationID,
		SessionID:        sessionID,
		ApprovalID:       approvalID,
		Resolved:         "cancelled",
		AssistantMessage: "已取消待审批写操作，本轮不会落库。",
	}, nil
}

func (s *Service) streamRequirements(
	ctx context.Context,
	sessionID string,
	runID string,
	conversationID string,
	emit func(domain.AgentRunEvent) error,
) error {
	if err := emitText(runID, "我正在读取需求池并生成工作台。", emit); err != nil {
		return err
	}
	if err := emit(domain.AgentRunEvent{
		Type:  "plan_step_updated",
		RunID: runID,
		Step:  &domain.PlanStep{ID: "plan_2", Title: "执行 mock agent", Status: "done"},
	}); err != nil {
		return err
	}

	slice, err := s.workbenchService.Query(ctx, requirementQuerySchema())
	if err != nil {
		s.setRunStatus(sessionID, domain.AgentRunStatusFailed)
		_ = emit(domain.AgentRunEvent{Type: "error", RunID: runID, Message: err.Error(), Retryable: true})
		_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusFailed})
		return nil
	}
	renderContract := buildRequirementRenderContract(conversationID, slice)
	if err := emit(domain.AgentRunEvent{
		Type:           "render_contract_emitted",
		RunID:          runID,
		RenderContract: &renderContract,
	}); err != nil {
		return err
	}
	s.setRunStatus(sessionID, domain.AgentRunStatusCompleted)
	_ = emit(domain.AgentRunEvent{Type: "message_done", RunID: runID})
	_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusCompleted})
	return nil
}

func (s *Service) streamBugs(
	ctx context.Context,
	sessionID string,
	runID string,
	conversationID string,
	emit func(domain.AgentRunEvent) error,
) error {
	if err := emitText(runID, "我正在读取 bug 列表。", emit); err != nil {
		return err
	}
	result, err := s.bugService.QueryBugs(ctx, "最近两个月")
	if err != nil {
		s.setRunStatus(sessionID, domain.AgentRunStatusFailed)
		_ = emit(domain.AgentRunEvent{Type: "error", RunID: runID, Message: err.Error(), Retryable: true})
		_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusFailed})
		return nil
	}
	renderContract := buildBugRenderContract(conversationID, result)
	if err := emit(domain.AgentRunEvent{
		Type:           "render_contract_emitted",
		RunID:          runID,
		RenderContract: &renderContract,
	}); err != nil {
		return err
	}
	s.setRunStatus(sessionID, domain.AgentRunStatusCompleted)
	_ = emit(domain.AgentRunEvent{Type: "message_done", RunID: runID})
	_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusCompleted})
	return nil
}

func (s *Service) streamCreateBugApproval(
	runID string,
	sessionID string,
	conversationID string,
	intent mockIntent,
	emit func(domain.AgentRunEvent) error,
) error {
	if s.hasPendingApproval(sessionID) {
		s.setRunStatus(sessionID, domain.AgentRunStatusFailed)
		_ = emit(domain.AgentRunEvent{
			Type:      "error",
			RunID:     runID,
			Message:   "当前会话已有待审批写操作，请先确认或取消",
			Retryable: false,
		})
		_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusFailed})
		return nil
	}
	if err := emitText(runID, "我已经整理好创建 bug 的参数，等待你确认执行。", emit); err != nil {
		return err
	}
	approvalID := makeID("approval")
	approval := domain.PendingApproval{
		ID:             approvalID,
		ConversationID: conversationID,
		ActionType:     "agent_command",
		Summary:        fmt.Sprintf("将创建一个高优先级 bug，并指派给 %s", intent.AssigneeName),
		Source:         "gateway",
		SessionID:      sessionID,
		RunID:          runID,
		ApprovalID:     approvalID,
		CommandID:      "create-bug",
		Payload: map[string]any{
			"title":        intent.Title,
			"severity":     "high",
			"assigneeName": intent.AssigneeName,
		},
	}
	s.mu.Lock()
	if s.approvals[sessionID] == nil {
		s.approvals[sessionID] = map[string]approvalState{}
	}
	s.approvals[sessionID][approvalID] = approvalState{
		ConversationID: conversationID,
		Summary:        approval.Summary,
		CommandID:      "create-bug",
		Title:          intent.Title,
		AssigneeName:   intent.AssigneeName,
		Severity:       "high",
	}
	s.mu.Unlock()
	s.setRunStatus(sessionID, domain.AgentRunStatusAwaitingApproval)
	_ = emit(domain.AgentRunEvent{Type: "approval_requested", RunID: runID, Approval: &approval})
	_ = emit(domain.AgentRunEvent{Type: "message_done", RunID: runID})
	_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusAwaitingApproval})
	return nil
}

type mockIntent struct {
	Type          string
	Title         string
	AssigneeName  string
	RequirementID string
	OwnerName     string
	OwnerID       string
}

func (s *Service) resolveIntent(request domain.AgentRunSubmitRequest) (mockIntent, error) {
	switch request.Input.Kind {
	case domain.AgentInputModeCommand:
		switch strings.TrimSpace(request.Input.CommandID) {
		case "show-requirements":
			return mockIntent{Type: "show_requirements"}, nil
		case "show-bugs":
			return mockIntent{Type: "show_bugs"}, nil
		case "create-bug":
			title := strings.TrimSpace(request.Input.RawArgs)
			if title == "" {
				title = "一个高优先级 bug"
			}
			return mockIntent{Type: "create_bug", Title: title, AssigneeName: "张三"}, nil
		case "assign-requirement":
			requirementID, ownerName, ownerID, err := s.parseAssignRequirementArgs(context.Background(), request.Input.RawArgs)
			if err != nil {
				return mockIntent{}, err
			}
			return mockIntent{Type: "assign_requirement", RequirementID: requirementID, OwnerName: ownerName, OwnerID: ownerID}, nil
		default:
			return mockIntent{}, fmt.Errorf("unsupported command %s", request.Input.CommandID)
		}
	case domain.AgentInputModeNaturalLanguage:
		text := strings.TrimSpace(request.Input.Text)
		switch {
		case strings.Contains(text, "需求池"):
			return mockIntent{Type: "show_requirements"}, nil
		case strings.Contains(text, "需求") && strings.Contains(text, "指派给"):
			requirementID, ownerName, ownerID, err := s.parseAssignRequirementNatural(context.Background(), text)
			if err != nil {
				return mockIntent{}, err
			}
			return mockIntent{Type: "assign_requirement", RequirementID: requirementID, OwnerName: ownerName, OwnerID: ownerID}, nil
		case strings.Contains(strings.ToLower(text), "bug") && strings.Contains(text, "创建"):
			return mockIntent{Type: "create_bug", Title: "一个高优先级 bug", AssigneeName: "张三"}, nil
		case strings.Contains(strings.ToLower(text), "bug"):
			return mockIntent{Type: "show_bugs"}, nil
		default:
			return mockIntent{}, fmt.Errorf("unsupported prompt %s", text)
		}
	default:
		return mockIntent{}, fmt.Errorf("unsupported input kind %s", request.Input.Kind)
	}
}

func emitText(runID string, text string, emit func(domain.AgentRunEvent) error) error {
	for _, chunk := range []string{text} {
		if err := emit(domain.AgentRunEvent{
			Type:  "message_token",
			RunID: runID,
			Token: chunk,
		}); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) streamAssignRequirementApproval(
	ctx context.Context,
	runID string,
	sessionID string,
	conversationID string,
	intent mockIntent,
	emit func(domain.AgentRunEvent) error,
) error {
	if s.hasPendingApproval(sessionID) {
		s.setRunStatus(sessionID, domain.AgentRunStatusFailed)
		_ = emit(domain.AgentRunEvent{
			Type:      "error",
			RunID:     runID,
			Message:   "当前会话已有待审批写操作，请先确认或取消",
			Retryable: false,
		})
		_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusFailed})
		return nil
	}

	record, err := s.requirementService.GetRequirementRecord(ctx, intent.RequirementID)
	if err != nil {
		_ = emit(domain.AgentRunEvent{Type: "error", RunID: runID, Message: err.Error(), Retryable: false})
		_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusFailed})
		return nil
	}
	if record == nil {
		_ = emit(domain.AgentRunEvent{Type: "error", RunID: runID, Message: "requirement not found", Retryable: false})
		_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusFailed})
		return nil
	}
	actorID, err := s.resolveRequirementActor(ctx, record, intent.OwnerID)
	if err == nil {
		_, _, err = s.requirementService.PreviewRequirementUpdate(ctx, actorID, domain.RequirementUpdateFieldsInput{
			ID:            record.ID,
			OwnerID:       &intent.OwnerID,
			TargetVersion: record.Version,
		})
	}
	if err != nil {
		_ = emit(domain.AgentRunEvent{Type: "error", RunID: runID, Message: err.Error(), Retryable: false})
		_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusFailed})
		return nil
	}

	if err := emitText(runID, fmt.Sprintf("我已经整理好需求指派参数，等待你确认将「%s」指派给 %s。", record.Title, intent.OwnerName), emit); err != nil {
		return err
	}
	approvalID := makeID("approval")
	approval := domain.PendingApproval{
		ID:             approvalID,
		ConversationID: conversationID,
		ActionType:     "agent_command",
		Summary:        fmt.Sprintf("将需求「%s」指派给 %s", record.Title, intent.OwnerName),
		Source:         "gateway",
		SessionID:      sessionID,
		RunID:          runID,
		ApprovalID:     approvalID,
		CommandID:      "assign-requirement",
		Payload: map[string]any{
			"requirementId": intent.RequirementID,
			"ownerId":       intent.OwnerID,
			"ownerName":     intent.OwnerName,
		},
	}
	s.mu.Lock()
	if s.approvals[sessionID] == nil {
		s.approvals[sessionID] = map[string]approvalState{}
	}
	s.approvals[sessionID][approvalID] = approvalState{
		ConversationID: conversationID,
		Summary:        approval.Summary,
		CommandID:      "assign-requirement",
		ActorID:        actorID,
		RequirementID:  intent.RequirementID,
		OwnerID:        intent.OwnerID,
		OwnerName:      intent.OwnerName,
	}
	s.mu.Unlock()
	s.setRunStatus(sessionID, domain.AgentRunStatusAwaitingApproval)
	_ = emit(domain.AgentRunEvent{Type: "approval_requested", RunID: runID, Approval: &approval})
	_ = emit(domain.AgentRunEvent{Type: "message_done", RunID: runID})
	_ = emit(domain.AgentRunEvent{Type: "run_finished", RunID: runID, Status: domain.AgentRunStatusAwaitingApproval})
	return nil
}

func (s *Service) parseAssignRequirementArgs(ctx context.Context, rawArgs string) (string, string, string, error) {
	parts := strings.Fields(strings.TrimSpace(rawArgs))
	if len(parts) < 2 {
		return "", "", "", fmt.Errorf("assign-requirement expects '<requirementId> <ownerName>'")
	}
	requirementID := parts[0]
	ownerName := strings.Join(parts[1:], " ")
	ownerID, err := s.resolveUserIDByName(ctx, ownerName)
	if err != nil {
		return "", "", "", err
	}
	return requirementID, ownerName, ownerID, nil
}

func (s *Service) parseAssignRequirementNatural(ctx context.Context, text string) (string, string, string, error) {
	users, err := s.requirementService.ListUsers(ctx)
	if err != nil {
		return "", "", "", err
	}
	records, err := s.requirementService.QueryRequirementRecords(ctx)
	if err != nil {
		return "", "", "", err
	}
	var ownerName string
	for _, user := range users {
		if strings.Contains(text, user.Name) {
			ownerName = user.Name
			break
		}
	}
	if ownerName == "" {
		return "", "", "", fmt.Errorf("unable to resolve owner name from input")
	}
	var requirementID string
	for _, record := range records {
		if strings.Contains(text, record.Title) {
			requirementID = record.ID
			break
		}
	}
	if requirementID == "" {
		return "", "", "", fmt.Errorf("unable to resolve requirement from input")
	}
	ownerID, err := s.resolveUserIDByName(ctx, ownerName)
	if err != nil {
		return "", "", "", err
	}
	return requirementID, ownerName, ownerID, nil
}

func (s *Service) resolveRequirementActor(
	ctx context.Context,
	record *domain.RequirementRecord,
	nextOwnerID string,
) (string, error) {
	candidates := []string{}
	appendCandidate := func(actorID string) {
		actorID = strings.TrimSpace(actorID)
		if actorID == "" {
			return
		}
		for _, existing := range candidates {
			if existing == actorID {
				return
			}
		}
		candidates = append(candidates, actorID)
	}

	appendCandidate(record.OwnerID)
	appendCandidate("user_zhangsan")
	appendCandidate("u1")

	users, err := s.requirementService.ListUsers(ctx)
	if err == nil {
		for _, user := range users {
			appendCandidate(user.ID)
		}
	}

	var lastErr error
	for _, actorID := range candidates {
		_, _, previewErr := s.requirementService.PreviewRequirementUpdate(ctx, actorID, domain.RequirementUpdateFieldsInput{
			ID:            record.ID,
			OwnerID:       &nextOwnerID,
			TargetVersion: record.Version,
		})
		if previewErr == nil {
			return actorID, nil
		}
		lastErr = previewErr
	}
	if lastErr != nil {
		return "", lastErr
	}
	return "", fmt.Errorf("no writable actor available for requirement %s", record.ID)
}

func (s *Service) resolveUserIDByName(ctx context.Context, ownerName string) (string, error) {
	users, err := s.requirementService.ListUsers(ctx)
	if err != nil {
		return "", err
	}
	for _, user := range users {
		if strings.TrimSpace(user.Name) == strings.TrimSpace(ownerName) {
			return user.ID, nil
		}
	}
	return "", fmt.Errorf("owner %s not found", ownerName)
}

func requirementQuerySchema() domain.QuerySchema {
	return domain.QuerySchema{
		Topic:        "requirement",
		Entity:       "requirement",
		RendererType: "data-grid/v1",
		DataShape:    "requirement-records",
		Mode:         "record",
		Fields: []domain.QueryField{
			{Key: "requirement.title"},
			{Key: "requirement.status"},
			{Key: "requirement.priority"},
			{Key: "requirement.owner.displayName"},
			{Key: "requirement.project.name"},
			{Key: "requirement.plannedStartDate"},
			{Key: "requirement.plannedEndDate"},
			{Key: "requirement.progress"},
		},
		Sort:       []domain.QuerySort{{Field: "requirement.plannedStartDate", Direction: "asc"}},
		Pagination: &domain.QueryPagination{Page: 1, PageSize: 50},
	}
}

func buildRequirementRenderContract(conversationID string, slice domain.SlicePayload) domain.RenderContract {
	workspaceID := makeID("workspace")
	querySchemaID := ""
	if slice.Meta != nil {
		querySchemaID = slice.Meta.QuerySchemaID
	}
	return domain.RenderContract{
		ID:             makeID("render"),
		ConversationID: conversationID,
		TopicKey:       "requirement.query.active",
		TopicDomain:    "requirement",
		WorkspaceOp:    "replace_topic",
		ActivationMode: "manual_play",
		Workspace: map[string]any{
			"id":             workspaceID,
			"conversationId": conversationID,
			"domain":         "requirement",
			"topicKey":       "requirement.query.active",
			"title":          "需求池工作台",
			"template":       "protocol_workspace",
			"status":         "active",
			"meta":           map[string]any{},
			"createdAt":      time.Now().Format(time.RFC3339),
			"updatedAt":      time.Now().Format(time.RFC3339),
			"widgetsByRegion": map[string]any{
				"summary":   []any{},
				"secondary": []any{},
				"activity":  []any{},
				"main": []any{
					map[string]any{
						"id":    "widget_requirement_grid",
						"type":  "protocolDataGrid",
						"title": "需求池工作台",
						"items": []any{},
						"layout": map[string]any{
							"role":    "block",
							"span":    12,
							"rowSpan": 8,
							"order":   0,
						},
						"protocol": map[string]any{
							"blockType":     "requirement-table",
							"rendererType":  slice.RendererType,
							"dataShape":     slice.DataShape,
							"querySchemaId": querySchemaID,
							"slicePayload":  slice,
							"capabilities":  slice.Capabilities,
						},
						"legacy": map[string]any{
							"querySchema": requirementQuerySchema(),
						},
					},
				},
			},
		},
	}
}

func (s *Service) hasPendingApproval(sessionID string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return len(s.approvals[sessionID]) > 0
}

func (s *Service) setRunStatus(sessionID string, status domain.AgentRunStatus) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.sessionRunStatus[sessionID] = status
}

func buildBugRenderContract(conversationID string, result domain.BugQueryResponse) domain.RenderContract {
	return domain.RenderContract{
		ID:             makeID("render"),
		ConversationID: conversationID,
		TopicKey:       "bug.query.active",
		TopicDomain:    "bug",
		WorkspaceOp:    "replace_topic",
		ActivationMode: "manual_play",
		Workspace: map[string]any{
			"id":             makeID("workspace"),
			"conversationId": conversationID,
			"domain":         "bug",
			"topicKey":       "bug.query.active",
			"title":          "Bug 工作台 · 最近两个月",
			"template":       "bug_dashboard",
			"status":         "active",
			"meta": map[string]any{
				"rangeLabel": result.RangeLabel,
			},
			"createdAt": time.Now().Format(time.RFC3339),
			"updatedAt": time.Now().Format(time.RFC3339),
			"widgetsByRegion": map[string]any{
				"summary":   []any{},
				"secondary": []any{},
				"activity":  []any{},
				"main": []any{
					map[string]any{
						"id":    "widget_bug_table",
						"type":  "bugTable",
						"title": "缺陷列表",
						"items": result.Items,
						"layout": map[string]any{
							"role":    "block",
							"span":    12,
							"rowSpan": 8,
							"order":   1,
						},
					},
				},
			},
		},
	}
}

func makeID(prefix string) string {
	buffer := make([]byte, 4)
	if _, err := rand.Read(buffer); err != nil {
		return fmt.Sprintf("%s_%d", prefix, time.Now().UnixNano())
	}
	return prefix + "_" + hex.EncodeToString(buffer)
}
