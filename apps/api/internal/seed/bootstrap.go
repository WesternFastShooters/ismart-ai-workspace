package seed

import (
	"context"
	"database/sql"
	"os"
	"path/filepath"

	sqlitestore "github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite"
)

type BootstrapConfig struct {
	TargetDBPath  string
	MigrationsDir string
}

func Bootstrap(ctx context.Context, cfg BootstrapConfig) error {
	if err := os.MkdirAll(filepath.Dir(cfg.TargetDBPath), 0o755); err != nil {
		return err
	}

	db, err := sqlitestore.Open(cfg.TargetDBPath)
	if err != nil {
		return err
	}
	defer db.Close()

	if err := sqlitestore.ApplyMigrations(ctx, db, cfg.MigrationsDir); err != nil {
		return err
	}

	return seedDemoData(ctx, db)
}

func seedDemoData(ctx context.Context, db *sql.DB) error {
	dataset, err := buildDemoDataset()
	if err != nil {
		return err
	}

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() {
		_ = tx.Rollback()
	}()

	resetStatements := []string{
		`DELETE FROM audit_log`,
		`DELETE FROM notification`,
		`DELETE FROM approval_step`,
		`DELETE FROM approval_instance`,
		`DELETE FROM workflow_instance`,
		`DELETE FROM workflow_definition`,
		`DELETE FROM comment`,
		`DELETE FROM attachment`,
		`DELETE FROM document_tag`,
		`DELETE FROM tag`,
		`DELETE FROM pmo_document`,
		`DELETE FROM weekly_report`,
		`DELETE FROM meeting_action`,
		`DELETE FROM meeting_minutes`,
		`DELETE FROM meeting`,
		`DELETE FROM revenue_project_link`,
		`DELETE FROM pmo_revenue_snapshot`,
		`DELETE FROM cost_actual`,
		`DELETE FROM budget_plan`,
		`DELETE FROM risk_response_action`,
		`DELETE FROM risk`,
		`DELETE FROM issue`,
		`DELETE FROM change_impact`,
		`DELETE FROM change_request`,
		`DELETE FROM requirement_relation`,
		`DELETE FROM timesheet`,
		`DELETE FROM resource_allocation`,
		`DELETE FROM task_dependency`,
		`DELETE FROM pmo_milestone`,
		`DELETE FROM pmo_task`,
		`DELETE FROM wbs_node`,
		`DELETE FROM pmo_requirement`,
		`DELETE FROM pmo_bug`,
		`DELETE FROM project_status_history`,
		`DELETE FROM project_phase`,
		`DELETE FROM project_member`,
		`DELETE FROM pmo_project`,
		`DELETE FROM program`,
		`DELETE FROM portfolio`,
		`DELETE FROM role_permission`,
		`DELETE FROM user_role`,
		`DELETE FROM permission`,
		`DELETE FROM role`,
		`DELETE FROM user_account`,
		`DELETE FROM department`,
		`DELETE FROM organization`,
	}

	for _, statement := range resetStatements {
		if _, err := tx.ExecContext(ctx, statement); err != nil {
			return err
		}
	}

	if err := dataset.insertOrganizations(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertDepartments(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertUsers(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertRolesAndPermissions(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertPortfolios(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertProjects(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertBugs(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertRequirements(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertTasks(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertMilestones(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertRevenueSnapshots(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertKnowledgeDocs(ctx, tx); err != nil {
		return err
	}
	if err := dataset.insertGovernanceData(ctx, tx); err != nil {
		return err
	}

	return tx.Commit()
}
