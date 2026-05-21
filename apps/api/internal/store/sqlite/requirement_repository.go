package sqlite

import (
	"context"
	"database/sql"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite/sqlcgen"
)

type RequirementRepository struct {
	queries *sqlcgen.Queries
}

func NewRequirementRepository(db *sql.DB) *RequirementRepository {
	return &RequirementRepository{queries: sqlcgen.New(db)}
}

func (r *RequirementRepository) ListRequirements(ctx context.Context) ([]domain.RequirementEntity, error) {
	rows, err := r.queries.ListRequirements(ctx)
	if err != nil {
		return nil, err
	}
	return mapRequirements(rows), nil
}

func (r *RequirementRepository) ListUsers(ctx context.Context) ([]domain.UserEntity, error) {
	rows, err := r.queries.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	return mapUsers(rows), nil
}

func (r *RequirementRepository) ListProjects(ctx context.Context) ([]domain.ProjectEntity, error) {
	rows, err := r.queries.ListProjects(ctx)
	if err != nil {
		return nil, err
	}
	return mapProjects(rows), nil
}
