package service

import (
	"context"
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type stubRequirementRepository struct {
	requirements []domain.RequirementEntity
	records      []domain.RequirementRecord
	users        []domain.UserEntity
	projects     []domain.ProjectEntity
}

func (s *stubRequirementRepository) ListRequirements(context.Context) ([]domain.RequirementEntity, error) {
	return s.requirements, nil
}

func (s *stubRequirementRepository) ListUsers(context.Context) ([]domain.UserEntity, error) {
	return s.users, nil
}

func (s *stubRequirementRepository) ListProjects(context.Context) ([]domain.ProjectEntity, error) {
	return s.projects, nil
}

func (s *stubRequirementRepository) ListRequirementRecords(context.Context) ([]domain.RequirementRecord, error) {
	return s.records, nil
}

func (s *stubRequirementRepository) GetRequirementRecord(context.Context, string) (*domain.RequirementRecord, error) {
	return nil, nil
}

func (s *stubRequirementRepository) UpdateRequirementFields(context.Context, domain.RequirementUpdateFieldsInput) (*domain.RequirementRecord, error) {
	return nil, nil
}

func (s *stubRequirementRepository) CanWriteRequirement(context.Context, string, string) (bool, error) {
	return true, nil
}

func (s *stubRequirementRepository) ActorExists(context.Context, string) (bool, error) {
	return true, nil
}

func TestQueryRequirementsBuildsAllViewShapes(t *testing.T) {
	repo := &stubRequirementRepository{
		records: []domain.RequirementRecord{
			{
				ID:               "req_root",
				Title:            "需求池治理",
				Priority:         "P0",
				Status:           "in_progress",
				OwnerID:          "u1",
				OwnerDisplayName: "张三",
				ProjectID:        "p1",
				ProjectName:      "钱包需求池治理",
				PlannedStartDate: "2026-05-01",
				PlannedEndDate:   "2026-05-21",
				Progress:         60,
			},
			{
				ID:               "req_child",
				Title:            "需求池审批链补齐",
				Priority:         "P1",
				Status:           "review",
				OwnerID:          "u1",
				OwnerDisplayName: "张三",
				ProjectID:        "p1",
				ProjectName:      "钱包需求池治理",
				PlannedStartDate: "2026-05-05",
				PlannedEndDate:   "2026-05-18",
				Progress:         90,
				ParentID:         "req_root",
			},
		},
	}

	svc := NewRequirementService(repo)
	result, err := svc.QueryRequirements(context.Background())
	if err != nil {
		t.Fatalf("QueryRequirements returned error: %v", err)
	}

	if len(result.Items) != 2 {
		t.Fatalf("expected 2 table items, got %d", len(result.Items))
	}
	if len(result.GanttItems) != 2 {
		t.Fatalf("expected 2 gantt items, got %d", len(result.GanttItems))
	}
	if len(result.TreeItems) != 1 {
		t.Fatalf("expected 1 root tree item, got %d", len(result.TreeItems))
	}
	if len(result.TreeItems[0].Children) != 1 {
		t.Fatalf("expected 1 child node, got %d", len(result.TreeItems[0].Children))
	}
	if len(result.ChartItems) != 4 {
		t.Fatalf("expected 4 chart buckets, got %d", len(result.ChartItems))
	}
}
