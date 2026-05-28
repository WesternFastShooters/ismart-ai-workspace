package integration_test

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/config"
	routerpkg "github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/http/router"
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

	handler := routerpkg.New(env)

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

func TestWorkbenchRequirementQueryAndDeltaAgainstSQLite(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "workbench_requirements.db")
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

	handler := routerpkg.New(env)

	queryBody := []byte(`{
		"topic":"requirement",
		"entity":"requirement",
		"rendererType":"data-grid/v1",
		"dataShape":"requirement-records",
		"mode":"record",
		"fields":[
			{"key":"requirement.title"},
			{"key":"requirement.priority"},
			{"key":"requirement.owner.displayName"},
			{"key":"requirement.owner.email"},
			{"key":"requirement.project.name"},
			{"key":"requirement.plannedStartDate"},
			{"key":"requirement.plannedEndDate"},
			{"key":"requirement.status"},
			{"key":"requirement.progress"}
		],
		"sort":[{"field":"requirement.plannedStartDate","direction":"asc"}],
		"pagination":{"page":1,"pageSize":50}
	}`)
	queryReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
	queryReq.Header.Set("Content-Type", "application/json")
	queryRec := httptest.NewRecorder()
	handler.ServeHTTP(queryRec, queryReq)

	if queryRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for workbench query, got %d body=%s", queryRec.Code, queryRec.Body.String())
	}

	var queryPayload map[string]any
	if err := json.Unmarshal(queryRec.Body.Bytes(), &queryPayload); err != nil {
		t.Fatalf("decode workbench query payload: %v", err)
	}
	meta := queryPayload["meta"].(map[string]any)
	querySchemaID := meta["querySchemaId"].(string)
	columns := queryPayload["schema"].(map[string]any)["columns"].([]any)
	if len(columns) < 3 {
		t.Fatalf("expected schema columns in payload, got %v", queryPayload["schema"])
	}
	if columns[0].(map[string]any)["key"] != "requirement.title" ||
		columns[1].(map[string]any)["key"] != "requirement.status" ||
		columns[2].(map[string]any)["key"] != "requirement.priority" {
		t.Fatalf("expected payload columns to preserve canonical normalized order, got %v", columns)
	}
	rows := queryPayload["data"].(map[string]any)["rows"].([]any)
	if len(rows) != 2 {
		t.Fatalf("expected 2 query rows, got %d", len(rows))
	}
	firstValues := rows[0].(map[string]any)["values"].(map[string]any)
	secondValues := rows[1].(map[string]any)["values"].(map[string]any)
	if firstValues["requirement.title"] != "需求池治理" || secondValues["requirement.title"] != "需求审批链补齐" {
		t.Fatalf("expected ascending sort by plannedStartDate, got rows=%v", rows)
	}

	previewBody := []byte(fmt.Sprintf(`{
		"delta":{
			"deltaType":"update_fields",
			"entity":"requirement",
			"target":{"ids":["req_root"]},
			"changes":{"status":"done","progress":100},
			"concurrency":{"targetVersions":{"req_root":1},"policy":"reject_on_conflict"},
			"context":{
				"topic":"requirement",
				"rendererType":"data-grid/v1",
				"dataShape":"requirement-records",
				"widgetId":"widget_requirement_table",
				"workspaceId":"workspace_req_1",
				"querySchemaId":"%s"
			}
		}
	}`, querySchemaID))
	previewReq := httptest.NewRequest(http.MethodPost, "/api/workbench/delta/preview", bytes.NewReader(previewBody))
	previewReq.Header.Set("Content-Type", "application/json")
	previewReq.Header.Set("X-Demo-Actor-Id", "u1")
	previewRec := httptest.NewRecorder()
	handler.ServeHTTP(previewRec, previewReq)

	if previewRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for workbench delta preview, got %d body=%s", previewRec.Code, previewRec.Body.String())
	}

	var previewPayload map[string]any
	if err := json.Unmarshal(previewRec.Body.Bytes(), &previewPayload); err != nil {
		t.Fatalf("decode preview payload: %v", err)
	}
	previewToken := previewPayload["previewToken"].(string)

	executeBody := []byte(fmt.Sprintf(`{
		"delta":{
			"deltaType":"update_fields",
			"entity":"requirement",
			"target":{"ids":["req_root"]},
			"changes":{"status":"done","progress":100},
			"concurrency":{"targetVersions":{"req_root":1},"policy":"reject_on_conflict"},
			"context":{
				"topic":"requirement",
				"rendererType":"data-grid/v1",
				"dataShape":"requirement-records",
				"widgetId":"widget_requirement_table",
				"workspaceId":"workspace_req_1",
				"querySchemaId":"%s"
			}
		},
		"previewToken":"%s",
		"idempotencyKey":"idem_req_root_v1"
	}`, querySchemaID, previewToken))
	executeReq := httptest.NewRequest(http.MethodPost, "/api/workbench/delta/execute", bytes.NewReader(executeBody))
	executeReq.Header.Set("Content-Type", "application/json")
	executeReq.Header.Set("X-Demo-Actor-Id", "u1")
	executeRec := httptest.NewRecorder()
	handler.ServeHTTP(executeRec, executeReq)

	if executeRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for workbench delta execute, got %d body=%s", executeRec.Code, executeRec.Body.String())
	}

	var executePayload map[string]any
	if err := json.Unmarshal(executeRec.Body.Bytes(), &executePayload); err != nil {
		t.Fatalf("decode execute payload: %v", err)
	}
	refreshPolicy := executePayload["refreshPolicy"].(map[string]any)
	if refreshPolicy["mode"] != "requery" {
		t.Fatalf("expected requery refresh policy, got %v", refreshPolicy)
	}
	if refreshPolicy["querySchemaId"] != querySchemaID {
		t.Fatalf("expected refresh policy to preserve querySchemaId %s, got %v", querySchemaID, refreshPolicy)
	}

	verifyReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
	verifyReq.Header.Set("Content-Type", "application/json")
	verifyRec := httptest.NewRecorder()
	handler.ServeHTTP(verifyRec, verifyReq)
	if verifyRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for verification workbench query, got %d body=%s", verifyRec.Code, verifyRec.Body.String())
	}

	var verifyPayload map[string]any
	if err := json.Unmarshal(verifyRec.Body.Bytes(), &verifyPayload); err != nil {
		t.Fatalf("decode verify payload: %v", err)
	}
	verifyRows := verifyPayload["data"].(map[string]any)["rows"].([]any)
	firstRow := verifyRows[0].(map[string]any)
	values := firstRow["values"].(map[string]any)
	if values["requirement.status"] != "done" {
		t.Fatalf("expected persisted status done after execute, got %v", values)
	}
	if values["requirement.progress"].(float64) != 100 {
		t.Fatalf("expected persisted progress 100 after execute, got %v", values)
	}
}

