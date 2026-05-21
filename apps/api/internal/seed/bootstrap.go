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
		`DELETE FROM KnowledgeDoc`,
		`DELETE FROM RevenueSnapshot`,
		`DELETE FROM Milestone`,
		`DELETE FROM Task`,
		`DELETE FROM Requirement`,
		`DELETE FROM Bug`,
		`DELETE FROM Project`,
		`DELETE FROM User`,
	}

	for _, statement := range resetStatements {
		if _, err := tx.ExecContext(ctx, statement); err != nil {
			return err
		}
	}

	if err := dataset.insertUsers(ctx, tx); err != nil {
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

	return tx.Commit()
}
