package queryschema

import (
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/catalog"
)

func Normalize(schema domain.QuerySchema) domain.QuerySchema {
	fields := normalizeFields(schema)

	return domain.QuerySchema{
		ID:           schema.ID,
		Topic:        schema.Topic,
		Entity:       schema.Entity,
		RendererType: schema.RendererType,
		DataShape:    schema.DataShape,
		Mode:         schema.Mode,
		Fields:       fields,
		Filters:      normalizeFilters(schema.Filters),
		Sort:         normalizeSort(schema.Sort),
		Pagination:   normalizePagination(schema.Pagination),
		GroupBy:      schema.GroupBy,
		Metrics:      schema.Metrics,
		Relations:    schema.Relations,
	}
}

func normalizeFields(schema domain.QuerySchema) []domain.QueryField {
	required := catalog.RequiredFields(schema.RendererType, schema.DataShape, schema.Entity)
	allowed := map[string]struct{}{}
	for _, field := range catalog.WorkbenchCatalog().Fields {
		if field.Readable {
			allowed[field.Key] = struct{}{}
		}
	}

	result := make([]domain.QueryField, 0, len(schema.Fields))
	seen := map[string]struct{}{}

	appendField := func(key string) {
		if key == "" {
			return
		}
		if _, ok := seen[key]; ok {
			return
		}
		if _, ok := allowed[key]; !ok {
			return
		}
		seen[key] = struct{}{}
		result = append(result, domain.QueryField{Key: key})
	}

	for _, key := range required {
		appendField(key)
	}
	for _, field := range schema.Fields {
		appendField(field.Key)
		if len(result) >= maxFieldCount {
			return result[:maxFieldCount]
		}
	}
	if len(result) == 0 {
		for _, key := range required {
			appendField(key)
		}
	}
	if len(result) > maxFieldCount {
		return result[:maxFieldCount]
	}
	return result
}

func normalizeFilters(filters []domain.QueryFilter) []domain.QueryFilter {
	normalized := make([]domain.QueryFilter, 0, len(filters))
	for _, filter := range filters {
		definition := catalog.FindField(filter.Field)
		if definition == nil {
			continue
		}
		allowed := false
		for _, op := range definition.FilterableOps {
			if string(op) == filter.Op {
				allowed = true
				break
			}
		}
		if allowed {
			normalized = append(normalized, filter)
		}
	}
	return normalized
}

func normalizeSort(sort []domain.QuerySort) []domain.QuerySort {
	normalized := make([]domain.QuerySort, 0, len(sort))
	for _, item := range sort {
		definition := catalog.FindField(item.Field)
		if definition == nil || !definition.Sortable {
			continue
		}
		if item.Direction != "asc" && item.Direction != "desc" {
			continue
		}
		normalized = append(normalized, item)
	}
	return normalized
}

func normalizePagination(pagination *domain.QueryPagination) *domain.QueryPagination {
	if pagination == nil {
		return &domain.QueryPagination{Page: 1, PageSize: 50}
	}

	page := pagination.Page
	if page < 1 {
		page = 1
	}
	pageSize := pagination.PageSize
	if pageSize < 1 {
		pageSize = 1
	}
	if pageSize > 200 {
		pageSize = 200
	}

	return &domain.QueryPagination{
		Page:     page,
		PageSize: pageSize,
	}
}
