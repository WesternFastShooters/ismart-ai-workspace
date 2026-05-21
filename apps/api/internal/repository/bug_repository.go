package repository

import (
	"context"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type BugRepository interface {
	ListBugs(ctx context.Context) ([]domain.BugEntity, error)
	ListUsers(ctx context.Context) ([]domain.UserEntity, error)
	FindUserByName(ctx context.Context, name string) (*domain.UserEntity, error)
	FindFirstUser(ctx context.Context) (*domain.UserEntity, error)
	CreateBug(ctx context.Context, bug domain.BugEntity) (domain.BugEntity, error)
}
