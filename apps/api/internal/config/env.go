package config

import (
	"bufio"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

type Env struct {
	Host            string
	Port            string
	DBPath          string
	AgentMode       string
	DeepSeekAPIKey  string
	DeepSeekBaseURL string
	DeepSeekModel   string
}

func Load() (Env, error) {
	loadDotEnv(".env")
	loadDotEnv(".env.local")

	env := Env{
		Host:            valueOrDefault(os.Getenv("API_HOST"), "127.0.0.1"),
		Port:            valueOrDefault(os.Getenv("API_PORT"), "3001"),
		DBPath:          valueOrDefault(os.Getenv("API_DB_PATH"), "./data/dev.db"),
		AgentMode:       valueOrDefault(os.Getenv("AGENT_MODE"), "hybrid"),
		DeepSeekAPIKey:  strings.TrimSpace(os.Getenv("DEEPSEEK_API_KEY")),
		DeepSeekBaseURL: valueOrDefault(strings.TrimSpace(os.Getenv("DEEPSEEK_BASE_URL")), "https://api.deepseek.com"),
		DeepSeekModel:   valueOrDefault(strings.TrimSpace(os.Getenv("DEEPSEEK_MODEL")), "deepseek-v4-flash"),
	}

	if env.Port == "" {
		return Env{}, fmt.Errorf("API_PORT resolved to empty value")
	}

	return env, nil
}

func (e Env) ListenAddress() string {
	return fmt.Sprintf("%s:%s", e.Host, e.Port)
}

func valueOrDefault(value, fallback string) string {
	if strings.TrimSpace(value) == "" {
		return fallback
	}
	return strings.TrimSpace(value)
}

func loadDotEnv(filename string) {
	path := filepath.Clean(filename)
	file, err := os.Open(path)
	if err != nil {
		return
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}

		parts := strings.SplitN(line, "=", 2)
		if len(parts) != 2 {
			continue
		}

		key := strings.TrimSpace(parts[0])
		if key == "" || os.Getenv(key) != "" {
			continue
		}

		value := strings.TrimSpace(parts[1])
		value = strings.Trim(value, `"'`)
		_ = os.Setenv(key, value)
	}
}
