package queryschema

import (
	"fmt"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/catalog"
)

const maxFieldCount = 16

type ValidationIssue struct {
	Kind    string `json:"kind"`
	Field   string `json:"field,omitempty"`
	Op      string `json:"op,omitempty"`
	Message string `json:"message"`
}

type RepairHint struct {
	DropFields       []string `json:"dropFields,omitempty"`
	DropSortFields   []string `json:"dropSortFields,omitempty"`
	DropFilterFields []string `json:"dropFilterFields,omitempty"`
	FallbackFields   []string `json:"fallbackFields,omitempty"`
}

type ValidationError struct {
	Issues     []ValidationIssue `json:"details"`
	RepairHint *RepairHint       `json:"repairHint,omitempty"`
}

func (e *ValidationError) Error() string {
	if len(e.Issues) == 0 {
		return "invalid query schema"
	}
	return e.Issues[0].Message
}

func AsValidationError(err error) (*ValidationError, bool) {
	typed, ok := err.(*ValidationError)
	return typed, ok
}

func invalid(issue ValidationIssue, hint *RepairHint) error {
	return &ValidationError{
		Issues:     []ValidationIssue{issue},
		RepairHint: hint,
	}
}

func Validate(schema domain.QuerySchema) error {
	if !catalog.SupportsTopicEntity(schema.Topic, schema.Entity) {
		return invalid(ValidationIssue{
			Kind:    "unsupported_topic_entity",
			Message: fmt.Sprintf("unsupported workbench query topic/entity: %s/%s", schema.Topic, schema.Entity),
		}, nil)
	}
	if !catalog.IsRendererSupported(schema.RendererType, schema.DataShape, schema.Entity) {
		return invalid(ValidationIssue{
			Kind:    "unsupported_renderer",
			Message: fmt.Sprintf("unsupported renderer/dataShape: %s/%s", schema.RendererType, schema.DataShape),
		}, &RepairHint{FallbackFields: catalog.RequiredFields(schema.RendererType, schema.DataShape, schema.Entity)})
	}
	if schema.Mode != "record" {
		return invalid(ValidationIssue{
			Kind:    "unsupported_mode",
			Message: "phase-1 workbench only supports record mode",
		}, nil)
	}
	if len(schema.Relations) > 0 || len(schema.GroupBy) > 0 || len(schema.Metrics) > 0 {
		return invalid(ValidationIssue{
			Kind:    "unsupported_feature",
			Message: "phase-1 workbench does not support relations/groupBy/metrics",
		}, nil)
	}
	if len(schema.Fields) == 0 {
		return invalid(ValidationIssue{
			Kind:    "missing_fields",
			Message: "query requires at least one field",
		}, &RepairHint{FallbackFields: catalog.RequiredFields(schema.RendererType, schema.DataShape, schema.Entity)})
	}
	if len(schema.Fields) > maxFieldCount {
		return invalid(ValidationIssue{
			Kind:    "field_limit_exceeded",
			Message: fmt.Sprintf("query exceeds maximum field count %d", maxFieldCount),
		}, &RepairHint{FallbackFields: catalog.RequiredFields(schema.RendererType, schema.DataShape, schema.Entity)})
	}

	seen := map[string]struct{}{}
	for _, field := range schema.Fields {
		definition := catalog.FindField(field.Key)
		if definition == nil || !definition.Readable {
			return invalid(ValidationIssue{
				Kind:    "unknown_field",
				Field:   field.Key,
				Message: fmt.Sprintf("unknown or unreadable field %s", field.Key),
			}, &RepairHint{
				DropFields:     []string{field.Key},
				FallbackFields: catalog.RequiredFields(schema.RendererType, schema.DataShape, schema.Entity),
			})
		}
		if _, ok := seen[field.Key]; ok {
			return invalid(ValidationIssue{
				Kind:    "duplicate_field",
				Field:   field.Key,
				Message: fmt.Sprintf("duplicate field %s", field.Key),
			}, &RepairHint{DropFields: []string{field.Key}})
		}
		seen[field.Key] = struct{}{}
	}

	for _, filter := range schema.Filters {
		definition := catalog.FindField(filter.Field)
		if definition == nil {
			return invalid(ValidationIssue{
				Kind:    "invalid_filter_field",
				Field:   filter.Field,
				Message: fmt.Sprintf("unknown filter field %s", filter.Field),
			}, &RepairHint{DropFilterFields: []string{filter.Field}})
		}
		allowed := false
		for _, op := range definition.FilterableOps {
			if op == filter.Op {
				allowed = true
				break
			}
		}
		if !allowed {
			return invalid(ValidationIssue{
				Kind:    "invalid_filter_op",
				Field:   filter.Field,
				Op:      filter.Op,
				Message: fmt.Sprintf("filter op %s is not allowed for field %s", filter.Op, filter.Field),
			}, &RepairHint{DropFilterFields: []string{filter.Field}})
		}
	}

	for _, sort := range schema.Sort {
		definition := catalog.FindField(sort.Field)
		if definition == nil || !definition.Sortable {
			return invalid(ValidationIssue{
				Kind:    "invalid_sort_field",
				Field:   sort.Field,
				Message: fmt.Sprintf("field %s is not sortable", sort.Field),
			}, &RepairHint{DropSortFields: []string{sort.Field}})
		}
		if sort.Direction != "asc" && sort.Direction != "desc" {
			return invalid(ValidationIssue{
				Kind:    "invalid_sort_direction",
				Field:   sort.Field,
				Message: "sort direction must be asc or desc",
			}, &RepairHint{DropSortFields: []string{sort.Field}})
		}
	}

	if schema.Pagination != nil {
		if schema.Pagination.Page < 1 || schema.Pagination.PageSize < 1 {
			return invalid(ValidationIssue{
				Kind:    "invalid_pagination",
				Message: "pagination values must be positive",
			}, nil)
		}
		if schema.Pagination.PageSize > 200 {
			return invalid(ValidationIssue{
				Kind:    "invalid_pagination",
				Message: "pageSize exceeds 200",
			}, nil)
		}
	}

	return nil
}
