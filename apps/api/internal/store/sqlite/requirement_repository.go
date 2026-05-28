package sqlite

import (
	"context"
	"database/sql"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite/sqlcgen"
)

type RequirementRepository struct {
	db      *sql.DB
	queries *sqlcgen.Queries
}

func NewRequirementRepository(db *sql.DB) *RequirementRepository {
	return &RequirementRepository{db: db, queries: sqlcgen.New(db)}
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

func (r *RequirementRepository) ListRequirementRecords(ctx context.Context) ([]domain.RequirementRecord, error) {
	const query = `
SELECT
  req.id,
  req.title,
  req.priority,
  req.status,
  req.owner_id,
  owner.display_name,
  owner.email,
  req.project_id,
  project.name,
  req.planned_start_date,
  req.planned_end_date,
  req.progress,
  COALESCE(req.parent_requirement_id, ''),
  req.version
FROM pmo_requirement req
JOIN user_account owner ON owner.id = req.owner_id
JOIN pmo_project project ON project.id = req.project_id
WHERE req.deleted_at IS NULL
  AND owner.deleted_at IS NULL
  AND project.deleted_at IS NULL
ORDER BY req.planned_start_date ASC, req.id ASC`

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	records := make([]domain.RequirementRecord, 0)
	for rows.Next() {
		var item domain.RequirementRecord
		if err := rows.Scan(
			&item.ID,
			&item.Title,
			&item.Priority,
			&item.Status,
			&item.OwnerID,
			&item.OwnerDisplayName,
			&item.OwnerEmail,
			&item.ProjectID,
			&item.ProjectName,
			&item.PlannedStartDate,
			&item.PlannedEndDate,
			&item.Progress,
			&item.ParentID,
			&item.Version,
		); err != nil {
			return nil, err
		}
		records = append(records, item)
	}

	return records, rows.Err()
}

func (r *RequirementRepository) GetRequirementRecord(ctx context.Context, requirementID string) (*domain.RequirementRecord, error) {
	const query = `
SELECT
  req.id,
  req.title,
  req.priority,
  req.status,
  req.owner_id,
  owner.display_name,
  owner.email,
  req.project_id,
  project.name,
  req.planned_start_date,
  req.planned_end_date,
  req.progress,
  COALESCE(req.parent_requirement_id, ''),
  req.version
FROM pmo_requirement req
JOIN user_account owner ON owner.id = req.owner_id
JOIN pmo_project project ON project.id = req.project_id
WHERE req.deleted_at IS NULL
  AND owner.deleted_at IS NULL
  AND project.deleted_at IS NULL
  AND req.id = ?`

	var item domain.RequirementRecord
	err := r.db.QueryRowContext(ctx, query, requirementID).Scan(
		&item.ID,
		&item.Title,
		&item.Priority,
		&item.Status,
		&item.OwnerID,
		&item.OwnerDisplayName,
		&item.OwnerEmail,
		&item.ProjectID,
		&item.ProjectName,
		&item.PlannedStartDate,
		&item.PlannedEndDate,
		&item.Progress,
		&item.ParentID,
		&item.Version,
	)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}
	return &item, nil
}

func (r *RequirementRepository) UpdateRequirementFields(ctx context.Context, input domain.RequirementUpdateFieldsInput) (*domain.RequirementRecord, error) {
	current, err := r.GetRequirementRecord(ctx, input.ID)
	if err != nil {
		return nil, err
	}
	if current == nil {
		return nil, sql.ErrNoRows
	}
	if current.Version != input.TargetVersion {
		return nil, sql.ErrNoRows
	}

	title := current.Title
	if input.Title != nil {
		title = *input.Title
	}
	priority := current.Priority
	if input.Priority != nil {
		priority = *input.Priority
	}
	status := current.Status
	if input.Status != nil {
		status = *input.Status
	}
	plannedStartDate := current.PlannedStartDate
	if input.PlannedStartDate != nil {
		plannedStartDate = *input.PlannedStartDate
	}
	plannedEndDate := current.PlannedEndDate
	if input.PlannedEndDate != nil {
		plannedEndDate = *input.PlannedEndDate
	}
	progress := current.Progress
	if input.Progress != nil {
		progress = *input.Progress
	}
	ownerID := current.OwnerID
	if input.OwnerID != nil {
		ownerID = *input.OwnerID
	}

	const statement = `
UPDATE pmo_requirement
SET title = ?,
    priority = ?,
    status = ?,
    planned_start_date = ?,
    planned_end_date = ?,
    progress = ?,
    owner_id = ?,
    updated_by = ?,
    updated_at = CURRENT_TIMESTAMP,
    version = version + 1
WHERE id = ?
  AND version = ?`
	result, err := r.db.ExecContext(
		ctx,
		statement,
		title,
		priority,
		status,
		plannedStartDate,
		plannedEndDate,
		progress,
		ownerID,
		input.ActorID,
		input.ID,
		input.TargetVersion,
	)
	if err != nil {
		return nil, err
	}
	affected, err := result.RowsAffected()
	if err != nil {
		return nil, err
	}
	if affected == 0 {
		return nil, sql.ErrNoRows
	}

	if _, err := r.db.ExecContext(
		ctx,
		`INSERT INTO audit_log (id, actor_id, entity_type, entity_id, action, before_value, after_value, trace_id)
		 VALUES ('audit_' || lower(hex(randomblob(8))), ?, 'requirement', ?, 'update_fields', ?, ?, 'trace_' || lower(hex(randomblob(8))))`,
		input.ActorID,
		input.ID,
		current.Title,
		title,
	); err != nil {
		return nil, err
	}

	return r.GetRequirementRecord(ctx, input.ID)
}

func (r *RequirementRepository) CanWriteRequirement(ctx context.Context, actorID, requirementID string) (bool, error) {
	const query = `
SELECT COUNT(1)
FROM pmo_requirement req
LEFT JOIN project_member pm
  ON pm.project_id = req.project_id
 AND pm.user_id = ?
 AND pm.deleted_at IS NULL
LEFT JOIN user_role ur
  ON ur.user_id = ?
 AND ur.deleted_at IS NULL
LEFT JOIN role_permission rp
  ON rp.role_id = ur.role_id
 AND rp.deleted_at IS NULL
LEFT JOIN permission perm
  ON perm.id = rp.permission_id
 AND perm.deleted_at IS NULL
WHERE req.id = ?
  AND req.deleted_at IS NULL
  AND (
    pm.id IS NOT NULL
    OR perm.code IN ('project.write', 'requirement.write', 'admin')
  )`

	var count int
	if err := r.db.QueryRowContext(ctx, query, actorID, actorID, requirementID).Scan(&count); err != nil {
		return false, err
	}
	return count > 0, nil
}

func (r *RequirementRepository) ActorExists(ctx context.Context, actorID string) (bool, error) {
	var count int
	if err := r.db.QueryRowContext(
		ctx,
		`SELECT COUNT(1) FROM user_account WHERE id = ? AND deleted_at IS NULL`,
		actorID,
	).Scan(&count); err != nil {
		return false, err
	}
	return count > 0, nil
}
