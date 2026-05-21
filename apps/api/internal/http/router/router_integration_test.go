package router

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/config"
	sqlitestore "github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite"
)

func TestBugRoutesAgainstSQLite(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "bugs.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedBugTestDB(t, db)

	env := config.Env{
		Host:            "127.0.0.1",
		Port:            "3001",
		DBPath:          dbPath,
		AgentMode:       "mock",
		DeepSeekBaseURL: "https://api.deepseek.com",
		DeepSeekModel:   "deepseek-v4-flash",
	}

	handler := New(env)

	req := httptest.NewRequest(http.MethodGet, "/api/bugs?q=展示%205%20月到%206%20月的%20bug%20列表", nil)
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 for bug query, got %d", rec.Code)
	}

	var queryPayload map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &queryPayload); err != nil {
		t.Fatalf("decode query payload: %v", err)
	}
	if queryPayload["total"].(float64) < 1 {
		t.Fatalf("expected at least one bug row, got %v", queryPayload["total"])
	}

	createBody := []byte(`{"title":"Go 接管后的新 bug","severity":"high","assigneeName":"张三"}`)
	createReq := httptest.NewRequest(http.MethodPost, "/api/bugs", bytes.NewReader(createBody))
	createReq.Header.Set("Content-Type", "application/json")
	createRec := httptest.NewRecorder()
	handler.ServeHTTP(createRec, createReq)

	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201 for bug create, got %d body=%s", createRec.Code, createRec.Body.String())
	}

	var createPayload map[string]any
	if err := json.Unmarshal(createRec.Body.Bytes(), &createPayload); err != nil {
		t.Fatalf("decode create payload: %v", err)
	}
	if createPayload["item"].(map[string]any)["title"] != "Go 接管后的新 bug" {
		t.Fatalf("unexpected create payload: %v", createPayload)
	}
	createdBug := createPayload["bug"].(map[string]any)
	createdItem := createPayload["item"].(map[string]any)
	if createdBug["id"] == "" {
		t.Fatalf("expected canonical bug payload to include a persisted id, got %v", createPayload)
	}
	if createdBug["status"] != createdItem["status"] {
		t.Fatalf("expected bug and item status to stay aligned, got %v", createPayload)
	}

	verifyReq := httptest.NewRequest(http.MethodGet, "/api/bugs?q=%E6%9C%80%E8%BF%91%E4%B8%A4%E4%B8%AA%E6%9C%88", nil)
	verifyRec := httptest.NewRecorder()
	handler.ServeHTTP(verifyRec, verifyReq)

	if verifyRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for verification query, got %d", verifyRec.Code)
	}

	var verifyPayload map[string]any
	if err := json.Unmarshal(verifyRec.Body.Bytes(), &verifyPayload); err != nil {
		t.Fatalf("decode verify payload: %v", err)
	}

	items := verifyPayload["items"].([]any)
	foundCreated := false
	for _, raw := range items {
		item := raw.(map[string]any)
		if item["id"] == createdBug["id"] {
			foundCreated = true
			if item["title"] != createdItem["title"] || item["status"] != createdItem["status"] {
				t.Fatalf("expected verification query to return persisted canonical item, got create=%v verify=%v", createdItem, item)
			}
		}
	}
	if !foundCreated {
		t.Fatalf("expected created bug %v to be queryable from persisted rows, got %v", createdBug["id"], verifyPayload)
	}
}

func TestRequirementRoutesAgainstSQLite(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "requirements.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedRequirementTestDB(t, db)

	env := config.Env{
		Host:            "127.0.0.1",
		Port:            "3001",
		DBPath:          dbPath,
		AgentMode:       "mock",
		DeepSeekBaseURL: "https://api.deepseek.com",
		DeepSeekModel:   "deepseek-v4-flash",
	}

	handler := New(env)

	for _, path := range []string{
		"/api/requirements",
		"/api/requirements/views/gantt",
		"/api/requirements/views/tree",
		"/api/requirements/views/chart",
	} {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200 for %s, got %d body=%s", path, rec.Code, rec.Body.String())
		}

		var payload map[string]any
		if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
			t.Fatalf("decode %s payload: %v", path, err)
		}
		if _, ok := payload["items"]; !ok {
			t.Fatalf("expected items field for %s payload, got %v", path, payload)
		}
	}
}

