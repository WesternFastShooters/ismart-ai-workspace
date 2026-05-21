package sqlite

import (
	"context"
	"database/sql"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite/sqlcgen"
)

type PortfolioRepository struct {
	queries *sqlcgen.Queries
}

func NewPortfolioRepository(db *sql.DB) *PortfolioRepository {
	return &PortfolioRepository{queries: sqlcgen.New(db)}
}

func (r *PortfolioRepository) ListProjects(ctx context.Context) ([]domain.ProjectEntity, error) {
	rows, err := r.queries.ListProjects(ctx)
	if err != nil {
		return nil, err
	}
	return mapProjects(rows), nil
}

func (r *PortfolioRepository) ListUsers(ctx context.Context) ([]domain.UserEntity, error) {
	rows, err := r.queries.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	return mapUsers(rows), nil
}

func (r *PortfolioRepository) ListBugs(ctx context.Context) ([]domain.BugEntity, error) {
	rows, err := r.queries.ListBugs(ctx)
	if err != nil {
		return nil, err
	}
	return mapBugs(rows), nil
}

func (r *PortfolioRepository) ListRequirements(ctx context.Context) ([]domain.RequirementEntity, error) {
	rows, err := r.queries.ListRequirements(ctx)
	if err != nil {
		return nil, err
	}
	return mapRequirements(rows), nil
}

func (r *PortfolioRepository) ListTasks(ctx context.Context) ([]domain.TaskEntity, error) {
	rows, err := r.queries.ListTasks(ctx)
	if err != nil {
		return nil, err
	}
	return mapTasks(rows), nil
}

func (r *PortfolioRepository) ListMilestones(ctx context.Context) ([]domain.MilestoneEntity, error) {
	rows, err := r.queries.ListMilestones(ctx)
	if err != nil {
		return nil, err
	}
	return mapMilestones(rows), nil
}
