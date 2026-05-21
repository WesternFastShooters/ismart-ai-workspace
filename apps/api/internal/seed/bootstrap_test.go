package seed

import (
	"context"
	"database/sql"
	"path/filepath"
	"testing"

	sqlitestore "github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite"
)

func TestBootstrapBuildsDeterministicDemoDataset(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "seeded.db")

	if err := Bootstrap(context.Background(), BootstrapConfig{
		TargetDBPath:  dbPath,
		MigrationsDir: filepath.Join("..", "..", "migrations"),
	}); err != nil {
		t.Fatalf("bootstrap db: %v", err)
	}

	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer db.Close()

	assertCountAtLeast(t, db, "User", 120)
	assertCountAtLeast(t, db, "Project", 100)
	assertCountAtLeast(t, db, "Bug", 120)
	assertCountAtLeast(t, db, "Requirement", 120)
	assertCountAtLeast(t, db, "Task", 120)
	assertCountAtLeast(t, db, "Milestone", 120)
	assertCountAtLeast(t, db, "RevenueSnapshot", 120)
	assertCountAtLeast(t, db, "KnowledgeDoc", 120)

	assertExists(t, db, `SELECT COUNT(1) FROM User WHERE id = 'user_zhangsan' AND name = '张三'`)
	assertExists(t, db, `SELECT COUNT(1) FROM Project WHERE id = 'project_wallet_growth' AND orgName = '钱包科技'`)
	assertExists(t, db, `SELECT COUNT(1) FROM KnowledgeDoc WHERE id = 'doc_career_1'`)
	assertExists(t, db, `SELECT COUNT(1) FROM RevenueSnapshot WHERE orgName = '钱包科技'`)
}

func assertCountAtLeast(t *testing.T, db *sql.DB, table string, expected int) {
	t.Helper()

	var count int
	query := `SELECT COUNT(1) FROM ` + table
	if err := db.QueryRowContext(context.Background(), query).Scan(&count); err != nil {
		t.Fatalf("count %s: %v", table, err)
	}
	if count < expected {
		t.Fatalf("expected at least %d rows in %s, got %d", expected, table, count)
	}
}

func assertExists(t *testing.T, db *sql.DB, query string) {
	t.Helper()

	var count int
	if err := db.QueryRowContext(context.Background(), query).Scan(&count); err != nil {
		t.Fatalf("query %q: %v", query, err)
	}
	if count < 1 {
		t.Fatalf("expected query %q to return at least one row", query)
	}
}
