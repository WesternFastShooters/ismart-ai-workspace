package delta

import (
	"context"
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/service"
)

type stubRequirementRepository struct {
	record domain.RequirementRecord
}

func (s *stubRequirementRepository) ListRequirements(context.Context) ([]domain.RequirementEntity, error) {
	return nil, nil
}

func (s *stubRequirementRepository) ListUsers(context.Context) ([]domain.UserEntity, error) {
	return nil, nil
}

func (s *stubRequirementRepository) ListProjects(context.Context) ([]domain.ProjectEntity, error) {
	return nil, nil
}

func (s *stubRequirementRepository) ListRequirementRecords(context.Context) ([]domain.RequirementRecord, error) {
	return []domain.RequirementRecord{s.record}, nil
}

func (s *stubRequirementRepository) GetRequirementRecord(context.Context, string) (*domain.RequirementRecord, error) {
	record := s.record
	return &record, nil
}

func (s *stubRequirementRepository) UpdateRequirementFields(_ context.Context, input domain.RequirementUpdateFieldsInput) (*domain.RequirementRecord, error) {
	if input.TargetVersion != s.record.Version {
		return nil, nil
	}
	if input.Title != nil {
		s.record.Title = *input.Title
	}
	if input.Status != nil {
		s.record.Status = *input.Status
	}
	if input.Progress != nil {
		s.record.Progress = *input.Progress
	}
	if input.OwnerID != nil {
		s.record.OwnerID = *input.OwnerID
	}
	s.record.Version++
	record := s.record
	return &record, nil
}

func (s *stubRequirementRepository) CanWriteRequirement(context.Context, string, string) (bool, error) {
	return true, nil
}

func (s *stubRequirementRepository) ActorExists(context.Context, string) (bool, error) {
	return true, nil
}

func makePreviewRequest() domain.MutationPreviewRequest {
	return domain.MutationPreviewRequest{
		Delta: domain.MutationDelta{
			DeltaType: "update_fields",
			Entity:    "requirement",
			Target: domain.MutationDeltaTarget{
				IDs: []string{"req_1"},
			},
			Changes: map[string]any{
				"status":   "done",
				"progress": 100,
			},
			Concurrency: &domain.MutationDeltaConcurrency{
				TargetVersions: map[string]int{"req_1": 3},
				Policy:         "reject_on_conflict",
			},
			Context: domain.MutationDeltaContext{
				Topic:         "requirement",
				RendererType:  "data-grid/v1",
				DataShape:     "requirement-records",
				WidgetID:      "widget_requirement_table",
				WorkspaceID:   "workspace_req_1",
				QuerySchemaID: "qs_requirement",
			},
		},
	}
}

func TestServicePreviewAndExecuteUsesPreviewTokenAndIdempotency(t *testing.T) {
	repo := &stubRequirementRepository{
		record: domain.RequirementRecord{
			ID:      "req_1",
			Title:   "需求池治理",
			Status:  "in_progress",
			Version: 3,
			Progress: 60,
			OwnerID: "u1",
		},
	}
	svc := NewService(service.NewRequirementService(repo))
	previewRequest := makePreviewRequest()

	preview, err := svc.Preview(context.Background(), "u1", previewRequest)
	if err != nil {
		t.Fatalf("Preview returned error: %v", err)
	}
	if preview.PreviewToken == "" {
		t.Fatalf("expected preview token to be issued")
	}
	if preview.AffectedVersions["req_1"] != 3 {
		t.Fatalf("expected preview to preserve target version, got %v", preview.AffectedVersions)
	}

	result, err := svc.Execute(context.Background(), "u1", domain.MutationExecuteRequest{
		Delta:          previewRequest.Delta,
		PreviewToken:   preview.PreviewToken,
		IdempotencyKey: "idem_req_1_v3",
	})
	if err != nil {
		t.Fatalf("Execute returned error: %v", err)
	}
	if repo.record.Status != "done" || repo.record.Progress != 100 {
		t.Fatalf("expected execute to update record, got %+v", repo.record)
	}
	if result.RefreshPolicy.Mode != "requery" {
		t.Fatalf("expected requery refresh policy, got %+v", result.RefreshPolicy)
	}
	if result.RefreshPolicy.QuerySchemaID != "qs_requirement" {
		t.Fatalf("expected querySchemaId to be preserved, got %+v", result.RefreshPolicy)
	}
	if result.AffectedVersions["req_1"] != 4 {
		t.Fatalf("expected updated version 4, got %v", result.AffectedVersions)
	}

	again, err := svc.Execute(context.Background(), "u1", domain.MutationExecuteRequest{
		Delta:          previewRequest.Delta,
		PreviewToken:   "preview_consumed",
		IdempotencyKey: "idem_req_1_v3",
	})
	if err != nil {
		t.Fatalf("expected idempotent execute to replay result, got error: %v", err)
	}
	if again.AffectedVersions["req_1"] != result.AffectedVersions["req_1"] {
		t.Fatalf("expected idempotent replay to return original result, got %+v", again)
	}
}

func TestServiceExecuteRejectsPreviewActorMismatch(t *testing.T) {
	repo := &stubRequirementRepository{
		record: domain.RequirementRecord{
			ID:       "req_1",
			Title:    "需求池治理",
			Status:   "in_progress",
			Version:  3,
			Progress: 60,
			OwnerID:  "u1",
		},
	}
	svc := NewService(service.NewRequirementService(repo))
	previewRequest := makePreviewRequest()

	preview, err := svc.Preview(context.Background(), "u1", previewRequest)
	if err != nil {
		t.Fatalf("Preview returned error: %v", err)
	}

	_, err = svc.Execute(context.Background(), "u2", domain.MutationExecuteRequest{
		Delta:          previewRequest.Delta,
		PreviewToken:   preview.PreviewToken,
		IdempotencyKey: "idem_req_1_actor_mismatch",
	})
	if err == nil || err.Error() != "preview token actor mismatch" {
		t.Fatalf("expected actor mismatch error, got %v", err)
	}
}
