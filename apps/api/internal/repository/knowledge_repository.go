package repository

import (
	"context"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

type KnowledgeRepository interface {
	ListKnowledgeDocs(ctx context.Context) ([]domain.KnowledgeDocEntity, error)
}
