package service

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"strings"
	"time"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/repository"
)

type BugService struct {
	repo repository.BugRepository
	now  func() time.Time
}

func NewBugService(repo repository.BugRepository) *BugService {
	return &BugService{
		repo: repo,
		now:  time.Now,
	}
}

func (s *BugService) QueryBugs(ctx context.Context, input string) (domain.BugQueryResponse, error) {
	monthRange := formatMonthRange(input)
	bugs, err := s.repo.ListBugs(ctx)
	if err != nil {
		return domain.BugQueryResponse{}, err
	}
	users, err := s.repo.ListUsers(ctx)
	if err != nil {
		return domain.BugQueryResponse{}, err
	}

	userMap := make(map[string]domain.UserEntity, len(users))
	for _, user := range users {
		userMap[user.ID] = user
	}

	items := make([]domain.BugTableItem, 0)
	highCount := 0
	openCount := 0
	for _, bug := range bugs {
		if bug.CreatedAt < monthRange.Start || bug.CreatedAt > monthRange.End {
			continue
		}
		userName := "未知"
		if user, ok := userMap[bug.AssigneeID]; ok {
			userName = user.Name
		}
		item := domain.BugTableItem{
			ID:           bug.ID,
			Title:        bug.Title,
			Severity:     bug.Severity,
			AssigneeName: userName,
			CreatedAt:    bug.CreatedAt,
			Status:       bug.Status,
		}
		items = append(items, item)
		if item.Severity == "high" {
			highCount++
		}
		if item.Status != "closed" {
			openCount++
		}
	}

	return domain.BugQueryResponse{
		RangeLabel: monthRange.Label,
		Items:      items,
		Total:      len(items),
		HighCount:  highCount,
		OpenCount:  openCount,
	}, nil
}

func (s *BugService) CreateBug(ctx context.Context, payload domain.CreateBugRequest) (domain.CreateBugResponse, error) {
	assignee, err := s.repo.FindUserByName(ctx, strings.TrimSpace(payload.AssigneeName))
	if err != nil {
		return domain.CreateBugResponse{}, err
	}
	if assignee == nil {
		assignee, err = s.repo.FindFirstUser(ctx)
		if err != nil {
			return domain.CreateBugResponse{}, err
		}
	}
	if assignee == nil {
		return domain.CreateBugResponse{}, fmt.Errorf("no assignee user available")
	}

	createdAt := s.now().Format("2006-01-02")
	bug := domain.BugEntity{
		ID:         makeID("bug"),
		Title:      payload.Title,
		Severity:   payload.Severity,
		Status:     "open",
		AssigneeID: assignee.ID,
		ProjectID:  "project_wallet_growth",
		CreatedAt:  createdAt,
		DueDate:    s.now().Add(5 * 24 * time.Hour).Format("2006-01-02"),
	}

	created, err := s.repo.CreateBug(ctx, bug)
	if err != nil {
		return domain.CreateBugResponse{}, err
	}

	return domain.CreateBugResponse{
		Bug: created,
		Item: domain.BugTableItem{
			ID:           created.ID,
			Title:        created.Title,
			Severity:     created.Severity,
			AssigneeName: assignee.Name,
			CreatedAt:    created.CreatedAt,
			Status:       created.Status,
		},
	}, nil
}

type monthRange struct {
	Start string
	End   string
	Label string
}

func formatMonthRange(input string) monthRange {
	hasMay := strings.Contains(input, "5月") || strings.Contains(input, "5 月")
	hasJune := strings.Contains(input, "6月") || strings.Contains(input, "6 月")

	switch {
	case hasMay && hasJune:
		return monthRange{Start: "2026-05-01", End: "2026-06-30", Label: "2026年5月-6月"}
	case hasMay:
		return monthRange{Start: "2026-05-01", End: "2026-05-31", Label: "2026年5月"}
	case hasJune:
		return monthRange{Start: "2026-06-01", End: "2026-06-30", Label: "2026年6月"}
	default:
		return monthRange{Start: "2026-05-01", End: "2026-06-30", Label: "最近两个月"}
	}
}

func makeID(prefix string) string {
	buffer := make([]byte, 4)
	if _, err := rand.Read(buffer); err != nil {
		return fmt.Sprintf("%s_%d", prefix, time.Now().UnixNano())
	}
	return prefix + "_" + hex.EncodeToString(buffer)
}
