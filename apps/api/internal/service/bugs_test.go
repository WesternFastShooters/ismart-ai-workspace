package service

import (
	"context"
	"testing"
	"time"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type stubBugRepository struct {
	bugs       []domain.BugEntity
	users      []domain.UserEntity
	createdBug domain.BugEntity
}

func (s *stubBugRepository) ListBugs(context.Context) ([]domain.BugEntity, error) {
	return s.bugs, nil
}

func (s *stubBugRepository) ListUsers(context.Context) ([]domain.UserEntity, error) {
	return s.users, nil
}

func (s *stubBugRepository) FindUserByName(_ context.Context, name string) (*domain.UserEntity, error) {
	for _, user := range s.users {
		if user.Name == name {
			copy := user
			return &copy, nil
		}
	}
	return nil, nil
}

func (s *stubBugRepository) FindFirstUser(context.Context) (*domain.UserEntity, error) {
	if len(s.users) == 0 {
		return nil, nil
	}
	copy := s.users[0]
	return &copy, nil
}

func (s *stubBugRepository) CreateBug(_ context.Context, bug domain.BugEntity) (domain.BugEntity, error) {
	s.createdBug = bug
	return bug, nil
}

func TestQueryBugsFiltersByMonthRange(t *testing.T) {
	repo := &stubBugRepository{
		bugs: []domain.BugEntity{
			{ID: "bug_1", Title: "May bug", Severity: "high", Status: "open", AssigneeID: "u1", CreatedAt: "2026-05-10"},
			{ID: "bug_2", Title: "June bug", Severity: "medium", Status: "closed", AssigneeID: "u1", CreatedAt: "2026-06-10"},
			{ID: "bug_3", Title: "April bug", Severity: "low", Status: "open", AssigneeID: "u1", CreatedAt: "2026-04-30"},
		},
		users: []domain.UserEntity{{ID: "u1", Name: "张三"}},
	}

	svc := NewBugService(repo)
	result, err := svc.QueryBugs(context.Background(), "展示 5 月到 6 月的 bug 列表")
	if err != nil {
		t.Fatalf("QueryBugs returned error: %v", err)
	}

	if result.RangeLabel != "2026年5月-6月" {
		t.Fatalf("expected range label 2026年5月-6月, got %s", result.RangeLabel)
	}
	if result.Total != 2 {
		t.Fatalf("expected 2 bugs, got %d", result.Total)
	}
	if result.HighCount != 1 {
		t.Fatalf("expected 1 high bug, got %d", result.HighCount)
	}
	if result.OpenCount != 1 {
		t.Fatalf("expected 1 open bug, got %d", result.OpenCount)
	}
}

func TestCreateBugUsesRequestedAssignee(t *testing.T) {
	repo := &stubBugRepository{
		users: []domain.UserEntity{{ID: "u1", Name: "张三"}},
	}
	svc := NewBugService(repo)
	svc.now = func() time.Time {
		return time.Date(2026, 6, 28, 10, 0, 0, 0, time.UTC)
	}

	result, err := svc.CreateBug(context.Background(), domain.CreateBugRequest{
		Title:        "支付页异常",
		Severity:     "high",
		AssigneeName: "张三",
	})
	if err != nil {
		t.Fatalf("CreateBug returned error: %v", err)
	}

	if result.Item.AssigneeName != "张三" {
		t.Fatalf("expected assignee 张三, got %s", result.Item.AssigneeName)
	}
	if result.Bug.ProjectID != "project_wallet_growth" {
		t.Fatalf("expected default project project_wallet_growth, got %s", result.Bug.ProjectID)
	}
	if repo.createdBug.ID == "" {
		t.Fatal("expected created bug id to be generated")
	}
}
