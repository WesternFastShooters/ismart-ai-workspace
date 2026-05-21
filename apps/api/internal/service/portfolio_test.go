package service

import (
	"context"
	"testing"
	"time"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type stubPortfolioRepository struct {
	projects     []domain.ProjectEntity
	users        []domain.UserEntity
	bugs         []domain.BugEntity
	requirements []domain.RequirementEntity
	tasks        []domain.TaskEntity
	milestones   []domain.MilestoneEntity
}

func (s *stubPortfolioRepository) ListProjects(context.Context) ([]domain.ProjectEntity, error) {
	return s.projects, nil
}

func (s *stubPortfolioRepository) ListUsers(context.Context) ([]domain.UserEntity, error) {
	return s.users, nil
}

func (s *stubPortfolioRepository) ListBugs(context.Context) ([]domain.BugEntity, error) {
	return s.bugs, nil
}

func (s *stubPortfolioRepository) ListRequirements(context.Context) ([]domain.RequirementEntity, error) {
	return s.requirements, nil
}

func (s *stubPortfolioRepository) ListTasks(context.Context) ([]domain.TaskEntity, error) {
	return s.tasks, nil
}

func (s *stubPortfolioRepository) ListMilestones(context.Context) ([]domain.MilestoneEntity, error) {
	return s.milestones, nil
}

func TestPortfolioQueriesShapeDashboardAndLists(t *testing.T) {
	repo := &stubPortfolioRepository{
		projects:     []domain.ProjectEntity{{ID: "p1", OrgName: "钱包科技", Name: "钱包增长项目", OwnerID: "u1", StartDate: "2026-01-01", EndDate: "2026-12-31", Status: "healthy"}},
		users:        []domain.UserEntity{{ID: "u1", Name: "张三"}},
		bugs:         []domain.BugEntity{{ID: "b1", ProjectID: "p1", Severity: "high", Status: "open"}},
		requirements: []domain.RequirementEntity{{ID: "r1", ProjectID: "p1"}},
		tasks:        []domain.TaskEntity{{ID: "t1", Title: "任务一", Status: "in_progress", Priority: "P1", AssigneeID: "u1", ProjectID: "p1", StartDate: "2026-05-01", DueDate: "2026-05-10", Progress: 60}},
		milestones:   []domain.MilestoneEntity{{ID: "m1", Title: "里程碑一", Description: "描述", Status: "at_risk", OwnerID: "u1", ProjectID: "p1", DueDate: "2026-05-15", Progress: 40, Order: 1}},
	}

	svc := NewPortfolioService(repo)
	svc.now = func() time.Time { return time.Date(2026, 5, 20, 0, 0, 0, 0, time.UTC) }

	tasks, err := svc.QueryTasks(context.Background())
	if err != nil {
		t.Fatalf("QueryTasks returned error: %v", err)
	}
	if len(tasks) != 1 || tasks[0].AssigneeName != "张三" {
		t.Fatalf("unexpected tasks payload: %+v", tasks)
	}

	milestones, err := svc.QueryMilestones(context.Background())
	if err != nil {
		t.Fatalf("QueryMilestones returned error: %v", err)
	}
	if len(milestones) != 1 || milestones[0].OwnerName != "张三" {
		t.Fatalf("unexpected milestones payload: %+v", milestones)
	}

	dashboard, err := svc.QueryProjectDashboard(context.Background())
	if err != nil {
		t.Fatalf("QueryProjectDashboard returned error: %v", err)
	}
	if len(dashboard.ProjectCards) != 1 {
		t.Fatalf("expected 1 project card, got %d", len(dashboard.ProjectCards))
	}
	if dashboard.SummaryCards[0].Value != "1" {
		t.Fatalf("expected first summary value 1, got %+v", dashboard.SummaryCards[0])
	}
}