func TestWorkbenchRequirementQueryPreservesProjectionOrderAndFilterSemantics(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "workbench_requirement_projection.db")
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

	handler := routerpkg.New(env)

	queryBody := []byte(`{
		"topic":"requirement",
		"entity":"requirement",
		"rendererType":"data-grid/v1",
		"dataShape":"requirement-records",
		"mode":"record",
		"fields":[
			{"key":"requirement.status"},
			{"key":"requirement.title"},
			{"key":"requirement.plannedStartDate"}
		],
		"filters":[{"field":"requirement.status","op":"eq","value":"review"}],
		"sort":[{"field":"requirement.plannedStartDate","direction":"desc"}],
		"pagination":{"page":1,"pageSize":50}
	}`)
	queryReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
	queryReq.Header.Set("Content-Type", "application/json")
	queryRec := httptest.NewRecorder()
	handler.ServeHTTP(queryRec, queryReq)

	if queryRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for filtered workbench query, got %d body=%s", queryRec.Code, queryRec.Body.String())
	}

	var queryPayload map[string]any
	if err := json.Unmarshal(queryRec.Body.Bytes(), &queryPayload); err != nil {
		t.Fatalf("decode filtered workbench query payload: %v", err)
	}
	columns := queryPayload["schema"].(map[string]any)["columns"].([]any)
	gotOrder := []string{
		columns[0].(map[string]any)["key"].(string),
		columns[1].(map[string]any)["key"].(string),
		columns[2].(map[string]any)["key"].(string),
	}
	wantOrder := []string{"requirement.title", "requirement.status", "requirement.plannedStartDate"}
	for index := range wantOrder {
		if gotOrder[index] != wantOrder[index] {
			t.Fatalf("expected payload columns %v, got %v", wantOrder, gotOrder)
		}
	}

	rows := queryPayload["data"].(map[string]any)["rows"].([]any)
	if len(rows) != 1 {
		t.Fatalf("expected single filtered row, got %d rows=%v", len(rows), rows)
	}
	values := rows[0].(map[string]any)["values"].(map[string]any)
	if values["requirement.status"] != "review" || values["requirement.title"] != "需求审批链补齐" {
		t.Fatalf("expected filter semantics to keep only the review row, got %v", values)
	}
	if values["requirement.plannedStartDate"] != "2026-05-05" {
		t.Fatalf("expected plannedStartDate value to match sorted row, got %v", values)
	}
}

