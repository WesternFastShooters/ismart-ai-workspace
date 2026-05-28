package workbench

import (
	"context"
	"crypto/sha1"
	"encoding/hex"
	"encoding/json"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/service"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/adapters"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/catalog"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/compiler"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/delta"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/graph"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/queryschema"
)

type Service struct {
	catalogResponse domain.WorkbenchCatalogResponse
	graphExecutor   *graph.Executor
	deltaService    *delta.Service
}

func New(requirements *service.RequirementService, portfolio *service.PortfolioService) *Service {
	return &Service{
		catalogResponse: catalog.WorkbenchCatalog(),
		graphExecutor:   graph.NewExecutor(requirements, portfolio),
		deltaService:    delta.NewService(requirements),
	}
}

func (s *Service) Catalog(_ context.Context) domain.WorkbenchCatalogResponse {
	return s.catalogResponse
}

func (s *Service) Query(ctx context.Context, schema domain.QuerySchema) (domain.SlicePayload, error) {
	schema = queryschema.Normalize(schema)
	if schema.ID == "" {
		schema.ID = schemaID(schema)
	}
	if err := queryschema.Validate(schema); err != nil {
		return domain.SlicePayload{}, err
	}
	request := compiler.Compile(schema)
	switch schema.RendererType {
	case catalog.GanttRenderer:
		records, err := s.graphExecutor.ExecuteRequirementRecords(ctx, request)
		if err != nil {
			return domain.SlicePayload{}, err
		}
		return adapters.RequirementGanttPayload(schema.ID, request.Fields, records), nil
	case catalog.KanbanRenderer:
		records, err := s.graphExecutor.ExecuteRequirementRecords(ctx, request)
		if err != nil {
			return domain.SlicePayload{}, err
		}
		return adapters.RequirementKanbanPayload(schema.ID, records), nil
	default:
		rows, err := s.graphExecutor.ExecuteDataGrid(ctx, request)
		if err != nil {
			return domain.SlicePayload{}, err
		}
		return adapters.DataGridPayload(schema.ID, request.Entity, request.DataShape, request.Fields, rows), nil
	}
}

func (s *Service) PreviewDelta(ctx context.Context, actorID string, request domain.MutationPreviewRequest) (domain.MutationPreviewResponse, error) {
	if err := delta.Validate(request.Delta); err != nil {
		return domain.MutationPreviewResponse{}, err
	}
	return s.deltaService.Preview(ctx, actorID, request)
}

func (s *Service) ExecuteDelta(ctx context.Context, actorID string, request domain.MutationExecuteRequest) (domain.MutationResult, error) {
	if err := delta.Validate(request.Delta); err != nil {
		return domain.MutationResult{}, err
	}
	return s.deltaService.Execute(ctx, actorID, request)
}

func schemaID(schema domain.QuerySchema) string {
	payload, _ := json.Marshal(schema)
	sum := sha1.Sum(payload)
	return "qs_" + hex.EncodeToString(sum[:8])
}
