package service

import (
	"context"
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type stubRevenueRepository struct {
	snapshots []domain.RevenueSnapshotEntity
	projects  []domain.ProjectEntity
	users     []domain.UserEntity
}

func (s *stubRevenueRepository) ListRevenueSnapshots(context.Context) ([]domain.RevenueSnapshotEntity, error) {
	return s.snapshots, nil
}

func (s *stubRevenueRepository) ListProjects(context.Context) ([]domain.ProjectEntity, error) {
	return s.projects, nil
}

func (s *stubRevenueRepository) ListUsers(context.Context) ([]domain.UserEntity, error) {
	return s.users, nil
}

func TestQueryRevenueSummaryAndRelatedProjects(t *testing.T) {
	repo := &stubRevenueRepository{
		snapshots: []domain.RevenueSnapshotEntity{
			{
				ID:                "rev_1",
				OrgName:           "钱包科技",
				Month:             "2026-05",
				Revenue:           1090,
				Target:            1080,
				YoY:               0.11,
				RelatedProjectIDs: []string{"project_wallet_growth"},
			},
			{
				ID:                "rev_2",
				OrgName:           "钱包科技",
				Month:             "2026-06",
				Revenue:           1160,
				Target:            1100,
				YoY:               0.15,
				RelatedProjectIDs: []string{"project_wallet_growth", "project_wallet_risk"},
			},
		},
		projects: []domain.ProjectEntity{
			{ID: "project_wallet_growth", Name: "钱包增长项目", OwnerID: "u1", StartDate: "2026-01-01", EndDate: "2026-12-31", Status: "healthy"},
			{ID: "project_wallet_risk", Name: "钱包风控项目", OwnerID: "u2", StartDate: "2026-02-01", EndDate: "2026-11-30", Status: "risk"},
		},
		users: []domain.UserEntity{
			{ID: "u1", Name: "张三"},
			{ID: "u2", Name: "李四"},
		},
	}

	svc := NewRevenueService(repo)
	summary, err := svc.QueryRevenueSummary(context.Background(), "钱包科技")
	if err != nil {
		t.Fatalf("QueryRevenueSummary returned error: %v", err)
	}
	if summary.LatestRevenue != 1160 {
		t.Fatalf("expected latest revenue 1160, got %d", summary.LatestRevenue)
	}
	if len(summary.RelatedProjectIDs) != 2 {
		t.Fatalf("expected 2 related project ids, got %d", len(summary.RelatedProjectIDs))
	}

	rows, err := svc.QueryRelatedProjects(context.Background(), "钱包科技")
	if err != nil {
		t.Fatalf("QueryRelatedProjects returned error: %v", err)
	}
	if len(rows) != 2 {
		t.Fatalf("expected 2 related project rows, got %d", len(rows))
	}
	if rows[0].OwnerName == "" {
		t.Fatal("expected owner name to be filled")
	}
}