func TestWorkbenchRequirementGanttAndKanbanDeltasPersistAndRequery(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "workbench_requirement_multi_renderer.db")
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

	handler := routerpkg.New(env)

	t.Run("gantt move_schedule persists refreshed dates", func(t *testing.T) {
		queryBody := []byte(`{
			"topic":"requirement",
			"entity":"requirement",
			"rendererType":"gantt/v1",
			"dataShape":"requirement-schedule",
			"mode":"record",
			"fields":[
				{"key":"requirement.title"},
				{"key":"requirement.plannedStartDate"},
				{"key":"requirement.plannedEndDate"},
				{"key":"requirement.status"}
			],
			"sort":[{"field":"requirement.plannedStartDate","direction":"asc"}],
			"pagination":{"page":1,"pageSize":50}
		}`)
		queryReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
		queryReq.Header.Set("Content-Type", "application/json")
		queryRec := httptest.NewRecorder()
		handler.ServeHTTP(queryRec, queryReq)

		if queryRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for gantt query, got %d body=%s", queryRec.Code, queryRec.Body.String())
		}

		var queryPayload map[string]any
		if err := json.Unmarshal(queryRec.Body.Bytes(), &queryPayload); err != nil {
			t.Fatalf("decode gantt query payload: %v", err)
		}
		querySchemaID := queryPayload["meta"].(map[string]any)["querySchemaId"].(string)

		previewBody := []byte(fmt.Sprintf(`{
			"delta":{
				"deltaType":"move_schedule",
				"entity":"requirement",
				"target":{"ids":["req_root"]},
				"changes":{"plannedStartDate":"2026-05-03","plannedEndDate":"2026-05-24"},
				"concurrency":{"targetVersions":{"req_root":1},"policy":"reject_on_conflict"},
				"context":{
					"topic":"requirement",
					"rendererType":"gantt/v1",
					"dataShape":"requirement-schedule",
					"widgetId":"widget_requirement_gantt",
					"workspaceId":"workspace_req_gantt",
					"querySchemaId":"%s"
				}
			}
		}`, querySchemaID))
		previewReq := httptest.NewRequest(http.MethodPost, "/api/workbench/delta/preview", bytes.NewReader(previewBody))
		previewReq.Header.Set("Content-Type", "application/json")
		previewReq.Header.Set("X-Demo-Actor-Id", "u1")
		previewRec := httptest.NewRecorder()
		handler.ServeHTTP(previewRec, previewReq)

		if previewRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for gantt preview, got %d body=%s", previewRec.Code, previewRec.Body.String())
		}

		var previewPayload map[string]any
		if err := json.Unmarshal(previewRec.Body.Bytes(), &previewPayload); err != nil {
			t.Fatalf("decode gantt preview payload: %v", err)
		}
		previewToken := previewPayload["previewToken"].(string)

		executeBody := []byte(fmt.Sprintf(`{
			"delta":{
				"deltaType":"move_schedule",
				"entity":"requirement",
				"target":{"ids":["req_root"]},
				"changes":{"plannedStartDate":"2026-05-03","plannedEndDate":"2026-05-24"},
				"concurrency":{"targetVersions":{"req_root":1},"policy":"reject_on_conflict"},
				"context":{
					"topic":"requirement",
					"rendererType":"gantt/v1",
					"dataShape":"requirement-schedule",
					"widgetId":"widget_requirement_gantt",
					"workspaceId":"workspace_req_gantt",
					"querySchemaId":"%s"
				}
			},
			"previewToken":"%s",
			"idempotencyKey":"idem_req_root_gantt_v1"
		}`, querySchemaID, previewToken))
		executeReq := httptest.NewRequest(http.MethodPost, "/api/workbench/delta/execute", bytes.NewReader(executeBody))
		executeReq.Header.Set("Content-Type", "application/json")
		executeReq.Header.Set("X-Demo-Actor-Id", "u1")
		executeRec := httptest.NewRecorder()
		handler.ServeHTTP(executeRec, executeReq)

		if executeRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for gantt execute, got %d body=%s", executeRec.Code, executeRec.Body.String())
		}

		var executePayload map[string]any
		if err := json.Unmarshal(executeRec.Body.Bytes(), &executePayload); err != nil {
			t.Fatalf("decode gantt execute payload: %v", err)
		}
		if executePayload["refreshPolicy"].(map[string]any)["mode"] != "requery" {
			t.Fatalf("expected gantt requery refresh, got %v", executePayload)
		}

		verifyReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
		verifyReq.Header.Set("Content-Type", "application/json")
		verifyRec := httptest.NewRecorder()
		handler.ServeHTTP(verifyRec, verifyReq)

		if verifyRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for gantt verification query, got %d body=%s", verifyRec.Code, verifyRec.Body.String())
		}

		var verifyPayload map[string]any
		if err := json.Unmarshal(verifyRec.Body.Bytes(), &verifyPayload); err != nil {
			t.Fatalf("decode gantt verify payload: %v", err)
		}
		items := verifyPayload["data"].(map[string]any)["items"].([]any)
		firstItem := items[0].(map[string]any)
		if firstItem["id"] != "req_root" {
			t.Fatalf("expected first gantt item req_root, got %v", firstItem)
		}
		if firstItem["startDate"] != "2026-05-03" || firstItem["endDate"] != "2026-05-24" {
			t.Fatalf("expected persisted gantt dates, got %v", firstItem)
		}
	})

	t.Run("kanban transition_status persists refreshed lane", func(t *testing.T) {
		queryBody := []byte(`{
			"topic":"requirement",
			"entity":"requirement",
			"rendererType":"kanban/v1",
			"dataShape":"requirement-board",
			"mode":"record",
			"fields":[
				{"key":"requirement.title"},
				{"key":"requirement.status"},
				{"key":"requirement.priority"}
			],
			"pagination":{"page":1,"pageSize":50}
		}`)
		queryReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
		queryReq.Header.Set("Content-Type", "application/json")
		queryRec := httptest.NewRecorder()
		handler.ServeHTTP(queryRec, queryReq)

		if queryRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for kanban query, got %d body=%s", queryRec.Code, queryRec.Body.String())
		}

		var queryPayload map[string]any
		if err := json.Unmarshal(queryRec.Body.Bytes(), &queryPayload); err != nil {
			t.Fatalf("decode kanban query payload: %v", err)
		}
		querySchemaID := queryPayload["meta"].(map[string]any)["querySchemaId"].(string)

		previewBody := []byte(fmt.Sprintf(`{
			"delta":{
				"deltaType":"transition_status",
				"entity":"requirement",
				"target":{"ids":["req_root"]},
				"changes":{"status":"done"},
				"concurrency":{"targetVersions":{"req_root":2},"policy":"reject_on_conflict"},
				"context":{
					"topic":"requirement",
					"rendererType":"kanban/v1",
					"dataShape":"requirement-board",
					"widgetId":"widget_requirement_board",
					"workspaceId":"workspace_req_board",
					"querySchemaId":"%s"
				}
			}
		}`, querySchemaID))
		previewReq := httptest.NewRequest(http.MethodPost, "/api/workbench/delta/preview", bytes.NewReader(previewBody))
		previewReq.Header.Set("Content-Type", "application/json")
		previewReq.Header.Set("X-Demo-Actor-Id", "u1")
		previewRec := httptest.NewRecorder()
		handler.ServeHTTP(previewRec, previewReq)

		if previewRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for kanban preview, got %d body=%s", previewRec.Code, previewRec.Body.String())
		}

		var previewPayload map[string]any
		if err := json.Unmarshal(previewRec.Body.Bytes(), &previewPayload); err != nil {
			t.Fatalf("decode kanban preview payload: %v", err)
		}
		previewToken := previewPayload["previewToken"].(string)

		executeBody := []byte(fmt.Sprintf(`{
			"delta":{
				"deltaType":"transition_status",
				"entity":"requirement",
				"target":{"ids":["req_root"]},
				"changes":{"status":"done"},
				"concurrency":{"targetVersions":{"req_root":2},"policy":"reject_on_conflict"},
				"context":{
					"topic":"requirement",
					"rendererType":"kanban/v1",
					"dataShape":"requirement-board",
					"widgetId":"widget_requirement_board",
					"workspaceId":"workspace_req_board",
					"querySchemaId":"%s"
				}
			},
			"previewToken":"%s",
			"idempotencyKey":"idem_req_root_board_v2"
		}`, querySchemaID, previewToken))
		executeReq := httptest.NewRequest(http.MethodPost, "/api/workbench/delta/execute", bytes.NewReader(executeBody))
		executeReq.Header.Set("Content-Type", "application/json")
		executeReq.Header.Set("X-Demo-Actor-Id", "u1")
		executeRec := httptest.NewRecorder()
		handler.ServeHTTP(executeRec, executeReq)

		if executeRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for kanban execute, got %d body=%s", executeRec.Code, executeRec.Body.String())
		}

		var executePayload map[string]any
		if err := json.Unmarshal(executeRec.Body.Bytes(), &executePayload); err != nil {
			t.Fatalf("decode kanban execute payload: %v", err)
		}
		if executePayload["refreshPolicy"].(map[string]any)["mode"] != "requery" {
			t.Fatalf("expected kanban requery refresh, got %v", executePayload)
		}

		verifyReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
		verifyReq.Header.Set("Content-Type", "application/json")
		verifyRec := httptest.NewRecorder()
		handler.ServeHTTP(verifyRec, verifyReq)

		if verifyRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for kanban verification query, got %d body=%s", verifyRec.Code, verifyRec.Body.String())
		}

		var verifyPayload map[string]any
		if err := json.Unmarshal(verifyRec.Body.Bytes(), &verifyPayload); err != nil {
			t.Fatalf("decode kanban verify payload: %v", err)
		}
		cards := verifyPayload["data"].(map[string]any)["cards"].([]any)
		foundRoot := false
		for _, raw := range cards {
			card := raw.(map[string]any)
			if card["id"] == "req_root" {
				foundRoot = true
				if card["lane"] != "done" {
					t.Fatalf("expected persisted kanban lane done, got %v", card)
				}
			}
		}
		if !foundRoot {
			t.Fatalf("expected req_root to remain queryable in kanban payload, got %v", cards)
		}
	})
}

func TestWorkbenchQueryReturnsStructuredInvalidSchemaError(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "workbench_invalid_query.db")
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

	handler := routerpkg.New(env)

	queryBody := []byte(`{
		"topic":"requirement",
		"entity":"requirement",
		"rendererType":"calendar/v1",
		"dataShape":"requirement-calendar",
		"mode":"record",
		"fields":[
			{"key":"requirement.title"}
		]
	}`)
	queryReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
	queryReq.Header.Set("Content-Type", "application/json")
	queryRec := httptest.NewRecorder()
	handler.ServeHTTP(queryRec, queryReq)

	if queryRec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid query, got %d body=%s", queryRec.Code, queryRec.Body.String())
	}

	var payload map[string]any
	if err := json.Unmarshal(queryRec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode invalid query payload: %v", err)
	}
	errorPayload, ok := payload["error"].(map[string]any)
	if !ok {
		t.Fatalf("expected structured error payload, got %v", payload)
	}
	if errorPayload["code"] != "INVALID_QUERY_SCHEMA" {
		t.Fatalf("expected INVALID_QUERY_SCHEMA code, got %v", errorPayload)
	}
	details, ok := errorPayload["details"].([]any)
	if !ok || len(details) == 0 {
		t.Fatalf("expected validation details, got %v", errorPayload)
	}
	firstDetail := details[0].(map[string]any)
	if firstDetail["kind"] != "unsupported_renderer" {
		t.Fatalf("expected unsupported_renderer detail, got %v", firstDetail)
	}
}

