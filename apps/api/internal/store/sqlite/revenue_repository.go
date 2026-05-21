package sqlite

import (
	"context"
	"database/sql"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite/sqlcgen"
)

type RevenueRepository struct {
	queries *sqlcgen.Queries
}

func NewRevenueRepository(db *sql.DB) *RevenueRepository {
	return &RevenueRepository{queries: sqlcgen.New(db)}
}

func (r *RevenueRepository) ListRevenueSnapshots(ctx context.Context) ([]domain.RevenueSnapshotEntity, error) {
	rows, err := r.queries.ListRevenueSnapshots(ctx)
	if err != nil {
		return nil, err
	}
	return mapRevenueSnapshots(rows), nil
}

func (r *RevenueRepository) ListProjects(ctx context.Context) ([]domain.ProjectEntity, error) {
	rows, err := r.queries.ListProjects(ctx)
	if err != nil {
		return nil, err
	}
	return mapProjects(rows), nil
}

func (r *RevenueRepository) ListUsers(ctx context.Context) ([]domain.UserEntity, error) {
	rows, err := r.queries.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	return mapUsers(rows), nil
}