func TestRevenueRoutesAgainstSQLite(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "revenue.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedRevenueTestDB(t, db)

	env := config.Env{
		Host:            "127.0.0.1",
		Port:            "3001",
		DBPath:          dbPath,
		AgentMode:       "mock",
		DeepSeekBaseURL: "https://api.deepseek.com",
		DeepSeekModel:   "deepseek-v4-flash",
	}

	handler := New(env)

	summaryReq := httptest.NewRequest(http.MethodGet, "/api/revenue/summary?orgName=%E9%92%B1%E5%8C%85%E7%A7%91%E6%8A%80", nil)
	summaryRec := httptest.NewRecorder()
	handler.ServeHTTP(summaryRec, summaryReq)

	if summaryRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for revenue summary, got %d body=%s", summaryRec.Code, summaryRec.Body.String())
	}

	relatedReq := httptest.NewRequest(http.MethodGet, "/api/revenue/related-projects?orgName=%E9%92%B1%E5%8C%85%E7%A7%91%E6%8A%80", nil)
	relatedRec := httptest.NewRecorder()
	handler.ServeHTTP(relatedRec, relatedReq)

	if relatedRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for related projects, got %d body=%s", relatedRec.Code, relatedRec.Body.String())
	}

	var payload map[string]any
	if err := json.Unmarshal(relatedRec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode related projects payload: %v", err)
	}
	if len(payload["items"].([]any)) == 0 {
		t.Fatalf("expected at least one related project row, got %v", payload)
	}
}

func TestKnowledgeAndPortfolioRoutesAgainstSQLite(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "knowledge_portfolio.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedKnowledgePortfolioTestDB(t, db)

	env := config.Env{
		Host:            "127.0.0.1",
		Port:            "3001",
		DBPath:          dbPath,
		AgentMode:       "mock",
		DeepSeekBaseURL: "https://api.deepseek.com",
		DeepSeekModel:   "deepseek-v4-flash",
	}

	handler := New(env)

	for _, path := range []string{
		"/api/projects/dashboard",
		"/api/tasks",
		"/api/milestones",
		"/api/knowledge/search?query=%E6%88%91%E6%98%AF%E4%B8%80%E4%B8%AA%E5%AE%9E%E4%B9%A0%E7%94%9F%E8%A6%81%E8%BD%AC%E4%B8%BA%20PMO%20%E6%88%91%E8%A6%81%E5%81%9A%E4%BB%80%E4%B9%88&conversationId=conversation_default",
	} {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200 for %s, got %d body=%s", path, rec.Code, rec.Body.String())
		}
	}
}

func seedBugTestDB(t *testing.T, db *sql.DB) {
	t.Helper()

	statements := []string{
		`CREATE TABLE User (id TEXT PRIMARY KEY, name TEXT NOT NULL, title TEXT NOT NULL);`,
		`CREATE TABLE Project (id TEXT PRIMARY KEY, orgName TEXT NOT NULL, name TEXT NOT NULL, ownerId TEXT NOT NULL, startDate TEXT NOT NULL, endDate TEXT NOT NULL, status TEXT NOT NULL, relatedRevenue BOOLEAN NOT NULL);`,
		`CREATE TABLE Bug (id TEXT PRIMARY KEY, title TEXT NOT NULL, severity TEXT NOT NULL, status TEXT NOT NULL, assigneeId TEXT NOT NULL, projectId TEXT NOT NULL, createdAt TEXT NOT NULL, dueDate TEXT NOT NULL);`,
		`INSERT INTO User (id, name, title) VALUES ('u1', '张三', 'PMO');`,
		`INSERT INTO Project (id, orgName, name, ownerId, startDate, endDate, status, relatedRevenue) VALUES ('project_wallet_growth', '钱包科技', '钱包增长项目', 'u1', '2026-01-01', '2026-12-31', 'healthy', 1);`,
		`INSERT INTO Bug (id, title, severity, status, assigneeId, projectId, createdAt, dueDate) VALUES ('bug_seed_1', '种子 bug', 'high', 'open', 'u1', 'project_wallet_growth', '2026-05-18', '2026-05-25');`,
	}

	for _, statement := range statements {
		if _, err := db.ExecContext(context.Background(), statement); err != nil {
			t.Fatalf("exec statement %q: %v", statement, err)
		}
	}
}

