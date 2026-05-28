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

	assertCountAtLeast(t, db, "user_account", 120)
	assertCountAtLeast(t, db, "pmo_project", 100)
	assertCountAtLeast(t, db, "pmo_bug", 120)
	assertCountAtLeast(t, db, "pmo_requirement", 120)
	assertCountAtLeast(t, db, "pmo_task", 120)
	assertCountAtLeast(t, db, "pmo_milestone", 120)
	assertCountAtLeast(t, db, "pmo_revenue_snapshot", 120)
	assertCountAtLeast(t, db, "pmo_document", 120)
	assertCountAtLeast(t, db, "project_member", 100)

	assertExists(t, db, `SELECT COUNT(1) FROM user_account WHERE id = 'user_zhangsan' AND display_name = '张三' AND username = 'user_zhangsan'`)
	assertExists(t, db, `SELECT COUNT(1) FROM pmo_project WHERE id = 'project_wallet_growth' AND organization_id = 'org_wallet'`)
	assertExists(t, db, `SELECT COUNT(1) FROM pmo_document WHERE id = 'doc_career_1'`)
	assertExists(t, db, `SELECT COUNT(1) FROM pmo_revenue_snapshot rs JOIN organization org ON org.id = rs.organization_id WHERE org.name = '钱包科技'`)
	assertExists(t, db, `SELECT COUNT(1) FROM User WHERE id = 'user_zhangsan' AND name = '张三'`)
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
