package handlers

import (
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

func TestWriteSSEEventFramesNamedPayload(t *testing.T) {
	rec := httptest.NewRecorder()
	if err := writeSSEEvent(rec, rec, "message_token", domain.AgentRunEvent{
		Type:  "message_token",
		RunID: "run_1",
		Token: "hello",
	}); err != nil {
		t.Fatalf("write sse event: %v", err)
	}

	body := rec.Body.String()
	if !strings.Contains(body, "event: message_token\n") {
		t.Fatalf("expected event name frame, got %q", body)
	}
	if !strings.Contains(body, `"type":"message_token"`) || !strings.Contains(body, `"token":"hello"`) {
		t.Fatalf("expected json payload in frame, got %q", body)
	}
	if !strings.HasSuffix(body, "\n\n") {
		t.Fatalf("expected event frame separator, got %q", body)
	}
}
