package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/llm"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/queryschema"
	"github.com/go-chi/chi/v5"
)

type ChatRequest struct {
	Messages    []llm.Message `json:"messages"`
	Temperature *float64      `json:"temperature,omitempty"`
}

type BugService interface {
	QueryBugs(ctx context.Context, input string) (domain.BugQueryResponse, error)
	CreateBug(ctx context.Context, payload domain.CreateBugRequest) (domain.CreateBugResponse, error)
}

type WorkbenchService interface {
	Catalog(ctx context.Context) domain.WorkbenchCatalogResponse
	Query(ctx context.Context, schema domain.QuerySchema) (domain.SlicePayload, error)
	PreviewDelta(ctx context.Context, actorID string, request domain.MutationPreviewRequest) (domain.MutationPreviewResponse, error)
	ExecuteDelta(ctx context.Context, actorID string, request domain.MutationExecuteRequest) (domain.MutationResult, error)
}

type RevenueService interface {
	QueryRevenueSummary(ctx context.Context, orgName string) (domain.RevenueSummaryResponse, error)
	QueryRelatedProjects(ctx context.Context, orgName string) ([]domain.RelatedProjectRow, error)
}

type PortfolioService interface {
	QueryTasks(ctx context.Context) ([]domain.TaskListItem, error)
	QueryMilestones(ctx context.Context) ([]domain.MilestoneListItem, error)
	QueryProjectDashboard(ctx context.Context) (domain.ProjectDashboardResponse, error)
}

type KnowledgeService interface {
	SearchKnowledge(ctx context.Context, query, conversationID string) (domain.KnowledgeSearchResponse, error)
}

type AgentGatewayService interface {
	CreateSession() domain.AgentSession
	Commands() []domain.AgentCommandDescriptor
	StreamRun(ctx context.Context, sessionID string, request domain.AgentRunSubmitRequest, emit func(domain.AgentRunEvent) error) error
	ConfirmApproval(ctx context.Context, sessionID, approvalID string) (domain.AgentApprovalActionResponse, error)
	CancelApproval(sessionID, approvalID string) (domain.AgentApprovalActionResponse, error)
}

func Health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"ok":      true,
		"runtime": "go",
	})
}

func AIStatus(client *llm.Client) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, client.Status())
	}
}

func AIChat(client *llm.Client) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req ChatRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{
				"error": "invalid request body",
			})
			return
		}

		temperature := 0.4
		if req.Temperature != nil {
			temperature = *req.Temperature
		}

		result, err := client.Chat(r.Context(), req.Messages, temperature)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{
				"error": err.Error(),
			})
			return
		}

		writeJSON(w, http.StatusOK, result)
	}
}

func BugsQuery(bugService BugService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		query := strings.TrimSpace(r.URL.Query().Get("q"))
		if query == "" {
			query = "最近两个月"
		}

		result, err := bugService.QueryBugs(r.Context(), query)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{
				"error": err.Error(),
			})
			return
		}
		writeJSON(w, http.StatusOK, result)
	}
}

func BugsCreate(bugService BugService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var payload domain.CreateBugRequest
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{
				"error": "invalid request body",
			})
			return
		}

		payload.Title = strings.TrimSpace(payload.Title)
		payload.AssigneeName = strings.TrimSpace(payload.AssigneeName)
		if payload.Title == "" || payload.AssigneeName == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{
				"error": "title and assigneeName are required",
			})
			return
		}
		if !isAllowedSeverity(payload.Severity) {
			writeJSON(w, http.StatusBadRequest, map[string]any{
				"error": "severity must be one of low, medium, high",
			})
			return
		}

		result, err := bugService.CreateBug(r.Context(), payload)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{
				"error": err.Error(),
			})
			return
		}

		writeJSON(w, http.StatusCreated, result)
	}
}

func WorkbenchCatalog(workbenchService WorkbenchService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, workbenchService.Catalog(r.Context()))
	}
}

func WorkbenchQuery(workbenchService WorkbenchService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var schema domain.QuerySchema
		if err := json.NewDecoder(r.Body).Decode(&schema); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "invalid request body"})
			return
		}

		result, err := workbenchService.Query(r.Context(), schema)
		if err != nil {
			writeWorkbenchQueryError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, result)
	}
}

func WorkbenchDeltaPreview(workbenchService WorkbenchService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var request domain.MutationPreviewRequest
		if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "invalid request body"})
			return
		}

		actorID := strings.TrimSpace(r.Header.Get("X-Demo-Actor-Id"))
		result, err := workbenchService.PreviewDelta(r.Context(), actorID, request)
		if err != nil {
			status := http.StatusBadRequest
			if strings.Contains(err.Error(), "actor") {
				status = http.StatusUnauthorized
			}
			writeJSON(w, status, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, result)
	}
}

func WorkbenchDeltaExecute(workbenchService WorkbenchService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var request domain.MutationExecuteRequest
		if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "invalid request body"})
			return
		}

		actorID := strings.TrimSpace(r.Header.Get("X-Demo-Actor-Id"))
		result, err := workbenchService.ExecuteDelta(r.Context(), actorID, request)
		if err != nil {
			status := http.StatusBadRequest
			if strings.Contains(err.Error(), "actor") {
				status = http.StatusUnauthorized
			}
			writeJSON(w, status, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, result)
	}
}

func RevenueSummary(revenueService RevenueService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		orgName := strings.TrimSpace(r.URL.Query().Get("orgName"))
		if orgName == "" {
			orgName = "钱包科技"
		}

		result, err := revenueService.QueryRevenueSummary(r.Context(), orgName)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{
				"error": err.Error(),
			})
			return
		}

		writeJSON(w, http.StatusOK, result)
	}
}

