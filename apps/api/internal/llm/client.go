package llm

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/config"
)

type Message struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type ChatResponse struct {
	Content   *string `json:"content"`
	Model     string  `json:"model"`
	Mode      string  `json:"mode"`
	IsEnabled bool    `json:"isEnabled"`
}

type Status struct {
	Model     string `json:"model"`
	Mode      string `json:"mode"`
	IsEnabled bool   `json:"isEnabled"`
}

type Client struct {
	httpClient *http.Client
	baseURL    string
	apiKey     string
	model      string
	mode       string
}

type deepSeekResponse struct {
	Choices []struct {
		Message struct {
			Content string `json:"content"`
		} `json:"message"`
	} `json:"choices"`
}

func NewClient(env config.Env) *Client {
	return &Client{
		httpClient: &http.Client{Timeout: 45 * time.Second},
		baseURL:    strings.TrimRight(env.DeepSeekBaseURL, "/"),
		apiKey:     strings.TrimSpace(env.DeepSeekAPIKey),
		model:      env.DeepSeekModel,
		mode:       env.AgentMode,
	}
}

func (c *Client) Status() Status {
	return Status{
		Model:     c.model,
		Mode:      c.mode,
		IsEnabled: c.isEnabled(),
	}
}

func (c *Client) Chat(ctx context.Context, messages []Message, temperature float64) (ChatResponse, error) {
	status := c.Status()
	response := ChatResponse{
		Model:     status.Model,
		Mode:      status.Mode,
		IsEnabled: status.IsEnabled,
		Content:   nil,
	}

	if !status.IsEnabled {
		return response, nil
	}

	payload := map[string]any{
		"model":       c.model,
		"stream":      false,
		"temperature": temperature,
		"messages":    messages,
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return response, err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return response, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.apiKey)

	res, err := c.httpClient.Do(req)
	if err != nil {
		return response, err
	}
	defer res.Body.Close()

	var raw bytes.Buffer
	if _, err := raw.ReadFrom(res.Body); err != nil {
		return response, err
	}

	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return response, fmt.Errorf("DeepSeek request failed: %d %s", res.StatusCode, truncate(raw.String(), 160))
	}

	contentType := res.Header.Get("Content-Type")
	if !strings.Contains(contentType, "application/json") {
		return response, fmt.Errorf("DeepSeek response is not JSON: contentType=%s; body=%s", contentType, truncate(raw.String(), 160))
	}

	var decoded deepSeekResponse
	if err := json.Unmarshal(raw.Bytes(), &decoded); err != nil {
		return response, err
	}

	if len(decoded.Choices) > 0 {
		content := strings.TrimSpace(decoded.Choices[0].Message.Content)
		if content != "" {
			response.Content = &content
		}
	}

	return response, nil
}

func (c *Client) isEnabled() bool {
	return c.apiKey != "" && c.mode != "mock"
}

func truncate(value string, max int) string {
	runes := []rune(value)
	if len(runes) <= max {
		return value
	}
	return string(runes[:max])
}