func seedRequirementTestDB(t *testing.T, db *sql.DB) {
	t.Helper()

	statements := []string{
		`CREATE TABLE User (id TEXT PRIMARY KEY, name TEXT NOT NULL, title TEXT NOT NULL);`,
		`CREATE TABLE Project (id TEXT PRIMARY KEY, orgName TEXT NOT NULL, name TEXT NOT NULL, ownerId TEXT NOT NULL, startDate TEXT NOT NULL, endDate TEXT NOT NULL, status TEXT NOT NULL, relatedRevenue BOOLEAN NOT NULL);`,
		`CREATE TABLE Requirement (id TEXT PRIMARY KEY, title TEXT NOT NULL, priority TEXT NOT NULL, status TEXT NOT NULL, ownerId TEXT NOT NULL, projectId TEXT NOT NULL, startDate TEXT NOT NULL, endDate TEXT NOT NULL, progress INTEGER NOT NULL, parentId TEXT);`,
		`INSERT INTO User (id, name, title) VALUES ('u1', '张三', 'PMO');`,
		`INSERT INTO Project (id, orgName, name, ownerId, startDate, endDate, status, relatedRevenue) VALUES ('project_wallet_growth', '钱包科技', '钱包增长项目', 'u1', '2026-01-01', '2026-12-31', 'healthy', 1);`,
		`INSERT INTO Requirement (id, title, priority, status, ownerId, projectId, startDate, endDate, progress, parentId) VALUES ('req_root', '需求池治理', 'P0', 'in_progress', 'u1', 'project_wallet_growth', '2026-05-01', '2026-05-20', 60, NULL);`,
		`INSERT INTO Requirement (id, title, priority, status, ownerId, projectId, startDate, endDate, progress, parentId) VALUES ('req_child', '需求审批链补齐', 'P1', 'review', 'u1', 'project_wallet_growth', '2026-05-05', '2026-05-18', 90, 'req_root');`,
	}

	for _, statement := range statements {
		if _, err := db.ExecContext(context.Background(), statement); err != nil {
			t.Fatalf("exec statement %q: %v", statement, err)
		}
	}
}

func seedRevenueTestDB(t *testing.T, db *sql.DB) {
	t.Helper()

	statements := []string{
		`CREATE TABLE User (id TEXT PRIMARY KEY, name TEXT NOT NULL, title TEXT NOT NULL);`,
		`CREATE TABLE Project (id TEXT PRIMARY KEY, orgName TEXT NOT NULL, name TEXT NOT NULL, ownerId TEXT NOT NULL, startDate TEXT NOT NULL, endDate TEXT NOT NULL, status TEXT NOT NULL, relatedRevenue BOOLEAN NOT NULL);`,
		`CREATE TABLE RevenueSnapshot (id TEXT PRIMARY KEY, orgName TEXT NOT NULL, month TEXT NOT NULL, revenue INTEGER NOT NULL, target INTEGER NOT NULL, yoy REAL NOT NULL, relatedProjectIdsJson TEXT NOT NULL);`,
		`INSERT INTO User (id, name, title) VALUES ('u1', '张三', 'PMO');`,
		`INSERT INTO Project (id, orgName, name, ownerId, startDate, endDate, status, relatedRevenue) VALUES ('project_wallet_growth', '钱包科技', '钱包增长项目', 'u1', '2026-01-01', '2026-12-31', 'healthy', 1);`,
		`INSERT INTO RevenueSnapshot (id, orgName, month, revenue, target, yoy, relatedProjectIdsJson) VALUES ('rev_1', '钱包科技', '2026-05', 1090, 1080, 0.11, '["project_wallet_growth"]');`,
		`INSERT INTO RevenueSnapshot (id, orgName, month, revenue, target, yoy, relatedProjectIdsJson) VALUES ('rev_2', '钱包科技', '2026-06', 1160, 1100, 0.15, '["project_wallet_growth"]');`,
	}

	for _, statement := range statements {
		if _, err := db.ExecContext(context.Background(), statement); err != nil {
			t.Fatalf("exec statement %q: %v", statement, err)
		}
	}
}

