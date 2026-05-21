package main

import (
	"log"
	"net/http"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/config"
	httprouter "github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/http/router"
)

func main() {
	env, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}

	server := &http.Server{
		Addr:    env.ListenAddress(),
		Handler: httprouter.New(env),
	}

	log.Printf("ismart go api listening on %s", env.ListenAddress())
	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("listen: %v", err)
	}
}
