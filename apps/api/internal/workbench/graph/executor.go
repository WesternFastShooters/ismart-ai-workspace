package graph

import (
	"context"
	"fmt"
	"sort"
	"strings"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/service"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/catalog"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/compiler"
)

type Executor struct {
	requirements *service.RequirementService
	portfolio    *service.PortfolioService
}

func NewExecutor(requirements *service.RequirementService, portfolio *service.PortfolioService) *Executor {
	return &Executor{
		requirements: requirements,
		portfolio:    portfolio,
	}
}

func (e *Executor) ExecuteRequirementRecords(ctx context.Context, request compiler.GraphRequest) ([]domain.RequirementRecord, error) {
	records, err := e.requirements.QueryRequirementRecords(ctx)
	if err != nil {
		return nil, err
	}

	filtered := make([]domain.RequirementRecord, 0, len(records))
	for _, record := range records {
		row := requirementRow(record)
		matches, err := matchesFilters(row, request.Filters)
		if err != nil {
			return nil, err
		}
		if matches {
			filtered = append(filtered, record)
		}
	}

	sort.SliceStable(filtered, func(i, j int) bool {
		return compareRowMaps(requirementRow(filtered[i]), requirementRow(filtered[j]), request.Sort)
	})

	if request.Pagination == nil {
		return filtered, nil
	}
	start := (request.Pagination.Page - 1) * request.Pagination.PageSize
	if start >= len(filtered) {
		return []domain.RequirementRecord{}, nil
	}
	end := min(len(filtered), start+request.Pagination.PageSize)
	return filtered[start:end], nil
}

func (e *Executor) ExecuteDataGrid(ctx context.Context, request compiler.GraphRequest) ([]domain.DataGridRow, error) {
	rows, err := e.loadRows(ctx, request.Entity)
	if err != nil {
		return nil, err
	}

	filtered := make([]domain.DataGridRow, 0, len(rows))
	for _, row := range rows {
		matches, err := matchesFilters(row.Values, request.Filters)
		if err != nil {
			return nil, err
		}
		if matches {
			filtered = append(filtered, row)
		}
	}

	sort.SliceStable(filtered, func(i, j int) bool {
		return compareRowMaps(filtered[i].Values, filtered[j].Values, request.Sort)
	})

	if request.Pagination == nil {
		return filtered, nil
	}
	start := (request.Pagination.Page - 1) * request.Pagination.PageSize
	if start >= len(filtered) {
		return []domain.DataGridRow{}, nil
	}
	end := min(len(filtered), start+request.Pagination.PageSize)
	return filtered[start:end], nil
}

func (e *Executor) loadRows(ctx context.Context, entity string) ([]domain.DataGridRow, error) {
	switch entity {
	case catalog.RequirementEntity:
		records, err := e.requirements.QueryRequirementRecords(ctx)
		if err != nil {
			return nil, err
		}
		rows := make([]domain.DataGridRow, 0, len(records))
		for _, record := range records {
			rows = append(rows, domain.DataGridRow{
				ID:      record.ID,
				Version: record.Version,
				Values:  requirementRow(record),
			})
		}
		return rows, nil
	case catalog.TaskEntity:
		items, err := e.portfolio.QueryTasks(ctx)
		if err != nil {
			return nil, err
		}
		rows := make([]domain.DataGridRow, 0, len(items))
		for _, item := range items {
			rows = append(rows, domain.DataGridRow{
				ID:     item.ID,
				Values: taskRow(item),
			})
		}
		return rows, nil
	case catalog.MilestoneEntity:
		items, err := e.portfolio.QueryMilestones(ctx)
		if err != nil {
			return nil, err
		}
		rows := make([]domain.DataGridRow, 0, len(items))
		for _, item := range items {
			rows = append(rows, domain.DataGridRow{
				ID:     item.ID,
				Values: milestoneRow(item),
			})
		}
		return rows, nil
	case catalog.RiskEntity:
		items, err := e.portfolio.QueryRisks(ctx)
		if err != nil {
			return nil, err
		}
		rows := make([]domain.DataGridRow, 0, len(items))
		for _, item := range items {
			rows = append(rows, domain.DataGridRow{
				ID:     item.ID,
				Values: riskRow(item),
			})
		}
		return rows, nil
	case catalog.IssueEntity:
		items, err := e.portfolio.QueryIssues(ctx)
		if err != nil {
			return nil, err
		}
		rows := make([]domain.DataGridRow, 0, len(items))
		for _, item := range items {
			rows = append(rows, domain.DataGridRow{
				ID:     item.ID,
				Values: issueRow(item),
			})
		}
		return rows, nil
	default:
		return nil, fmt.Errorf("unsupported data-grid entity %s", entity)
	}
}

