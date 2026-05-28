package compiler

import "github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"

type GraphRequest struct {
	QuerySchemaID string
	Topic         string
	Entity        string
	RendererType  string
	DataShape     string
	Fields        []string
	Filters       []domain.QueryFilter
	Sort          []domain.QuerySort
	Pagination    *domain.QueryPagination
}

func Compile(schema domain.QuerySchema) GraphRequest {
	fields := make([]string, 0, len(schema.Fields))
	for _, field := range schema.Fields {
		fields = append(fields, field.Key)
	}

	return GraphRequest{
		QuerySchemaID: schema.ID,
		Topic:         schema.Topic,
		Entity:        schema.Entity,
		RendererType:  schema.RendererType,
		DataShape:     schema.DataShape,
		Fields:        fields,
		Filters:       schema.Filters,
		Sort:          schema.Sort,
		Pagination:    schema.Pagination,
	}
}