func TestWorkbenchQueryNormalizesRepairableInvalidFieldAndSortInputs(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "workbench_invalid_repair.db")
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

	handler := routerpkg.New(env)

	t.Run("invalid field is normalized away before execution", func(t *testing.T) {
		queryBody := []byte(`{
			"topic":"requirement",
			"entity":"requirement",
			"rendererType":"data-grid/v1",
			"dataShape":"requirement-records",
			"mode":"record",
			"fields":[
				{"key":"requirement.title"},
				{"key":"requirement.unknownField"}
			],
			"pagination":{"page":1,"pageSize":50}
		}`)
		queryReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
		queryReq.Header.Set("Content-Type", "application/json")
		queryRec := httptest.NewRecorder()
		handler.ServeHTTP(queryRec, queryReq)

		if queryRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for normalized invalid field query, got %d body=%s", queryRec.Code, queryRec.Body.String())
		}

		var payload map[string]any
		if err := json.Unmarshal(queryRec.Body.Bytes(), &payload); err != nil {
			t.Fatalf("decode invalid field payload: %v", err)
		}
		columns := payload["schema"].(map[string]any)["columns"].([]any)
		for _, column := range columns {
			if column.(map[string]any)["key"] == "requirement.unknownField" {
				t.Fatalf("expected normalized payload to drop invalid field, got %v", columns)
			}
		}
	})

	t.Run("invalid sort is normalized away before execution", func(t *testing.T) {
		queryBody := []byte(`{
			"topic":"requirement",
			"entity":"requirement",
			"rendererType":"data-grid/v1",
			"dataShape":"requirement-records",
			"mode":"record",
			"fields":[
				{"key":"requirement.title"},
				{"key":"requirement.status"}
			],
			"sort":[{"field":"requirement.notSortable","direction":"asc"}],
			"pagination":{"page":1,"pageSize":50}
		}`)
		queryReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
		queryReq.Header.Set("Content-Type", "application/json")
		queryRec := httptest.NewRecorder()
		handler.ServeHTTP(queryRec, queryReq)

		if queryRec.Code != http.StatusOK {
			t.Fatalf("expected 200 for normalized invalid sort query, got %d body=%s", queryRec.Code, queryRec.Body.String())
		}

		var payload map[string]any
		if err := json.Unmarshal(queryRec.Body.Bytes(), &payload); err != nil {
			t.Fatalf("decode invalid sort payload: %v", err)
		}
		rows := payload["data"].(map[string]any)["rows"].([]any)
		if len(rows) != 2 {
			t.Fatalf("expected normalized sort query to still return both rows, got %d rows=%v", len(rows), rows)
		}
		gotTitles := map[string]bool{}
		for _, row := range rows {
			values := row.(map[string]any)["values"].(map[string]any)
			gotTitles[values["requirement.title"].(string)] = true
		}
		if !gotTitles["需求池治理"] || !gotTitles["需求审批链补齐"] {
			t.Fatalf("expected normalized invalid sort query to keep both canonical rows, got rows=%v", rows)
		}
	})
}

func TestWorkbenchProtocolGridQueriesAgainstSQLite(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "workbench_protocol_grid.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedProtocolGridTestDB(t, db)

	env := config.Env{
		Host:            "127.0.0.1",
		Port:            "3001",
		DBPath:          dbPath,
		AgentMode:       "mock",
		DeepSeekBaseURL: "https://api.deepseek.com",
		DeepSeekModel:   "deepseek-v4-flash",
	}

	handler := routerpkg.New(env)

	testCases := []struct {
		name          string
		entity        string
		dataShape     string
		fields        []string
		sortField     string
		expectedID    string
		expectedField string
		expectedValue any
	}{
		{
			name:          "task data grid",
			entity:        "task",
			dataShape:     "task-records",
			fields:        []string{"task.title", "task.status", "task.priority", "task.assignee.displayName", "task.project.name", "task.plannedStartDate", "task.plannedEndDate", "task.progress"},
			sortField:     "task.plannedStartDate",
			expectedID:    "task_protocol_1",
			expectedField: "task.assignee.displayName",
			expectedValue: "张三",
		},
		{
			name:          "milestone data grid",
			entity:        "milestone",
			dataShape:     "milestone-records",
			fields:        []string{"milestone.title", "milestone.status", "milestone.owner.displayName", "milestone.project.name", "milestone.dueDate", "milestone.progress", "milestone.order", "milestone.description"},
			sortField:     "milestone.dueDate",
			expectedID:    "milestone_protocol_1",
			expectedField: "milestone.owner.displayName",
			expectedValue: "张三",
		},
		{
			name:          "risk data grid",
			entity:        "risk",
			dataShape:     "risk-records",
			fields:        []string{"risk.title", "risk.status", "risk.level", "risk.category", "risk.owner.displayName", "risk.project.name", "risk.probability", "risk.impact", "risk.dueDate"},
			sortField:     "risk.dueDate",
			expectedID:    "risk_protocol_1",
			expectedField: "risk.level",
			expectedValue: "high",
		},
		{
			name:          "issue data grid",
			entity:        "issue",
			dataShape:     "issue-records",
			fields:        []string{"issue.title", "issue.status", "issue.severity", "issue.owner.displayName", "issue.project.name", "issue.identifiedAt", "issue.rootCause", "issue.description"},
			sortField:     "issue.identifiedAt",
			expectedID:    "issue_protocol_1",
			expectedField: "issue.rootCause",
			expectedValue: "字段映射未切换",
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			queryBody := []byte(buildWorkbenchQueryBody(tc.entity, tc.dataShape, tc.fields, tc.sortField))
			queryReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
			queryReq.Header.Set("Content-Type", "application/json")
			queryRec := httptest.NewRecorder()
			handler.ServeHTTP(queryRec, queryReq)

			if queryRec.Code != http.StatusOK {
				t.Fatalf("expected 200 for %s query, got %d body=%s", tc.entity, queryRec.Code, queryRec.Body.String())
			}

			var queryPayload map[string]any
			if err := json.Unmarshal(queryRec.Body.Bytes(), &queryPayload); err != nil {
				t.Fatalf("decode %s query payload: %v", tc.entity, err)
			}

			meta := queryPayload["meta"].(map[string]any)
			if meta["entity"] != tc.entity {
				t.Fatalf("expected meta.entity %s, got %v", tc.entity, meta)
			}
			if meta["querySchemaId"] == "" {
				t.Fatalf("expected %s query schema id to be populated, got %v", tc.entity, meta)
			}

			rows := queryPayload["data"].(map[string]any)["rows"].([]any)
			if len(rows) != 1 {
				t.Fatalf("expected 1 %s row, got %d payload=%v", tc.entity, len(rows), queryPayload)
			}

			row := rows[0].(map[string]any)
			if row["id"] != tc.expectedID {
				t.Fatalf("expected %s row id %s, got %v", tc.entity, tc.expectedID, row["id"])
			}

			values := row["values"].(map[string]any)
			if values[tc.expectedField] != tc.expectedValue {
				t.Fatalf("expected %s %s=%v, got %v", tc.entity, tc.expectedField, tc.expectedValue, values)
			}
		})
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

	handler := routerpkg.New(env)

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

	handler := routerpkg.New(env)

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

func TestAgentGatewaySessionCommandsAndRequirementStream(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "agent_gateway_requirements.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedRequirementTestDB(t, db)
	handler := newTestHandler(dbPath)

	sessionID := createAgentSession(t, handler)

	commandsReq := httptest.NewRequest(http.MethodGet, "/api/agent/commands", nil)
	commandsRec := httptest.NewRecorder()
	handler.ServeHTTP(commandsRec, commandsReq)
	if commandsRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for command list, got %d body=%s", commandsRec.Code, commandsRec.Body.String())
	}
	if !strings.Contains(commandsRec.Body.String(), "show-requirements") || strings.Contains(commandsRec.Body.String(), "create-requirement") {
		t.Fatalf("expected phase-one command set only, got %s", commandsRec.Body.String())
	}

	streamReqBody := []byte(`{
		"conversationId":"conversation_1",
		"messageId":"msg_user_1",
		"input":{"kind":"natural_language","text":"展示需求池"}
	}`)
	streamReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/runs/stream", bytes.NewReader(streamReqBody))
	streamReq.Header.Set("Content-Type", "application/json")
	streamRec := httptest.NewRecorder()
	handler.ServeHTTP(streamRec, streamReq)
	if streamRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for requirement stream, got %d body=%s", streamRec.Code, streamRec.Body.String())
	}

	events := parseSSEEvents(t, streamRec.Body.String())
	assertEventOrder(t, events, "message_token", "render_contract_emitted", "run_finished")
	renderPayload := eventPayloadByName(t, events, "render_contract_emitted")
	workspace := renderPayload["renderContract"].(map[string]any)["workspace"].(map[string]any)
	mainWidgets := workspace["widgetsByRegion"].(map[string]any)["main"].([]any)
	firstWidget := mainWidgets[0].(map[string]any)
	protocol := firstWidget["protocol"].(map[string]any)
	slicePayload := protocol["slicePayload"].(map[string]any)
	rows := slicePayload["data"].(map[string]any)["rows"].([]any)
	if len(rows) != 2 {
		t.Fatalf("expected requirement stream to include 2 rows, got %v", rows)
	}
	if eventPayloadByName(t, events, "run_finished")["status"] != "completed" {
		t.Fatalf("expected completed requirement stream, got %v", events)
	}
}