func matchesFilters(values map[string]any, filters []domain.QueryFilter) (bool, error) {
	for _, filter := range filters {
		value := values[filter.Field]
		switch filter.Op {
		case "eq":
			if fmt.Sprint(value) != fmt.Sprint(filter.Value) {
				return false, nil
			}
		case "neq":
			if fmt.Sprint(value) == fmt.Sprint(filter.Value) {
				return false, nil
			}
		case "contains":
			if !strings.Contains(strings.ToLower(fmt.Sprint(value)), strings.ToLower(fmt.Sprint(filter.Value))) {
				return false, nil
			}
		case "in":
			typed, ok := filter.Value.([]any)
			if !ok {
				return false, fmt.Errorf("in filter expects array value")
			}
			matched := false
			for _, candidate := range typed {
				if fmt.Sprint(candidate) == fmt.Sprint(value) {
					matched = true
					break
				}
			}
			if !matched {
				return false, nil
			}
		case "gte":
			if fmt.Sprint(value) < fmt.Sprint(filter.Value) {
				return false, nil
			}
		case "lte":
			if fmt.Sprint(value) > fmt.Sprint(filter.Value) {
				return false, nil
			}
		default:
			return false, fmt.Errorf("unsupported filter op %s", filter.Op)
		}
	}
	return true, nil
}

func compareRowMaps(left map[string]any, right map[string]any, sorts []domain.QuerySort) bool {
	for _, sortSpec := range sorts {
		lv := fmt.Sprint(left[sortSpec.Field])
		rv := fmt.Sprint(right[sortSpec.Field])
		if lv == rv {
			continue
		}
		if sortSpec.Direction == "desc" {
			return lv > rv
		}
		return lv < rv
	}
	return fmt.Sprint(left["id"]) < fmt.Sprint(right["id"])
}

func requirementRow(record domain.RequirementRecord) map[string]any {
	return map[string]any{
		"id":                              record.ID,
		"requirement.id":                  record.ID,
		"requirement.title":               record.Title,
		"requirement.priority":            record.Priority,
		"requirement.status":              record.Status,
		"requirement.progress":            record.Progress,
		"requirement.plannedStartDate":    record.PlannedStartDate,
		"requirement.plannedEndDate":      record.PlannedEndDate,
		"requirement.owner.displayName":   record.OwnerDisplayName,
		"requirement.owner.email":         record.OwnerEmail,
		"requirement.ownerId":             record.OwnerID,
		"requirement.project.name":        record.ProjectName,
	}
}

func taskRow(item domain.TaskListItem) map[string]any {
	return map[string]any{
		"id":                           item.ID,
		"task.id":                      item.ID,
		"task.title":                   item.Title,
		"task.status":                  item.Status,
		"task.priority":                item.Priority,
		"task.assignee.displayName":    item.AssigneeName,
		"task.project.name":            item.ProjectName,
		"task.plannedStartDate":        item.StartDate,
		"task.plannedEndDate":          item.DueDate,
		"task.progress":                item.Progress,
	}
}

func milestoneRow(item domain.MilestoneListItem) map[string]any {
	return map[string]any{
		"id":                             item.ID,
		"milestone.id":                   item.ID,
		"milestone.title":                item.Title,
		"milestone.description":          item.Description,
		"milestone.status":               item.Status,
		"milestone.owner.displayName":    item.OwnerName,
		"milestone.project.name":         item.ProjectName,
		"milestone.dueDate":              item.DueDate,
		"milestone.progress":             item.Progress,
		"milestone.order":                item.Order,
	}
}

func riskRow(item domain.RiskListItem) map[string]any {
	return map[string]any{
		"id":                         item.ID,
		"risk.id":                    item.ID,
		"risk.title":                 item.Title,
		"risk.status":                item.Status,
		"risk.level":                 item.Level,
		"risk.category":              item.Category,
		"risk.owner.displayName":     item.OwnerName,
		"risk.project.name":          item.ProjectName,
		"risk.probability":           item.Probability,
		"risk.impact":                item.Impact,
		"risk.dueDate":               item.DueDate,
	}
}

func issueRow(item domain.IssueListItem) map[string]any {
	return map[string]any{
		"id":                           item.ID,
		"issue.id":                     item.ID,
		"issue.title":                  item.Title,
		"issue.description":            item.Description,
		"issue.status":                 item.Status,
		"issue.severity":               item.Severity,
		"issue.owner.displayName":      item.OwnerName,
		"issue.project.name":           item.ProjectName,
		"issue.identifiedAt":           item.IdentifiedAt,
		"issue.rootCause":              item.RootCause,
	}
}

func min(left, right int) int {
	if left < right {
		return left
	}
	return right
}
