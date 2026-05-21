package sqlite

import (
	"context"
	"database/sql"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite/sqlcgen"
)

type KnowledgeRepository struct {
	queries *sqlcgen.Queries
}

func NewKnowledgeRepository(db *sql.DB) *KnowledgeRepository {
	return &KnowledgeRepository{queries: sqlcgen.New(db)}
}

func (r *KnowledgeRepository) ListKnowledgeDocs(ctx context.Context) ([]domain.KnowledgeDocEntity, error) {
	rows, err := r.queries.ListKnowledgeDocs(ctx)
	if err != nil {
		return nil, err
	}
	return mapKnowledgeDocs(rows), nil
}