func TestAgentGatewayCreateBugApprovalLifecycle(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "agent_gateway_bugs.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedBugTestDB(t, db)
	handler := newTestHandler(dbPath)
	sessionID := createAgentSession(t, handler)

	streamReqBody := []byte(`{
		"conversationId":"conversation_1",
		"messageId":"msg_user_1",
		"input":{"kind":"command","commandId":"create-bug","rawArgs":"支付链路回归失败"}
	}`)
	streamReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/runs/stream", bytes.NewReader(streamReqBody))
	streamReq.Header.Set("Content-Type", "application/json")
	streamRec := httptest.NewRecorder()
	handler.ServeHTTP(streamRec, streamReq)
	if streamRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for create-bug stream, got %d body=%s", streamRec.Code, streamRec.Body.String())
	}

	events := parseSSEEvents(t, streamRec.Body.String())
	approvalPayload := eventPayloadByName(t, events, "approval_requested")
	approvalID := approvalPayload["approval"].(map[string]any)["id"].(string)
	if eventPayloadByName(t, events, "run_finished")["status"] != "awaiting_approval" {
		t.Fatalf("expected awaiting_approval state, got %v", events)
	}

	duplicateReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/runs/stream", bytes.NewReader(streamReqBody))
	duplicateReq.Header.Set("Content-Type", "application/json")
	duplicateRec := httptest.NewRecorder()
	handler.ServeHTTP(duplicateRec, duplicateReq)
	duplicateEvents := parseSSEEvents(t, duplicateRec.Body.String())
	duplicateError := eventPayloadByName(t, duplicateEvents, "error")
	if !strings.Contains(fmt.Sprint(duplicateError["message"]), "已有待审批写操作") {
		t.Fatalf("expected duplicate pending-approval guard, got %v", duplicateError)
	}

	confirmReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/approvals/"+approvalID+"/confirm", bytes.NewReader([]byte(`{}`)))
	confirmReq.Header.Set("Content-Type", "application/json")
	confirmRec := httptest.NewRecorder()
	handler.ServeHTTP(confirmRec, confirmReq)
	if confirmRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for approval confirm, got %d body=%s", confirmRec.Code, confirmRec.Body.String())
	}

	var confirmPayload map[string]any
	if err := json.Unmarshal(confirmRec.Body.Bytes(), &confirmPayload); err != nil {
		t.Fatalf("decode confirm payload: %v", err)
	}
	if confirmPayload["resolved"] != "confirmed" || confirmPayload["renderContract"] == nil {
		t.Fatalf("expected confirmed response with renderContract, got %v", confirmPayload)
	}

	verifyReq := httptest.NewRequest(http.MethodGet, "/api/bugs?q=%E6%9C%80%E8%BF%91%E4%B8%A4%E4%B8%AA%E6%9C%88", nil)
	verifyRec := httptest.NewRecorder()
	handler.ServeHTTP(verifyRec, verifyReq)
	if !strings.Contains(verifyRec.Body.String(), "支付链路回归失败") {
		t.Fatalf("expected persisted bug after confirm, got %s", verifyRec.Body.String())
	}

	duplicateConfirmReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/approvals/"+approvalID+"/confirm", bytes.NewReader([]byte(`{}`)))
	duplicateConfirmReq.Header.Set("Content-Type", "application/json")
	duplicateConfirmRec := httptest.NewRecorder()
	handler.ServeHTTP(duplicateConfirmRec, duplicateConfirmReq)
	if duplicateConfirmRec.Code != http.StatusNotFound {
		t.Fatalf("expected duplicate confirm to be rejected, got %d body=%s", duplicateConfirmRec.Code, duplicateConfirmRec.Body.String())
	}
}

