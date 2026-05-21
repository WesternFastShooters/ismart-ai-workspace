package service

import (
	"context"
	"strings"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/repository"
)

type RevenueService struct {
	repo repository.RevenueRepository
}

func NewRevenueService(repo repository.RevenueRepository) *RevenueService {
	return &RevenueService{repo: repo}
}

func (s *RevenueService) QueryRevenueSummary(ctx context.Context, orgName string) (domain.RevenueSummaryResponse, error) {
	snapshots, err := s.repo.ListRevenueSnapshots(ctx)
	if err != nil {
		return domain.RevenueSummaryResponse{}, err
	}

	filtered := make([]domain.RevenueSnapshotEntity, 0)
	for _, snapshot := range snapshots {
		if strings.Contains(snapshot.OrgName, orgName) {
			filtered = append(filtered, snapshot)
		}
	}

	points := make([]domain.RevenuePoint, 0, len(filtered))
	for _, item := range filtered {
		points = append(points, domain.RevenuePoint{
			Month:   item.Month,
			Revenue: item.Revenue,
			Target:  item.Target,
		})
	}

	var latest *domain.RevenueSnapshotEntity
	if len(filtered) > 0 {
		latest = &filtered[len(filtered)-1]
	}

	response := domain.RevenueSummaryResponse{
		OrgName: orgName,
		Points:  points,
	}
	if latest != nil {
		response.LatestRevenue = latest.Revenue
		response.LatestTarget = latest.Target
		response.YoY = latest.YoY
		response.RelatedProjectIDs = latest.RelatedProjectIDs
	}

	return response, nil
}

func (s *RevenueService) QueryRelatedProjects(ctx context.Context, orgName string) ([]domain.RelatedProjectRow, error) {
	summary, err := s.QueryRevenueSummary(ctx, orgName)
	if err != nil {
		return nil, err
	}
	projects, err := s.repo.ListProjects(ctx)
	if err != nil {
		return nil, err
	}
	users, err := s.repo.ListUsers(ctx)
	if err != nil {
		return nil, err
	}

	projectMap := make(map[string]domain.ProjectEntity, len(projects))
	for _, project := range projects {
		projectMap[project.ID] = project
	}
	userMap := make(map[string]domain.UserEntity, len(users))
	for _, user := range users {
		userMap[user.ID] = user
	}

	rows := make([]domain.RelatedProjectRow, 0, len(summary.RelatedProjectIDs))
	for _, projectID := range summary.RelatedProjectIDs {
		project, ok := projectMap[projectID]
		if !ok {
			continue
		}
		ownerName := "未知"
		if user, ok := userMap[project.OwnerID]; ok {
			ownerName = user.Name
		}
		rows = append(rows, domain.RelatedProjectRow{
			ID:          project.ID,
			OwnerName:   ownerName,
			ProjectName: project.Name,
			ProjectTime: project.StartDate + " ~ " + project.EndDate,
			Status:      project.Status,
		})
	}

	return rows, nil
}
