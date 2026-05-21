package sqlite

import (
	"context"
	"database/sql"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite/sqlcgen"
)

type BugRepository struct {
	queries *sqlcgen.Queries
}

func NewBugRepository(db *sql.DB) *BugRepository {
	return &BugRepository{queries: sqlcgen.New(db)}
}

func (r *BugRepository) ListBugs(ctx context.Context) ([]domain.BugEntity, error) {
	rows, err := r.queries.ListBugs(ctx)
	if err != nil {
		return nil, err
	}
	return mapBugs(rows), nil
}

func (r *BugRepository) ListUsers(ctx context.Context) ([]domain.UserEntity, error) {
	rows, err := r.queries.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	return mapUsers(rows), nil
}

func (r *BugRepository) FindUserByName(ctx context.Context, name string) (*domain.UserEntity, error) {
	user, err := r.queries.FindUserByName(ctx, name)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}
	item := mapUser(user)
	return &item, nil
}

func (r *BugRepository) FindFirstUser(ctx context.Context) (*domain.UserEntity, error) {
	user, err := r.queries.FindFirstUser(ctx)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}
	item := mapUser(user)
	return &item, nil
}

func (r *BugRepository) CreateBug(ctx context.Context, bug domain.BugEntity) (domain.BugEntity, error) {
	if err := r.queries.CreateBug(ctx, sqlcgen.CreateBugParams{
		ID:         bug.ID,
		Title:      bug.Title,
		Severity:   bug.Severity,
		Status:     bug.Status,
		Assigneeid: bug.AssigneeID,
		Projectid:  bug.ProjectID,
		Createdat:  bug.CreatedAt,
		Duedate:    bug.DueDate,
	}); err != nil {
		return domain.BugEntity{}, err
	}

	created, err := r.queries.GetBugByID(ctx, bug.ID)
	if err != nil {
		return domain.BugEntity{}, err
	}
	return mapBug(created), nil
}
