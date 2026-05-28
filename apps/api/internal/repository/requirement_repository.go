package repository

import (
	"context"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type RequirementRepository interface {
	ListRequirements(ctx context.Context) ([]domain.RequirementEntity, error)
	ListUsers(ctx context.Context) ([]domain.UserEntity, error)
	ListProjects(ctx context.Context) ([]domain.ProjectEntity, error)
	ListRequirementRecords(ctx context.Context) ([]domain.RequirementRecord, error)
	GetRequirementRecord(ctx context.Context, requirementID string) (*domain.RequirementRecord, error)
	UpdateRequirementFields(ctx context.Context, input domain.RequirementUpdateFieldsInput) (*domain.RequirementRecord, error)
	CanWriteRequirement(ctx context.Context, actorID, requirementID string) (bool, error)
	ActorExists(ctx context.Context, actorID string) (bool, error)
}
