package delta

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"sync"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/service"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/commands"
)

type PreviewState struct {
	ActorID          string
	Delta            domain.MutationDelta
	CommandPreview   domain.CommandPreview
	AffectedVersions map[string]int
}

type Service struct {
	requirements *service.RequirementService

	mu          sync.Mutex
	previews    map[string]PreviewState
	idempotency map[string]domain.MutationResult
}

func NewService(requirements *service.RequirementService) *Service {
	return &Service{
		requirements: requirements,
		previews:     map[string]PreviewState{},
		idempotency:  map[string]domain.MutationResult{},
	}
}

func (s *Service) Preview(ctx context.Context, actorID string, request domain.MutationPreviewRequest) (domain.MutationPreviewResponse, error) {
	input, err := commands.CompileRequirementUpdate(request.Delta, actorID)
	if err != nil {
		return domain.MutationPreviewResponse{}, err
	}
	commandPreview, _, err := s.requirements.PreviewRequirementUpdate(ctx, actorID, input)
	if err != nil {
		return domain.MutationPreviewResponse{}, err
	}

	token := makeToken("preview")
	affectedVersions := map[string]int{
		input.ID: input.TargetVersion,
	}

	s.mu.Lock()
	s.previews[token] = PreviewState{
		ActorID:          actorID,
		Delta:            request.Delta,
		CommandPreview:   commandPreview,
		AffectedVersions: affectedVersions,
	}
	s.mu.Unlock()

	return domain.MutationPreviewResponse{
		PreviewToken:     token,
		CommandPreview:   commandPreview,
		AffectedVersions: affectedVersions,
		RequiresApproval: false,
	}, nil
}

func (s *Service) Execute(ctx context.Context, actorID string, request domain.MutationExecuteRequest) (domain.MutationResult, error) {
	if request.IdempotencyKey == "" {
		return domain.MutationResult{}, fmt.Errorf("idempotencyKey is required")
	}

	s.mu.Lock()
	if result, ok := s.idempotency[request.IdempotencyKey]; ok {
		s.mu.Unlock()
		return result, nil
	}
	preview, ok := s.previews[request.PreviewToken]
	s.mu.Unlock()
	if !ok {
		return domain.MutationResult{}, fmt.Errorf("preview token is invalid or expired")
	}
	if preview.ActorID != actorID {
		return domain.MutationResult{}, fmt.Errorf("preview token actor mismatch")
	}

	input, err := commands.CompileRequirementUpdate(request.Delta, actorID)
	if err != nil {
		return domain.MutationResult{}, err
	}
	updated, err := s.requirements.ExecuteRequirementUpdate(ctx, actorID, input)
	if err != nil {
		return domain.MutationResult{}, err
	}

	result := domain.MutationResult{
		CommandPreview: preview.CommandPreview,
		RefreshPolicy: domain.WorkspaceRefreshPolicy{
			Mode:          "requery",
			QuerySchemaID: request.Delta.Context.QuerySchemaID,
			WidgetID:      request.Delta.Context.WidgetID,
			WorkspaceID:   request.Delta.Context.WorkspaceID,
		},
		AffectedVersions: map[string]int{
			updated.ID: updated.Version,
		},
	}

	s.mu.Lock()
	s.idempotency[request.IdempotencyKey] = result
	delete(s.previews, request.PreviewToken)
	s.mu.Unlock()

	return result, nil
}

func makeToken(prefix string) string {
	buffer := make([]byte, 8)
	if _, err := rand.Read(buffer); err != nil {
		return prefix + "_fallback"
	}
	return prefix + "_" + hex.EncodeToString(buffer)
}
