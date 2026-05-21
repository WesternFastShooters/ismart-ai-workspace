package sqlite

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite"
)

func Open(dbPath string) (*sql.DB, error) {
	resolved, err := resolveDBPath(dbPath)
	if err != nil {
		return nil, err
	}

	db, err := sql.Open("sqlite", resolved)
	if err != nil {
		return nil, err
	}

	if err := db.PingContext(context.Background()); err != nil {
		_ = db.Close()
		return nil, err
	}

	return db, nil
}

func resolveDBPath(dbPath string) (string, error) {
	if dbPath == "" {
		return "", fmt.Errorf("db path is empty")
	}
	if filepath.IsAbs(dbPath) || dbPath == ":memory:" {
		return dbPath, nil
	}

	wd, err := os.Getwd()
	if err != nil {
		return "", err
	}
	return filepath.Clean(filepath.Join(wd, dbPath)), nil
}