func TestAgentGatewayApprovalCancel(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "agent_gateway_cancel.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedBugTestDB(t, db)
	handler := newTestHandler(dbPath)
	sessionID := createAgentSession(t, handler)

	streamReqBody := []byte(`{
		"conversationId":"conversation_1",
		"messageId":"msg_user_1",
		"input":{"kind":"command","commandId":"create-bug","rawArgs":"取消前的 bug"}
	}`)
	streamReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/runs/stream", bytes.NewReader(streamReqBody))
	streamReq.Header.Set("Content-Type", "application/json")
	streamRec := httptest.NewRecorder()
	handler.ServeHTTP(streamRec, streamReq)
	events := parseSSEEvents(t, streamRec.Body.String())
	approvalPayload := eventPayloadByName(t, events, "approval_requested")
	approvalID := approvalPayload["approval"].(map[string]any)["id"].(string)

	cancelReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/approvals/"+approvalID+"/cancel", bytes.NewReader([]byte(`{}`)))
	cancelReq.Header.Set("Content-Type", "application/json")
	cancelRec := httptest.NewRecorder()
	handler.ServeHTTP(cancelRec, cancelReq)
	if cancelRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for approval cancel, got %d body=%s", cancelRec.Code, cancelRec.Body.String())
	}

	verifyReq := httptest.NewRequest(http.MethodGet, "/api/bugs?q=%E6%9C%80%E8%BF%91%E4%B8%A4%E4%B8%AA%E6%9C%88", nil)
	verifyRec := httptest.NewRecorder()
	handler.ServeHTTP(verifyRec, verifyReq)
	if strings.Contains(verifyRec.Body.String(), "取消前的 bug") {
		t.Fatalf("expected cancelled approval not to persist bug, got %s", verifyRec.Body.String())
	}
}

func TestAgentGatewayAssignRequirementApprovalLifecycle(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "agent_gateway_requirements_assign.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedRequirementTestDB(t, db)
	handler := newTestHandler(dbPath)
	sessionID := createAgentSession(t, handler)

	streamReqBody := []byte(`{
		"conversationId":"conversation_1",
		"messageId":"msg_user_1",
		"input":{"kind":"command","commandId":"assign-requirement","rawArgs":"req_root 李四"}
	}`)
	streamReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/runs/stream", bytes.NewReader(streamReqBody))
	streamReq.Header.Set("Content-Type", "application/json")
	streamRec := httptest.NewRecorder()
	handler.ServeHTTP(streamRec, streamReq)
	if streamRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for assign-requirement stream, got %d body=%s", streamRec.Code, streamRec.Body.String())
	}

	events := parseSSEEvents(t, streamRec.Body.String())
	approvalPayload := eventPayloadByName(t, events, "approval_requested")
	approvalID := approvalPayload["approval"].(map[string]any)["id"].(string)

	confirmReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/approvals/"+approvalID+"/confirm", bytes.NewReader([]byte(`{}`)))
	confirmReq.Header.Set("Content-Type", "application/json")
	confirmRec := httptest.NewRecorder()
	handler.ServeHTTP(confirmRec, confirmReq)
	if confirmRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for assign confirmation, got %d body=%s", confirmRec.Code, confirmRec.Body.String())
	}

	queryBody := []byte(`{
		"topic":"requirement",
		"entity":"requirement",
		"rendererType":"data-grid/v1",
		"dataShape":"requirement-records",
		"mode":"record",
		"fields":[
			{"key":"requirement.title"},
			{"key":"requirement.owner.displayName"}
		],
		"sort":[{"field":"requirement.plannedStartDate","direction":"asc"}],
		"pagination":{"page":1,"pageSize":50}
	}`)
	queryReq := httptest.NewRequest(http.MethodPost, "/api/workbench/query", bytes.NewReader(queryBody))
	queryReq.Header.Set("Content-Type", "application/json")
	queryRec := httptest.NewRecorder()
	handler.ServeHTTP(queryRec, queryReq)
	if queryRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for requirement verification query, got %d body=%s", queryRec.Code, queryRec.Body.String())
	}
	var payload map[string]any
	if err := json.Unmarshal(queryRec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode requirement verify payload: %v", err)
	}
	rows := payload["data"].(map[string]any)["rows"].([]any)
	first := rows[0].(map[string]any)["values"].(map[string]any)
	if first["requirement.owner.displayName"] != "李四" {
		t.Fatalf("expected owner refresh to show 李四, got %v", first)
	}
}

func TestAgentGatewayRejectsDuplicateApprovalActionAfterCancellation(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "agent_gateway_duplicate_approval.db")
	db, err := sqlitestore.Open(dbPath)
	if err != nil {
		t.Fatalf("open sqlite db: %v", err)
	}
	defer db.Close()

	seedBugTestDB(t, db)
	handler := newTestHandler(dbPath)
	sessionID := createAgentSession(t, handler)

	streamReqBody := []byte(`{
		"conversationId":"conversation_1",
		"messageId":"msg_user_1",
		"input":{"kind":"command","commandId":"create-bug","rawArgs":"重复取消校验 bug"}
	}`)
	streamReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/runs/stream", bytes.NewReader(streamReqBody))
	streamReq.Header.Set("Content-Type", "application/json")
	streamRec := httptest.NewRecorder()
	handler.ServeHTTP(streamRec, streamReq)
	if streamRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for create-bug stream, got %d body=%s", streamRec.Code, streamRec.Body.String())
	}

	events := parseSSEEvents(t, streamRec.Body.String())
	approvalPayload := eventPayloadByName(t, events, "approval_requested")
	approvalID := approvalPayload["approval"].(map[string]any)["id"].(string)

	cancelReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/approvals/"+approvalID+"/cancel", bytes.NewReader([]byte(`{}`)))
	cancelReq.Header.Set("Content-Type", "application/json")
	cancelRec := httptest.NewRecorder()
	handler.ServeHTTP(cancelRec, cancelReq)
	if cancelRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for first cancel, got %d body=%s", cancelRec.Code, cancelRec.Body.String())
	}

	duplicateCancelReq := httptest.NewRequest(http.MethodPost, "/api/agent/sessions/"+sessionID+"/approvals/"+approvalID+"/cancel", bytes.NewReader([]byte(`{}`)))
	duplicateCancelReq.Header.Set("Content-Type", "application/json")
	duplicateCancelRec := httptest.NewRecorder()
	handler.ServeHTTP(duplicateCancelRec, duplicateCancelReq)
	if duplicateCancelRec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for duplicate cancel, got %d body=%s", duplicateCancelRec.Code, duplicateCancelRec.Body.String())
	}
	if !strings.Contains(duplicateCancelRec.Body.String(), "not found") {
		t.Fatalf("expected duplicate cancel error body to mention not found, got %s", duplicateCancelRec.Body.String())
	}
}