func seedKnowledgePortfolioTestDB(t *testing.T, db *sql.DB) {
	t.Helper()

	statements := []string{
		`CREATE TABLE User (id TEXT PRIMARY KEY, name TEXT NOT NULL, title TEXT NOT NULL);`,
		`CREATE TABLE Project (id TEXT PRIMARY KEY, orgName TEXT NOT NULL, name TEXT NOT NULL, ownerId TEXT NOT NULL, startDate TEXT NOT NULL, endDate TEXT NOT NULL, status TEXT NOT NULL, relatedRevenue BOOLEAN NOT NULL);`,
		`CREATE TABLE Bug (id TEXT PRIMARY KEY, title TEXT NOT NULL, severity TEXT NOT NULL, status TEXT NOT NULL, assigneeId TEXT NOT NULL, projectId TEXT NOT NULL, createdAt TEXT NOT NULL, dueDate TEXT NOT NULL);`,
		`CREATE TABLE Requirement (id TEXT PRIMARY KEY, title TEXT NOT NULL, priority TEXT NOT NULL, status TEXT NOT NULL, ownerId TEXT NOT NULL, projectId TEXT NOT NULL, startDate TEXT NOT NULL, endDate TEXT NOT NULL, progress INTEGER NOT NULL, parentId TEXT);`,
		`CREATE TABLE Task (id TEXT PRIMARY KEY, title TEXT NOT NULL, status TEXT NOT NULL, priority TEXT NOT NULL, assigneeId TEXT NOT NULL, projectId TEXT NOT NULL, startDate TEXT NOT NULL, dueDate TEXT NOT NULL, progress INTEGER NOT NULL, parentId TEXT);`,
		`CREATE TABLE Milestone (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL, status TEXT NOT NULL, ownerId TEXT NOT NULL, projectId TEXT NOT NULL, dueDate TEXT NOT NULL, progress INTEGER NOT NULL, "order" INTEGER NOT NULL);`,
		`CREATE TABLE KnowledgeDoc (id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, content TEXT NOT NULL, tagsJson TEXT NOT NULL, source TEXT NOT NULL);`,
		`INSERT INTO User (id, name, title) VALUES ('u1', '张三', 'PMO');`,
		`INSERT INTO Project (id, orgName, name, ownerId, startDate, endDate, status, relatedRevenue) VALUES ('project_wallet_growth', '钱包科技', '钱包增长项目', 'u1', '2026-01-01', '2026-12-31', 'healthy', 1);`,
		`INSERT INTO Bug (id, title, severity, status, assigneeId, projectId, createdAt, dueDate) VALUES ('b1', 'bug', 'high', 'open', 'u1', 'project_wallet_growth', '2026-05-01', '2026-05-08');`,
		`INSERT INTO Requirement (id, title, priority, status, ownerId, projectId, startDate, endDate, progress, parentId) VALUES ('r1', '需求', 'P1', 'in_progress', 'u1', 'project_wallet_growth', '2026-05-01', '2026-05-20', 60, NULL);`,
		`INSERT INTO Task (id, title, status, priority, assigneeId, projectId, startDate, dueDate, progress, parentId) VALUES ('t1', '任务', 'in_progress', 'P1', 'u1', 'project_wallet_growth', '2026-05-01', '2026-05-10', 60, NULL);`,
		`INSERT INTO Milestone (id, title, description, status, ownerId, projectId, dueDate, progress, "order") VALUES ('m1', '里程碑', '描述', 'at_risk', 'u1', 'project_wallet_growth', '2026-05-15', 40, 1);`,
		`INSERT INTO KnowledgeDoc (id, title, category, content, tagsJson, source) VALUES ('doc_1', 'PMO 转岗成长路径', 'career', '实习生转 PMO 先从会议纪要、周报、风险清单做起。', '["实习生","PMO"]', 'ismart 知识库');`,
	}

	for _, statement := range statements {
		if _, err := db.ExecContext(context.Background(), statement); err != nil {
			t.Fatalf("exec statement %q: %v", statement, err)
		}
	}
}

func TestMain(m *testing.M) {
	os.Exit(m.Run())
}
