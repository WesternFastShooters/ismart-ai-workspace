package repository

import (
	"context"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type RequirementRepository interface {
	ListRequirements(ctx context.Context) ([]domain.RequirementEntity, error)
	ListUsers(ctx context.Context) ([]domain.UserEntity, error)
	ListProjects(ctx context.Context) ([]domain.ProjectEntity, error)
}
