package service

import (
	"context"
	"fmt"
	"strings"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/repository"
)

type RequirementService struct {
	repo repository.RequirementRepository
}

type treeNode struct {
	item     domain.RequirementListItem
	children []*treeNode
}

func NewRequirementService(repo repository.RequirementRepository) *RequirementService {
	return &RequirementService{repo: repo}
}

func (s *RequirementService) QueryRequirements(ctx context.Context) (domain.RequirementPoolResponse, error) {
	records, err := s.repo.ListRequirementRecords(ctx)
	if err != nil {
		return domain.RequirementPoolResponse{}, err
	}
	items := make([]domain.RequirementListItem, 0, len(records))
	for _, record := range records {
		items = append(items, toRequirementListItem(record))
	}

	ganttItems := make([]domain.GanttTaskItem, len(items))
	copy(ganttItems, items)

	return domain.RequirementPoolResponse{
		Items:       items,
		GanttItems:  ganttItems,
		TreeItems:   buildRequirementTree(items),
		ChartItems:  buildRequirementChart(items),
		KanbanItems: items,
	}, nil
}

func (s *RequirementService) QueryRequirementRecords(ctx context.Context) ([]domain.RequirementRecord, error) {
	return s.repo.ListRequirementRecords(ctx)
}

func (s *RequirementService) GetRequirementRecord(ctx context.Context, requirementID string) (*domain.RequirementRecord, error) {
	return s.repo.GetRequirementRecord(ctx, requirementID)
}

func (s *RequirementService) ListUsers(ctx context.Context) ([]domain.UserEntity, error) {
	return s.repo.ListUsers(ctx)
}

func (s *RequirementService) ResolveWritableActor(ctx context.Context, actorID string) (string, error) {
	actorID = strings.TrimSpace(actorID)
	if actorID == "" {
		return "", nil
	}
	exists, err := s.repo.ActorExists(ctx, actorID)
	if err != nil {
		return "", err
	}
	if !exists {
		return "", fmt.Errorf("actor %s not found", actorID)
	}
	return actorID, nil
}

func (s *RequirementService) PreviewRequirementUpdate(
	ctx context.Context,
	actorID string,
	input domain.RequirementUpdateFieldsInput,
) (domain.CommandPreview, *domain.RequirementRecord, error) {
	if actorID == "" {
		return domain.CommandPreview{}, nil, fmt.Errorf("writable actor context is required")
	}

	current, err := s.repo.GetRequirementRecord(ctx, input.ID)
	if err != nil {
		return domain.CommandPreview{}, nil, err
	}
	if current == nil {
		return domain.CommandPreview{}, nil, fmt.Errorf("requirement %s not found", input.ID)
	}
	if input.TargetVersion != current.Version {
		return domain.CommandPreview{}, nil, fmt.Errorf("requirement %s version conflict", input.ID)
	}

	allowed, err := s.repo.CanWriteRequirement(ctx, actorID, input.ID)
	if err != nil {
		return domain.CommandPreview{}, nil, err
	}
	if !allowed {
		return domain.CommandPreview{}, nil, fmt.Errorf("actor %s cannot update requirement %s", actorID, input.ID)
	}

	changes := make([]domain.CommandPreviewChange, 0)
	appendChange := func(field string, before any, after any) {
		if before != after {
			changes = append(changes, domain.CommandPreviewChange{Field: field, Before: before, After: after})
		}
	}
	if input.Title != nil {
		appendChange("title", current.Title, *input.Title)
	}
	if input.Priority != nil {
		appendChange("priority", current.Priority, *input.Priority)
	}
	if input.Status != nil {
		appendChange("status", current.Status, *input.Status)
	}
	if input.PlannedStartDate != nil {
		appendChange("plannedStartDate", current.PlannedStartDate, *input.PlannedStartDate)
	}
	if input.PlannedEndDate != nil {
		appendChange("plannedEndDate", current.PlannedEndDate, *input.PlannedEndDate)
	}
	if input.Progress != nil {
		appendChange("progress", current.Progress, *input.Progress)
	}
	if input.OwnerID != nil {
		appendChange("ownerId", current.OwnerID, *input.OwnerID)
	}
	if len(changes) == 0 {
		return domain.CommandPreview{}, nil, fmt.Errorf("no legal writable changes supplied")
	}

	return domain.CommandPreview{
		DeltaType: "update_fields",
		Entity:    "requirement",
		TargetIDs: []string{input.ID},
		Summary:   fmt.Sprintf("更新需求 %s 的 %d 个字段", current.Title, len(changes)),
		Changes:   changes,
	}, current, nil
}

func (s *RequirementService) ExecuteRequirementUpdate(
	ctx context.Context,
	actorID string,
	input domain.RequirementUpdateFieldsInput,
) (*domain.RequirementRecord, error) {
	input.ActorID = actorID
	return s.repo.UpdateRequirementFields(ctx, input)
}

func buildRequirementTree(items []domain.RequirementListItem) []domain.TreeTableItem {
	nodeMap := make(map[string]*treeNode, len(items))
	rootNodes := make([]*treeNode, 0)

	for _, item := range items {
		copyItem := item
		nodeMap[item.ID] = &treeNode{
			item:     copyItem,
			children: []*treeNode{},
		}
	}

	for _, item := range items {
		node := nodeMap[item.ID]
		if item.ParentID != "" {
			if parent, ok := nodeMap[item.ParentID]; ok {
				parent.children = append(parent.children, node)
				continue
			}
		}
		rootNodes = append(rootNodes, node)
	}

	roots := make([]domain.TreeTableItem, 0, len(rootNodes))
	for _, node := range rootNodes {
		roots = append(roots, materializeTreeNode(node))
	}

	return roots
}

func materializeTreeNode(node *treeNode) domain.TreeTableItem {
	children := make([]domain.TreeTableItem, 0, len(node.children))
	for _, child := range node.children {
		children = append(children, materializeTreeNode(child))
	}

	return domain.TreeTableItem{
		RequirementListItem: node.item,
		Children:            children,
	}
}

func buildRequirementChart(items []domain.RequirementListItem) []domain.AnalyticChartDatum {
	return []domain.AnalyticChartDatum{
		{Label: "规划中", Value: countRequirementStatus(items, "planned")},
		{Label: "进行中", Value: countRequirementStatus(items, "in_progress")},
		{Label: "评审中", Value: countRequirementStatus(items, "review")},
		{Label: "已完成", Value: countRequirementStatus(items, "done")},
	}
}

func countRequirementStatus(items []domain.RequirementListItem, status string) int {
	total := 0
	for _, item := range items {
		if item.Status == status {
			total++
		}
	}
	return total
}

func toRequirementListItem(record domain.RequirementRecord) domain.RequirementListItem {
	return domain.RequirementListItem{
		ID:          record.ID,
		Title:       record.Title,
		Priority:    record.Priority,
		OwnerName:   record.OwnerDisplayName,
		ProjectName: record.ProjectName,
		StartDate:   record.PlannedStartDate,
		EndDate:     record.PlannedEndDate,
		Status:      record.Status,
		Progress:    record.Progress,
		ParentID:    record.ParentID,
	}
}
