package repository

import (
	"context"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type PortfolioRepository interface {
	ListProjects(ctx context.Context) ([]domain.ProjectEntity, error)
	ListUsers(ctx context.Context) ([]domain.UserEntity, error)
	ListBugs(ctx context.Context) ([]domain.BugEntity, error)
	ListRequirements(ctx context.Context) ([]domain.RequirementEntity, error)
	ListTasks(ctx context.Context) ([]domain.TaskEntity, error)
	ListMilestones(ctx context.Context) ([]domain.MilestoneEntity, error)
	ListRisks(ctx context.Context) ([]domain.RiskEntity, error)
	ListIssues(ctx context.Context) ([]domain.IssueEntity, error)
}