func seedBugTestDB(t *testing.T, db *sql.DB) {
	t.Helper()

	applyTestSchema(t, db)

	statements := []string{
		`INSERT INTO organization (id, code, name) VALUES ('org_wallet', 'WALLET', '钱包科技');`,
		`INSERT INTO user_account (id, username, email, password_hash, display_name, job_title) VALUES ('u1', 'zhangsan', 'zhangsan@example.com', 'seed-hash', '张三', 'PMO');`,
		`INSERT INTO pmo_project (id, organization_id, code, name, manager_id, start_date, planned_end_date, status, health_status, budget_amount, is_revenue_related) VALUES ('project_wallet_growth', 'org_wallet', 'WALLET_GROWTH', '钱包增长项目', 'u1', '2026-01-01', '2026-12-31', 'healthy', 'green', 100000, 1);`,
		`INSERT INTO pmo_bug (id, title, severity, status, assignee_id, project_id, created_at, due_date) VALUES ('bug_seed_1', '种子 bug', 'high', 'open', 'u1', 'project_wallet_growth', '2026-05-18', '2026-05-25');`,
	}

	for _, statement := range statements {
		if _, err := db.ExecContext(context.Background(), statement); err != nil {
			t.Fatalf("exec statement %q: %v", statement, err)
		}
	}
}

func seedRequirementTestDB(t *testing.T, db *sql.DB) {
	t.Helper()

	applyTestSchema(t, db)

	statements := []string{
		`INSERT INTO organization (id, code, name) VALUES ('org_wallet', 'WALLET', '钱包科技');`,
		`INSERT INTO user_account (id, username, email, password_hash, display_name, job_title) VALUES ('u1', 'zhangsan', 'zhangsan@example.com', 'seed-hash', '张三', 'PMO');`,
		`INSERT INTO user_account (id, username, email, password_hash, display_name, job_title) VALUES ('u2', 'lisi', 'lisi@example.com', 'seed-hash', '李四', 'PMO');`,
		`INSERT INTO role (id, code, name, scope) VALUES ('role_owner', 'project_owner', '项目负责人', 'project');`,
		`INSERT INTO pmo_project (id, organization_id, code, name, manager_id, start_date, planned_end_date, status, health_status, budget_amount, is_revenue_related) VALUES ('project_wallet_growth', 'org_wallet', 'WALLET_GROWTH', '钱包增长项目', 'u1', '2026-01-01', '2026-12-31', 'healthy', 'green', 100000, 1);`,
		`INSERT INTO project_member (id, project_id, user_id, role_id, responsibility, allocation_percent, joined_at) VALUES ('pm_req_owner', 'project_wallet_growth', 'u1', 'role_owner', '项目负责人', 100, '2026-01-01');`,
		`INSERT INTO pmo_requirement (id, title, priority, status, owner_id, project_id, planned_start_date, planned_end_date, progress, parent_requirement_id, source) VALUES ('req_root', '需求池治理', 'P0', 'in_progress', 'u1', 'project_wallet_growth', '2026-05-01', '2026-05-20', 60, NULL, 'internal');`,
		`INSERT INTO pmo_requirement (id, title, priority, status, owner_id, project_id, planned_start_date, planned_end_date, progress, parent_requirement_id, source) VALUES ('req_child', '需求审批链补齐', 'P1', 'review', 'u1', 'project_wallet_growth', '2026-05-05', '2026-05-18', 90, 'req_root', 'internal');`,
	}

	for _, statement := range statements {
		if _, err := db.ExecContext(context.Background(), statement); err != nil {
			t.Fatalf("exec statement %q: %v", statement, err)
		}
	}
}

func seedRevenueTestDB(t *testing.T, db *sql.DB) {
	t.Helper()

	applyTestSchema(t, db)

	statements := []string{
		`INSERT INTO organization (id, code, name) VALUES ('org_wallet', 'WALLET', '钱包科技');`,
		`INSERT INTO user_account (id, username, email, password_hash, display_name, job_title) VALUES ('u1', 'zhangsan', 'zhangsan@example.com', 'seed-hash', '张三', 'PMO');`,
		`INSERT INTO pmo_project (id, organization_id, code, name, manager_id, start_date, planned_end_date, status, health_status, budget_amount, is_revenue_related) VALUES ('project_wallet_growth', 'org_wallet', 'WALLET_GROWTH', '钱包增长项目', 'u1', '2026-01-01', '2026-12-31', 'healthy', 'green', 100000, 1);`,
		`INSERT INTO pmo_revenue_snapshot (id, organization_id, snapshot_month, revenue_amount, target_amount, yoy_rate) VALUES ('rev_1', 'org_wallet', '2026-05', 1090, 1080, 0.11);`,
		`INSERT INTO pmo_revenue_snapshot (id, organization_id, snapshot_month, revenue_amount, target_amount, yoy_rate) VALUES ('rev_2', 'org_wallet', '2026-06', 1160, 1100, 0.15);`,
		`INSERT INTO revenue_project_link (id, snapshot_id, project_id) VALUES ('rev_link_1', 'rev_1', 'project_wallet_growth');`,
		`INSERT INTO revenue_project_link (id, snapshot_id, project_id) VALUES ('rev_link_2', 'rev_2', 'project_wallet_growth');`,
	}

	for _, statement := range statements {
		if _, err := db.ExecContext(context.Background(), statement); err != nil {
			t.Fatalf("exec statement %q: %v", statement, err)
		}
	}
}

func seedKnowledgePortfolioTestDB(t *testing.T, db *sql.DB) {
	t.Helper()

	applyTestSchema(t, db)

	statements := []string{
		`INSERT INTO organization (id, code, name) VALUES ('org_wallet', 'WALLET', '钱包科技');`,
		`INSERT INTO user_account (id, username, email, password_hash, display_name, job_title) VALUES ('u1', 'zhangsan', 'zhangsan@example.com', 'seed-hash', '张三', 'PMO');`,
		`INSERT INTO pmo_project (id, organization_id, code, name, manager_id, start_date, planned_end_date, status, health_status, budget_amount, is_revenue_related) VALUES ('project_wallet_growth', 'org_wallet', 'WALLET_GROWTH', '钱包增长项目', 'u1', '2026-01-01', '2026-12-31', 'healthy', 'green', 100000, 1);`,
		`INSERT INTO pmo_bug (id, title, severity, status, assignee_id, project_id, created_at, due_date) VALUES ('b1', 'bug', 'high', 'open', 'u1', 'project_wallet_growth', '2026-05-01', '2026-05-08');`,
		`INSERT INTO pmo_requirement (id, title, priority, status, owner_id, project_id, planned_start_date, planned_end_date, progress, parent_requirement_id, source) VALUES ('r1', '需求', 'P1', 'in_progress', 'u1', 'project_wallet_growth', '2026-05-01', '2026-05-20', 60, NULL, 'internal');`,
		`INSERT INTO pmo_task (id, title, status, priority, assignee_id, project_id, planned_start_date, planned_end_date, progress, parent_task_id, task_type, workload_hours, remaining_hours) VALUES ('t1', '任务', 'in_progress', 'P1', 'u1', 'project_wallet_growth', '2026-05-01', '2026-05-10', 60, NULL, 'execution', 16, 6);`,
		`INSERT INTO pmo_milestone (id, title, description, status, owner_id, project_id, due_date, progress, display_order, acceptance_criteria) VALUES ('m1', '里程碑', '描述', 'at_risk', 'u1', 'project_wallet_growth', '2026-05-15', 40, 1, '完成验收');`,
		`INSERT INTO pmo_document (id, project_id, title, category, content, source, version_label, author_id) VALUES ('doc_1', 'project_wallet_growth', 'PMO 转岗成长路径', 'career', '实习生转 PMO 先从会议纪要、周报、风险清单做起。', 'ismart 知识库', 'v1', 'u1');`,
		`INSERT INTO tag (id, name) VALUES ('tag_intern', '实习生');`,
		`INSERT INTO tag (id, name) VALUES ('tag_pmo', 'PMO');`,
		`INSERT INTO document_tag (id, document_id, tag_id) VALUES ('doc_tag_1', 'doc_1', 'tag_intern');`,
		`INSERT INTO document_tag (id, document_id, tag_id) VALUES ('doc_tag_2', 'doc_1', 'tag_pmo');`,
	}

	for _, statement := range statements {
		if _, err := db.ExecContext(context.Background(), statement); err != nil {
			t.Fatalf("exec statement %q: %v", statement, err)
		}
	}
}

