package agentgateway

import (
	"context"
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type stubBugService struct{}

func (stubBugService) QueryBugs(context.Context, string) (domain.BugQueryResponse, error) {
	return domain.BugQueryResponse{RangeLabel: "最近两个月"}, nil
}

func (stubBugService) CreateBug(context.Context, domain.CreateBugRequest) (domain.CreateBugResponse, error) {
	return domain.CreateBugResponse{
		Bug:  domain.BugEntity{ID: "bug_1", Title: "支付失败", Status: "open"},
		Item: domain.BugTableItem{ID: "bug_1", Title: "支付失败", Status: "open", AssigneeName: "张三"},
	}, nil
}

type stubWorkbenchService struct{}

func (stubWorkbenchService) Query(context.Context, domain.QuerySchema) (domain.SlicePayload, error) {
	return domain.SlicePayload{
		RendererType: "data-grid/v1",
		DataShape:    "requirement-records",
		Schema:       map[string]any{"columns": []any{}},
		Data:         map[string]any{"rows": []any{}},
		Capabilities: map[string]bool{"editable": true},
	}, nil
}

type stubRequirementService struct{}

func (stubRequirementService) QueryRequirementRecords(context.Context) ([]domain.RequirementRecord, error) {
	return []domain.RequirementRecord{
		{ID: "req_root", Title: "需求池治理", OwnerID: "u1", OwnerDisplayName: "张三", Version: 1},
	}, nil
}

func (stubRequirementService) GetRequirementRecord(context.Context, string) (*domain.RequirementRecord, error) {
	return &domain.RequirementRecord{ID: "req_root", Title: "需求池治理", OwnerID: "u1", OwnerDisplayName: "张三", Version: 1}, nil
}

func (stubRequirementService) PreviewRequirementUpdate(context.Context, string, domain.RequirementUpdateFieldsInput) (domain.CommandPreview, *domain.RequirementRecord, error) {
	return domain.CommandPreview{Summary: "preview"}, &domain.RequirementRecord{ID: "req_root", Title: "需求池治理", Version: 1}, nil
}

func (stubRequirementService) ExecuteRequirementUpdate(context.Context, string, domain.RequirementUpdateFieldsInput) (*domain.RequirementRecord, error) {
	return &domain.RequirementRecord{ID: "req_root", Title: "需求池治理", OwnerID: "u2", OwnerDisplayName: "李四", Version: 2}, nil
}

func (stubRequirementService) ListUsers(context.Context) ([]domain.UserEntity, error) {
	return []domain.UserEntity{
		{ID: "u1", Name: "张三", Title: "PMO"},
		{ID: "u2", Name: "李四", Title: "PMO"},
	}, nil
}

func TestResolveIntentRoutesSupportedAndUnsupportedInputs(t *testing.T) {
	service := New(stubBugService{}, stubRequirementService{}, stubWorkbenchService{})

	commandIntent, err := service.resolveIntent(domain.AgentRunSubmitRequest{
		Input: domain.AgentRunInput{
			Kind:      domain.AgentInputModeCommand,
			CommandID: "show-requirements",
		},
	})
	if err != nil || commandIntent.Type != "show_requirements" {
		t.Fatalf("expected show_requirements, got intent=%+v err=%v", commandIntent, err)
	}

	naturalIntent, err := service.resolveIntent(domain.AgentRunSubmitRequest{
		Input: domain.AgentRunInput{
			Kind: domain.AgentInputModeNaturalLanguage,
			Text: "请展示需求池",
		},
	})
	if err != nil || naturalIntent.Type != "show_requirements" {
		t.Fatalf("expected natural-language requirement intent, got intent=%+v err=%v", naturalIntent, err)
	}

	_, err = service.resolveIntent(domain.AgentRunSubmitRequest{
		Input: domain.AgentRunInput{
			Kind:      domain.AgentInputModeCommand,
			CommandID: "create-requirement",
		},
	})
	if err == nil {
		t.Fatalf("expected unsupported command to fail")
	}

	assignIntent, err := service.resolveIntent(domain.AgentRunSubmitRequest{
		Input: domain.AgentRunInput{
			Kind:      domain.AgentInputModeCommand,
			CommandID: "assign-requirement",
			RawArgs:   "req_root 李四",
		},
	})
	if err != nil || assignIntent.Type != "assign_requirement" || assignIntent.OwnerID != "u2" {
		t.Fatalf("expected assign_requirement intent, got intent=%+v err=%v", assignIntent, err)
	}
}

func TestStreamRunEnforcesSinglePendingApprovalPerSession(t *testing.T) {
	service := New(stubBugService{}, stubRequirementService{}, stubWorkbenchService{})
	request := domain.AgentRunSubmitRequest{
		ConversationID: "conversation_1",
		MessageID:      "msg_1",
		Input: domain.AgentRunInput{
			Kind:      domain.AgentInputModeCommand,
			CommandID: "create-bug",
			RawArgs:   "支付链路回归失败",
		},
	}

	firstEvents := []domain.AgentRunEvent{}
	if err := service.StreamRun(context.Background(), "session_1", request, func(event domain.AgentRunEvent) error {
		firstEvents = append(firstEvents, event)
		return nil
	}); err != nil {
		t.Fatalf("stream first run: %v", err)
	}

	secondEvents := []domain.AgentRunEvent{}
	if err := service.StreamRun(context.Background(), "session_1", request, func(event domain.AgentRunEvent) error {
		secondEvents = append(secondEvents, event)
		return nil
	}); err != nil {
		t.Fatalf("stream duplicate run: %v", err)
	}

	if firstEvents[len(firstEvents)-1].Status != domain.AgentRunStatusAwaitingApproval {
		t.Fatalf("expected first run to await approval, got %+v", firstEvents)
	}
	foundError := false
	for _, event := range secondEvents {
		if event.Type == "error" && event.Message != "" {
			foundError = true
		}
	}
	if !foundError {
		t.Fatalf("expected duplicate run to emit an error, got %+v", secondEvents)
	}
}

func TestBuildRequirementRenderContractHandlesMissingSliceMeta(t *testing.T) {
	renderContract := buildRequirementRenderContract("conversation_1", domain.SlicePayload{
		RendererType: "data-grid/v1",
		DataShape:    "requirement-records",
		Schema:       map[string]any{"columns": []any{}},
		Data:         map[string]any{"rows": []any{}},
		Capabilities: map[string]bool{"editable": true},
	})

	workspace := renderContract.Workspace
	mainWidgets := workspace["widgetsByRegion"].(map[string]any)["main"].([]any)
	firstWidget := mainWidgets[0].(map[string]any)
	protocol := firstWidget["protocol"].(map[string]any)
	if protocol["querySchemaId"] != "" {
		t.Fatalf("expected empty querySchemaId when slice meta is absent, got %v", protocol["querySchemaId"])
	}
}