func RevenueRelatedProjects(revenueService RevenueService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		orgName := strings.TrimSpace(r.URL.Query().Get("orgName"))
		if orgName == "" {
			orgName = "钱包科技"
		}

		result, err := revenueService.QueryRelatedProjects(r.Context(), orgName)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{
				"error": err.Error(),
			})
			return
		}

		writeJSON(w, http.StatusOK, map[string]any{
			"items": result,
		})
	}
}

func ProjectDashboard(portfolioService PortfolioService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		result, err := portfolioService.QueryProjectDashboard(r.Context())
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, result)
	}
}

func Tasks(portfolioService PortfolioService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		result, err := portfolioService.QueryTasks(r.Context())
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"items": result})
	}
}

func Milestones(portfolioService PortfolioService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		result, err := portfolioService.QueryMilestones(r.Context())
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"items": result})
	}
}

func KnowledgeSearch(knowledgeService KnowledgeService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		query := strings.TrimSpace(r.URL.Query().Get("query"))
		conversationID := strings.TrimSpace(r.URL.Query().Get("conversationId"))
		if query == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "query is required"})
			return
		}
		if conversationID == "" {
			conversationID = "conversation_default"
		}
		result, err := knowledgeService.SearchKnowledge(r.Context(), query, conversationID)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, result)
	}
}

func AgentSessionCreate(gateway AgentGatewayService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var body map[string]any
		if r.Body != nil {
			_ = json.NewDecoder(r.Body).Decode(&body)
		}
		writeJSON(w, http.StatusCreated, gateway.CreateSession())
	}
}

func AgentCommandsList(gateway AgentGatewayService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{
			"items": gateway.Commands(),
		})
	}
}

func AgentRunStream(gateway AgentGatewayService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		sessionID := strings.TrimSpace(chi.URLParam(r, "sessionId"))
		if sessionID == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "sessionId is required"})
			return
		}

		var request domain.AgentRunSubmitRequest
		if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "invalid request body"})
			return
		}
		if strings.TrimSpace(request.ConversationID) == "" || strings.TrimSpace(request.MessageID) == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "conversationId and messageId are required"})
			return
		}
		switch request.Input.Kind {
		case domain.AgentInputModeNaturalLanguage:
			if strings.TrimSpace(request.Input.Text) == "" {
				writeJSON(w, http.StatusBadRequest, map[string]any{"error": "natural-language input text is required"})
				return
			}
		case domain.AgentInputModeCommand:
			if strings.TrimSpace(request.Input.CommandID) == "" {
				writeJSON(w, http.StatusBadRequest, map[string]any{"error": "commandId is required"})
				return
			}
		default:
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "unsupported input kind"})
			return
		}

		w.Header().Set("Content-Type", "text/event-stream")
		w.Header().Set("Cache-Control", "no-cache")
		w.Header().Set("Connection", "keep-alive")

		flusher, ok := w.(http.Flusher)
		if !ok {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": "streaming is unavailable"})
			return
		}

		if err := gateway.StreamRun(r.Context(), sessionID, request, func(event domain.AgentRunEvent) error {
			return writeSSEEvent(w, flusher, event.Type, event)
		}); err != nil {
			if !strings.Contains(err.Error(), "context canceled") {
				_ = writeSSEEvent(w, flusher, "error", domain.AgentRunEvent{
					Type:      "error",
					Message:   err.Error(),
					Retryable: true,
				})
				_ = writeSSEEvent(w, flusher, "run_finished", domain.AgentRunEvent{
					Type:   "run_finished",
					Status: domain.AgentRunStatusFailed,
				})
			}
		}
	}
}

func AgentApprovalConfirm(gateway AgentGatewayService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		sessionID := strings.TrimSpace(chi.URLParam(r, "sessionId"))
		approvalID := strings.TrimSpace(chi.URLParam(r, "approvalId"))
		if sessionID == "" || approvalID == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "sessionId and approvalId are required"})
			return
		}
		result, err := gateway.ConfirmApproval(r.Context(), sessionID, approvalID)
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, result)
	}
}

func AgentApprovalCancel(gateway AgentGatewayService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		sessionID := strings.TrimSpace(chi.URLParam(r, "sessionId"))
		approvalID := strings.TrimSpace(chi.URLParam(r, "approvalId"))
		if sessionID == "" || approvalID == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "sessionId and approvalId are required"})
			return
		}
		result, err := gateway.CancelApproval(sessionID, approvalID)
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, result)
	}
}

func NotImplemented(feature string) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusNotImplemented, map[string]any{
			"error":   "not_implemented",
			"feature": feature,
			"runtime": "go",
		})
	}
}

func isAllowedSeverity(value string) bool {
	switch value {
	case "low", "medium", "high":
		return true
	default:
		return false
	}
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeWorkbenchQueryError(w http.ResponseWriter, err error) {
	if validationErr, ok := queryschema.AsValidationError(err); ok {
		writeJSON(w, http.StatusBadRequest, map[string]any{
			"error": map[string]any{
				"code":       "INVALID_QUERY_SCHEMA",
				"message":    validationErr.Error(),
				"details":    validationErr.Issues,
				"repairHint": validationErr.RepairHint,
			},
		})
		return
	}

	writeJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
}

func writeSSEEvent(w http.ResponseWriter, flusher http.Flusher, eventName string, payload any) error {
	frame, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	if _, err := w.Write([]byte("event: " + eventName + "\n")); err != nil {
		return err
	}
	if _, err := w.Write([]byte("data: " + string(frame) + "\n\n")); err != nil {
		return err
	}
	flusher.Flush()
	return nil
}
