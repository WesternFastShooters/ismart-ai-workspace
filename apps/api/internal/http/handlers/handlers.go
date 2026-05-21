package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/llm"
)

type ChatRequest struct {
	Messages    []llm.Message `json:"messages"`
	Temperature *float64      `json:"temperature,omitempty"`
}

type BugService interface {
	QueryBugs(ctx context.Context, input string) (domain.BugQueryResponse, error)
	CreateBug(ctx context.Context, payload domain.CreateBugRequest) (domain.CreateBugResponse, error)
}

type RequirementService interface {
	QueryRequirements(ctx context.Context) (domain.RequirementPoolResponse, error)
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

func RequirementsTable(requirementService RequirementService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		result, err := requirementService.QueryRequirements(r.Context())
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{
				"error": err.Error(),
			})
			return
		}

		writeJSON(w, http.StatusOK, map[string]any{
			"items":       result.Items,
			"kanbanItems": result.KanbanItems,
		})
	}
}

func RequirementsGantt(requirementService RequirementService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		result, err := requirementService.QueryRequirements(r.Context())
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{
				"error": err.Error(),
			})
			return
		}

		writeJSON(w, http.StatusOK, map[string]any{
			"items": result.GanttItems,
		})
	}
}

func RequirementsTree(requirementService RequirementService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		result, err := requirementService.QueryRequirements(r.Context())
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{
				"error": err.Error(),
			})
			return
		}

		writeJSON(w, http.StatusOK, map[string]any{
			"items": result.TreeItems,
		})
	}
}

func RequirementsChart(requirementService RequirementService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		result, err := requirementService.QueryRequirements(r.Context())
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{
				"error": err.Error(),
			})
			return
		}

		writeJSON(w, http.StatusOK, map[string]any{
			"items": result.ChartItems,
		})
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
