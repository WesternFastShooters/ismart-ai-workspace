package compiler

import (
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

func TestCompileCopiesProtocolShapeIntoGraphRequest(t *testing.T) {
	schema := domain.QuerySchema{
		ID:           "qs_1",
		Topic:        "requirement",
		Entity:       "requirement",
		RendererType: "data-grid/v1",
		DataShape:    "requirement-records",
		Mode:         "record",
		Fields: []domain.QueryField{
			{Key: "requirement.title"},
			{Key: "requirement.status"},
		},
		Sort: []domain.QuerySort{{Field: "requirement.title", Direction: "desc"}},
	}

	request := Compile(schema)

	if request.QuerySchemaID != "qs_1" {
		t.Fatalf("expected query schema id to be preserved, got %s", request.QuerySchemaID)
	}
	if len(request.Fields) != 2 || request.Fields[1] != "requirement.status" {
		t.Fatalf("expected fields to be copied, got %#v", request.Fields)
	}
	if len(request.Sort) != 1 || request.Sort[0].Direction != "desc" {
		t.Fatalf("expected sort to be copied, got %#v", request.Sort)
	}
}
