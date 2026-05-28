package queryschema

import (
	"testing"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
)

func TestValidateRequirementRecordQuery(t *testing.T) {
	schema := domain.QuerySchema{
		Topic:        "requirement",
		Entity:       "requirement",
		RendererType: "data-grid/v1",
		DataShape:    "requirement-records",
		Mode:         "record",
		Fields: []domain.QueryField{
			{Key: "requirement.title"},
			{Key: "requirement.owner.email"},
		},
		Sort: []domain.QuerySort{{Field: "requirement.title", Direction: "asc"}},
	}

	if err := Validate(schema); err != nil {
		t.Fatalf("expected query schema to validate, got %v", err)
	}
}

func TestValidateRejectsUnknownFields(t *testing.T) {
	schema := domain.QuerySchema{
		Topic:        "requirement",
		Entity:       "requirement",
		RendererType: "data-grid/v1",
		DataShape:    "requirement-records",
		Mode:         "record",
		Fields:       []domain.QueryField{{Key: "requirement.unknown"}},
	}

	if err := Validate(schema); err == nil {
		t.Fatalf("expected validator to reject unknown field")
	}
}

func TestValidateReturnsStructuredRepairHint(t *testing.T) {
	schema := domain.QuerySchema{
		Topic:        "requirement",
		Entity:       "requirement",
		RendererType: "data-grid/v1",
		DataShape:    "requirement-records",
		Mode:         "record",
		Fields:       []domain.QueryField{{Key: "requirement.unknown"}},
	}

	err := Validate(schema)
	if err == nil {
		t.Fatalf("expected validation error")
	}

	typed, ok := AsValidationError(err)
	if !ok {
		t.Fatalf("expected structured validation error, got %T", err)
	}
	if typed.Issues[0].Kind != "unknown_field" {
		t.Fatalf("expected unknown_field issue, got %+v", typed.Issues)
	}
	if len(typed.RepairHint.DropFields) != 1 || typed.RepairHint.DropFields[0] != "requirement.unknown" {
		t.Fatalf("expected dropFields repair hint, got %+v", typed.RepairHint)
	}
	if len(typed.RepairHint.FallbackFields) == 0 {
		t.Fatalf("expected fallback fields to be populated, got %+v", typed.RepairHint)
	}
}

func TestNormalizeDropsIllegalFieldsSortsAndFilters(t *testing.T) {
	schema := domain.QuerySchema{
		Topic:        "requirement",
		Entity:       "requirement",
		RendererType: "data-grid/v1",
		DataShape:    "requirement-records",
		Mode:         "record",
		Fields: []domain.QueryField{
			{Key: "requirement.title"},
			{Key: "requirement.title"},
			{Key: "requirement.unknown"},
		},
		Filters: []domain.QueryFilter{
			{Field: "requirement.status", Op: "eq", Value: "planned"},
			{Field: "requirement.unknown", Op: "eq", Value: "x"},
		},
		Sort: []domain.QuerySort{
			{Field: "requirement.plannedStartDate", Direction: "asc"},
			{Field: "requirement.unknown", Direction: "desc"},
		},
		Pagination: &domain.QueryPagination{Page: 0, PageSize: 300},
	}

	normalized := Normalize(schema)

	if len(normalized.Fields) < 2 {
		t.Fatalf("expected required fields to be restored, got %+v", normalized.Fields)
	}
	if normalized.Fields[0].Key != "requirement.title" || normalized.Fields[1].Key != "requirement.status" {
		t.Fatalf("expected normalized fields to start with required fields, got %+v", normalized.Fields)
	}
	if len(normalized.Sort) != 1 || normalized.Sort[0].Field != "requirement.plannedStartDate" {
		t.Fatalf("expected illegal sorts to be dropped, got %+v", normalized.Sort)
	}
	if len(normalized.Filters) != 1 || normalized.Filters[0].Field != "requirement.status" {
		t.Fatalf("expected illegal filters to be dropped, got %+v", normalized.Filters)
	}
	if normalized.Pagination == nil || normalized.Pagination.Page != 1 || normalized.Pagination.PageSize != 200 {
		t.Fatalf("expected pagination to be clamped, got %+v", normalized.Pagination)
	}
}
