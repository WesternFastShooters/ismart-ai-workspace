package repository

import (
	"context"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type RevenueRepository interface {
	ListRevenueSnapshots(ctx context.Context) ([]domain.RevenueSnapshotEntity, error)
	ListProjects(ctx context.Context) ([]domain.ProjectEntity, error)
	ListUsers(ctx context.Context) ([]domain.UserEntity, error)
}