func seedProtocolGridTestDB(t *testing.T, db *sql.DB) {
	t.Helper()

	applyTestSchema(t, db)

	statements := []string{
		`INSERT INTO organization (id, code, name) VALUES ('org_wallet', 'WALLET', '钱包科技');`,
		`INSERT INTO user_account (id, username, email, password_hash, display_name, job_title) VALUES ('u1', 'zhangsan', 'zhangsan@example.com', 'seed-hash', '张三', 'PMO');`,
		`INSERT INTO pmo_project (id, organization_id, code, name, manager_id, start_date, planned_end_date, status, health_status, budget_amount, is_revenue_related) VALUES ('project_wallet_growth', 'org_wallet', 'WALLET_GROWTH', '钱包增长项目', 'u1', '2026-01-01', '2026-12-31', 'healthy', 'green', 100000, 1);`,
		`INSERT INTO pmo_task (id, title, status, priority, assignee_id, project_id, planned_start_date, planned_end_date, progress, parent_task_id, task_type, workload_hours, remaining_hours) VALUES ('task_protocol_1', '协议任务', 'in_progress', 'P1', 'u1', 'project_wallet_growth', '2026-05-01', '2026-05-10', 60, NULL, 'execution', 16, 6);`,
		`INSERT INTO pmo_milestone (id, title, description, status, owner_id, project_id, due_date, progress, display_order, acceptance_criteria) VALUES ('milestone_protocol_1', '协议里程碑', '完成协议切换', 'at_risk', 'u1', 'project_wallet_growth', '2026-05-15', 40, 1, '完成验收');`,
		`INSERT INTO risk (id, project_id, owner_id, title, category, probability, impact, level, response_strategy, mitigation_plan, status, due_date) VALUES ('risk_protocol_1', 'project_wallet_growth', 'u1', '协议风险', 'integration', 80, 90, 'high', 'mitigate', '切换协议链路', 'open', '2026-05-20');`,
		`INSERT INTO issue (id, project_id, owner_id, title, description, severity, status, identified_at, root_cause) VALUES ('issue_protocol_1', 'project_wallet_growth', 'u1', '协议问题', '接口返回旧字段', 'high', 'open', '2026-05-11', '字段映射未切换');`,
	}

	for _, statement := range statements {
		if _, err := db.ExecContext(context.Background(), statement); err != nil {
			t.Fatalf("exec statement %q: %v", statement, err)
		}
	}
}

func buildWorkbenchQueryBody(entity string, dataShape string, fields []string, sortField string) string {
	fieldBody := ""
	for index, field := range fields {
		if index > 0 {
			fieldBody += ","
		}
		fieldBody += fmt.Sprintf(`{"key":"%s"}`, field)
	}

	return fmt.Sprintf(`{
		"topic":"%s",
		"entity":"%s",
		"rendererType":"data-grid/v1",
		"dataShape":"%s",
		"mode":"record",
		"fields":[%s],
		"sort":[{"field":"%s","direction":"asc"}],
		"pagination":{"page":1,"pageSize":50}
	}`, entity, entity, dataShape, fieldBody, sortField)
}

func newTestHandler(dbPath string) http.Handler {
	env := config.Env{
		Host:            "127.0.0.1",
		Port:            "3001",
		DBPath:          dbPath,
		AgentMode:       "mock",
		DeepSeekBaseURL: "https://api.deepseek.com",
		DeepSeekModel:   "deepseek-v4-flash",
	}
	return routerpkg.New(env)
}

func createAgentSession(t *testing.T, handler http.Handler) string {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/api/agent/sessions", bytes.NewReader([]byte(`{}`)))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 for agent session create, got %d body=%s", rec.Code, rec.Body.String())
	}
	var payload map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode session payload: %v", err)
	}
	id, _ := payload["id"].(string)
	if strings.TrimSpace(id) == "" {
		t.Fatalf("expected session id, got %v", payload)
	}
	return id
}

func parseSSEEvents(t *testing.T, body string) []map[string]any {
	t.Helper()
	chunks := strings.Split(strings.TrimSpace(body), "\n\n")
	events := make([]map[string]any, 0, len(chunks))
	for _, chunk := range chunks {
		if strings.TrimSpace(chunk) == "" {
			continue
		}
		lines := strings.Split(chunk, "\n")
		name := ""
		data := ""
		for _, line := range lines {
			switch {
			case strings.HasPrefix(line, "event: "):
				name = strings.TrimPrefix(line, "event: ")
			case strings.HasPrefix(line, "data: "):
				data = strings.TrimPrefix(line, "data: ")
			}
		}
		if name == "" || data == "" {
			t.Fatalf("invalid sse chunk %q", chunk)
		}
		var payload map[string]any
		if err := json.Unmarshal([]byte(data), &payload); err != nil {
			t.Fatalf("decode sse payload for %s: %v", name, err)
		}
		payload["_event"] = name
		events = append(events, payload)
	}
	return events
}

func eventPayloadByName(t *testing.T, events []map[string]any, name string) map[string]any {
	t.Helper()
	for _, event := range events {
		if event["_event"] == name {
			return event
		}
	}
	t.Fatalf("expected event %s in %v", name, events)
	return nil
}

func assertEventOrder(t *testing.T, events []map[string]any, names ...string) {
	t.Helper()
	index := 0
	for _, event := range events {
		if index < len(names) && event["_event"] == names[index] {
			index += 1
		}
	}
	if index != len(names) {
		t.Fatalf("expected event order %v, got %v", names, events)
	}
}

func TestMain(m *testing.M) {
	os.Exit(m.Run())
}

func applyTestSchema(t *testing.T, db *sql.DB) {
	t.Helper()

	if err := sqlitestore.ApplyMigrations(context.Background(), db, filepath.Join("..", "..", "..", "migrations")); err != nil {
		t.Fatalf("apply test migrations: %v", err)
	}
}
