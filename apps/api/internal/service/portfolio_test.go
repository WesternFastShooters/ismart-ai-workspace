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
	risks        []domain.RiskEntity
	issues       []domain.IssueEntity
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

func (s *stubPortfolioRepository) ListRisks(context.Context) ([]domain.RiskEntity, error) {
	return s.risks, nil
}

func (s *stubPortfolioRepository) ListIssues(context.Context) ([]domain.IssueEntity, error) {
	return s.issues, nil
}

func TestPortfolioQueriesShapeDashboardAndLists(t *testing.T) {
	repo := &stubPortfolioRepository{
		projects:     []domain.ProjectEntity{{ID: "p1", OrgName: "钱包科技", Name: "钱包增长项目", OwnerID: "u1", StartDate: "2026-01-01", EndDate: "2026-12-31", Status: "healthy"}},
		users:        []domain.UserEntity{{ID: "u1", Name: "张三"}},
		bugs:         []domain.BugEntity{{ID: "b1", ProjectID: "p1", Severity: "high", Status: "open"}},
		requirements: []domain.RequirementEntity{{ID: "r1", ProjectID: "p1"}},
		tasks:        []domain.TaskEntity{{ID: "t1", Title: "任务一", Status: "in_progress", Priority: "P1", AssigneeID: "u1", ProjectID: "p1", StartDate: "2026-05-01", DueDate: "2026-05-10", Progress: 60}},
		milestones:   []domain.MilestoneEntity{{ID: "m1", Title: "里程碑一", Description: "描述", Status: "at_risk", OwnerID: "u1", ProjectID: "p1", DueDate: "2026-05-15", Progress: 40, Order: 1}},
		risks:        []domain.RiskEntity{{ID: "rk1", Title: "接口变更风险", Category: "integration", Level: "high", Status: "open", OwnerID: "u1", ProjectID: "p1", Probability: 80, Impact: 90, DueDate: "2026-05-12"}},
		issues:       []domain.IssueEntity{{ID: "is1", Title: "联调问题", Description: "描述", Severity: "high", Status: "open", OwnerID: "u1", ProjectID: "p1", IdentifiedAt: "2026-05-11", RootCause: "字段未对齐"}},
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

	risks, err := svc.QueryRisks(context.Background())
	if err != nil {
		t.Fatalf("QueryRisks returned error: %v", err)
	}
	if len(risks) != 1 || risks[0].OwnerName != "张三" || risks[0].ProjectName != "钱包增长项目" {
		t.Fatalf("unexpected risks payload: %+v", risks)
	}

	issues, err := svc.QueryIssues(context.Background())
	if err != nil {
		t.Fatalf("QueryIssues returned error: %v", err)
	}
	if len(issues) != 1 || issues[0].OwnerName != "张三" || issues[0].ProjectName != "钱包增长项目" {
		t.Fatalf("unexpected issues payload: %+v", issues)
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
