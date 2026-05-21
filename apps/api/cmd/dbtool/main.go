package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"path/filepath"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/config"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/seed"
	sqlitestore "github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite"
)

func main() {
	if len(os.Args) < 2 {
		log.Fatalf("usage: go run ./cmd/dbtool <migrate|bootstrap>")
	}

	env, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}

	command := os.Args[1]
	migrationsDir := filepath.Clean("./migrations")

	switch command {
	case "migrate":
		db, err := sqlitestore.Open(env.DBPath)
		if err != nil {
			log.Fatalf("open db: %v", err)
		}
		defer db.Close()

		if err := sqlitestore.ApplyMigrations(context.Background(), db, migrationsDir); err != nil {
			log.Fatalf("apply migrations: %v", err)
		}
		fmt.Println("go migrations applied")
	case "bootstrap":
		if err := seed.Bootstrap(context.Background(), seed.BootstrapConfig{
			TargetDBPath:  env.DBPath,
			MigrationsDir: migrationsDir,
		}); err != nil {
			log.Fatalf("bootstrap db: %v", err)
		}
		fmt.Printf("go database bootstrapped at %s\n", env.DBPath)
	default:
		log.Fatalf("unknown command %q", command)
	}
}
