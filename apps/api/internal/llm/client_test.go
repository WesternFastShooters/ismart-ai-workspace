package llm

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/config"
)

func TestChatReturnsNullContentWhenDisabled(t *testing.T) {
	client := NewClient(config.Env{
		AgentMode:       "mock",
		DeepSeekBaseURL: "https://api.deepseek.com",
		DeepSeekModel:   "deepseek-v4-flash",
	})

	result, err := client.Chat(context.Background(), []Message{{Role: "user", Content: "你好"}}, 0.4)
	if err != nil {
		t.Fatalf("Chat returned error: %v", err)
	}
	if result.IsEnabled {
		t.Fatal("expected disabled result in mock mode")
	}
	if result.Content != nil {
		t.Fatalf("expected nil content when disabled, got %v", *result.Content)
	}
}

func TestChatCallsDeepSeekCompatibleEndpoint(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/chat/completions" {
			t.Fatalf("unexpected path: %s", r.URL.Path)
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"choices":[{"message":{"content":"  你好，我是 DeepSeek 返回  "}}]}`))
	}))
	defer server.Close()

	client := NewClient(config.Env{
		AgentMode:       "hybrid",
		DeepSeekAPIKey:  "test-key",
		DeepSeekBaseURL: server.URL,
		DeepSeekModel:   "deepseek-v4-flash",
	})

	result, err := client.Chat(context.Background(), []Message{{Role: "user", Content: "你好"}}, 0.4)
	if err != nil {
		t.Fatalf("Chat returned error: %v", err)
	}
	if !result.IsEnabled {
		t.Fatal("expected enabled result")
	}
	if result.Content == nil || *result.Content != "你好，我是 DeepSeek 返回" {
		t.Fatalf("unexpected content: %+v", result.Content)
	}
}
