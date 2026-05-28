package router

import (
	"net/http"
	"strings"
	"time"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/agentgateway"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/config"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/http/handlers"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/llm"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/service"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
)

func New(env config.Env) http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(timeoutUnless(30*time.Second, func(req *http.Request) bool {
		return req.Method == http.MethodPost &&
			strings.HasPrefix(req.URL.Path, "/api/agent/sessions/") &&
			strings.HasSuffix(req.URL.Path, "/runs/stream")
	}))
	r.Use(cors)

	llmClient := llm.NewClient(env)
	r.Get("/health", handlers.Health)
	r.Get("/api/ai/status", handlers.AIStatus(llmClient))
	r.Post("/api/ai/chat", handlers.AIChat(llmClient))

	db, err := sqlite.Open(env.DBPath)
	var bugService *service.BugService
	var requirementService *service.RequirementService
	var revenueService *service.RevenueService
	var portfolioService *service.PortfolioService
	var knowledgeService *service.KnowledgeService
	var workbenchService *workbench.Service
	var agentGatewayService *agentgateway.Service
	if err == nil {
		bugService = service.NewBugService(sqlite.NewBugRepository(db))
		requirementService = service.NewRequirementService(sqlite.NewRequirementRepository(db))
		revenueService = service.NewRevenueService(sqlite.NewRevenueRepository(db))
		portfolioService = service.NewPortfolioService(sqlite.NewPortfolioRepository(db))
		knowledgeService = service.NewKnowledgeService(sqlite.NewKnowledgeRepository(db))
		workbenchService = workbench.New(requirementService, portfolioService)
		agentGatewayService = agentgateway.New(bugService, requirementService, workbenchService)
	}

	if bugService != nil {
		r.Get("/api/bugs", handlers.BugsQuery(bugService))
		r.Post("/api/bugs", handlers.BugsCreate(bugService))
	} else {
		r.Get("/api/bugs", handlers.NotImplemented("bugs.query"))
		r.Post("/api/bugs", handlers.NotImplemented("bugs.create"))
	}
	if portfolioService != nil {
		r.Get("/api/projects/dashboard", handlers.ProjectDashboard(portfolioService))
		r.Get("/api/tasks", handlers.Tasks(portfolioService))
		r.Get("/api/milestones", handlers.Milestones(portfolioService))
	} else {
		r.Get("/api/projects/dashboard", handlers.NotImplemented("projects.dashboard"))
		r.Get("/api/tasks", handlers.NotImplemented("tasks.query"))
		r.Get("/api/milestones", handlers.NotImplemented("milestones.query"))
	}
	if revenueService != nil {
		r.Get("/api/revenue/summary", handlers.RevenueSummary(revenueService))
		r.Get("/api/revenue/related-projects", handlers.RevenueRelatedProjects(revenueService))
	} else {
		r.Get("/api/revenue/summary", handlers.NotImplemented("revenue.summary"))
		r.Get("/api/revenue/related-projects", handlers.NotImplemented("revenue.relatedProjects"))
	}
	if knowledgeService != nil {
		r.Get("/api/knowledge/search", handlers.KnowledgeSearch(knowledgeService))
	} else {
		r.Get("/api/knowledge/search", handlers.NotImplemented("knowledge.search"))
	}
	if workbenchService != nil {
		r.Get("/api/workbench/catalog", handlers.WorkbenchCatalog(workbenchService))
		r.Post("/api/workbench/query", handlers.WorkbenchQuery(workbenchService))
		r.Post("/api/workbench/delta/preview", handlers.WorkbenchDeltaPreview(workbenchService))
		r.Post("/api/workbench/delta/execute", handlers.WorkbenchDeltaExecute(workbenchService))
	} else {
		r.Get("/api/workbench/catalog", handlers.NotImplemented("workbench.catalog"))
		r.Post("/api/workbench/query", handlers.NotImplemented("workbench.query"))
		r.Post("/api/workbench/delta/preview", handlers.NotImplemented("workbench.delta.preview"))
		r.Post("/api/workbench/delta/execute", handlers.NotImplemented("workbench.delta.execute"))
	}
	if agentGatewayService != nil {
		r.Post("/api/agent/sessions", handlers.AgentSessionCreate(agentGatewayService))
		r.Get("/api/agent/commands", handlers.AgentCommandsList(agentGatewayService))
		r.Post("/api/agent/sessions/{sessionId}/runs/stream", handlers.AgentRunStream(agentGatewayService))
		r.Post("/api/agent/sessions/{sessionId}/approvals/{approvalId}/confirm", handlers.AgentApprovalConfirm(agentGatewayService))
		r.Post("/api/agent/sessions/{sessionId}/approvals/{approvalId}/cancel", handlers.AgentApprovalCancel(agentGatewayService))
	} else {
		r.Post("/api/agent/sessions", handlers.NotImplemented("agent.sessions.create"))
		r.Get("/api/agent/commands", handlers.NotImplemented("agent.commands.list"))
		r.Post("/api/agent/sessions/{sessionId}/runs/stream", handlers.NotImplemented("agent.runs.stream"))
		r.Post("/api/agent/sessions/{sessionId}/approvals/{approvalId}/confirm", handlers.NotImplemented("agent.approvals.confirm"))
		r.Post("/api/agent/sessions/{sessionId}/approvals/{approvalId}/cancel", handlers.NotImplemented("agent.approvals.cancel"))
	}

	return r
}

func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Demo-Actor-Id")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func timeoutUnless(timeout time.Duration, skip func(*http.Request) bool) func(http.Handler) http.Handler {
	timeoutMiddleware := middleware.Timeout(timeout)
	return func(next http.Handler) http.Handler {
		timed := timeoutMiddleware(next)
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if skip(r) {
				next.ServeHTTP(w, r)
				return
			}
			timed.ServeHTTP(w, r)
		})
	}
}
