package sqlite

import (
	"context"
	"database/sql"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite/sqlcgen"
)

type PortfolioRepository struct {
	db      *sql.DB
	queries *sqlcgen.Queries
}

func NewPortfolioRepository(db *sql.DB) *PortfolioRepository {
	return &PortfolioRepository{
		db:      db,
		queries: sqlcgen.New(db),
	}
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

func (r *PortfolioRepository) ListRisks(ctx context.Context) ([]domain.RiskEntity, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id, project_id, owner_id, title, category, probability, impact, level, status, COALESCE(due_date, '')
		FROM risk
		WHERE deleted_at IS NULL
		ORDER BY due_date ASC, id ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]domain.RiskEntity, 0)
	for rows.Next() {
		var item domain.RiskEntity
		if err := rows.Scan(
			&item.ID,
			&item.ProjectID,
			&item.OwnerID,
			&item.Title,
			&item.Category,
			&item.Probability,
			&item.Impact,
			&item.Level,
			&item.Status,
			&item.DueDate,
		); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

func (r *PortfolioRepository) ListIssues(ctx context.Context) ([]domain.IssueEntity, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id, project_id, owner_id, title, COALESCE(description, ''), severity, status, identified_at, COALESCE(root_cause, '')
		FROM issue
		WHERE deleted_at IS NULL
		ORDER BY identified_at DESC, id ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]domain.IssueEntity, 0)
	for rows.Next() {
		var item domain.IssueEntity
		if err := rows.Scan(
			&item.ID,
			&item.ProjectID,
			&item.OwnerID,
			&item.Title,
			&item.Description,
			&item.Severity,
			&item.Status,
			&item.IdentifiedAt,
			&item.RootCause,
		); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}
