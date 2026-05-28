package adapters

import (
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

func TestRequirementDataGridPayloadShapesColumnsAndRows(t *testing.T) {
	payload := RequirementDataGridPayload("qs_1", []string{"requirement.title", "requirement.owner.email"}, []domain.RequirementRecord{
		{
			ID:               "req_1",
			Title:            "需求治理",
			OwnerEmail:       "zhangsan@example.com",
			OwnerDisplayName: "张三",
			Version:          4,
		},
	})

	columns, ok := payload.Schema["columns"].([]domain.DataGridColumnSchema)
	if !ok || len(columns) != 2 {
		t.Fatalf("expected typed data-grid columns, got %#v", payload.Schema["columns"])
	}
	rows, ok := payload.Data["rows"].([]domain.DataGridRow)
	if !ok || len(rows) != 1 {
		t.Fatalf("expected typed data-grid rows, got %#v", payload.Data["rows"])
	}
	if rows[0].Values["requirement.owner.email"] != "zhangsan@example.com" {
		t.Fatalf("expected row values to include selected field, got %#v", rows[0].Values)
	}
}
