package adapters

import (
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/workbench/catalog"
)

func DataGridPayload(schemaID string, entity string, dataShape string, fieldKeys []string, rows []domain.DataGridRow) domain.SlicePayload {
	columns := make([]domain.DataGridColumnSchema, 0, len(fieldKeys))
	for _, key := range fieldKeys {
		field := catalog.FindField(key)
		if field == nil {
			continue
		}
		columns = append(columns, domain.DataGridColumnSchema{
			Key:       key,
			Label:     field.Label,
			ValueType: field.ValueType,
			Editable:  field.Writable,
			Editor:    field.Editor,
		})
	}

	normalizedRows := make([]domain.DataGridRow, 0, len(rows))
	for _, row := range rows {
		values := map[string]any{}
		for _, key := range fieldKeys {
			values[key] = row.Values[key]
		}
		normalizedRows = append(normalizedRows, domain.DataGridRow{
			ID:      row.ID,
			Version: row.Version,
			Values:  values,
		})
	}

	return domain.SlicePayload{
		RendererType: catalog.DataGridRenderer,
		DataShape:    dataShape,
		Schema: map[string]any{
			"columns": columns,
		},
		Data: map[string]any{
			"rows": normalizedRows,
		},
		Capabilities: map[string]bool{
			"editable":    false,
			"columnAdd":   true,
			"serverQuery": true,
		},
		Meta: &domain.SlicePayloadMeta{
			QuerySchemaID: schemaID,
			Entity:        entity,
			TotalCount:    len(normalizedRows),
		},
	}
}

func RequirementDataGridPayload(schemaID string, fieldKeys []string, records []domain.RequirementRecord) domain.SlicePayload {
	rows := make([]domain.DataGridRow, 0, len(records))
	for _, record := range records {
		rows = append(rows, domain.DataGridRow{
			ID:      record.ID,
			Version: record.Version,
			Values: map[string]any{
				"requirement.id":                record.ID,
				"requirement.title":             record.Title,
				"requirement.priority":          record.Priority,
				"requirement.status":            record.Status,
				"requirement.progress":          record.Progress,
				"requirement.plannedStartDate":  record.PlannedStartDate,
				"requirement.plannedEndDate":    record.PlannedEndDate,
				"requirement.owner.displayName": record.OwnerDisplayName,
				"requirement.owner.email":       record.OwnerEmail,
				"requirement.ownerId":           record.OwnerID,
				"requirement.project.name":      record.ProjectName,
			},
		})
	}

	payload := DataGridPayload(schemaID, catalog.RequirementEntity, catalog.RequirementDataShape, fieldKeys, rows)
	payload.Capabilities["editable"] = true
	return payload
}

func RequirementGanttPayload(schemaID string, fieldKeys []string, records []domain.RequirementRecord) domain.SlicePayload {
	items := make([]map[string]any, 0, len(records))
	for _, record := range records {
		items = append(items, map[string]any{
			"id":          record.ID,
			"version":     record.Version,
			"title":       record.Title,
			"startDate":   record.PlannedStartDate,
			"endDate":     record.PlannedEndDate,
			"status":      record.Status,
			"ownerName":   record.OwnerDisplayName,
			"projectName": record.ProjectName,
			"progress":    record.Progress,
		})
	}

	return domain.SlicePayload{
		RendererType: catalog.GanttRenderer,
		DataShape:    catalog.RequirementScheduleData,
		Schema: map[string]any{
			"fields": fieldKeys,
		},
		Data: map[string]any{
			"items":        items,
			"dependencies": []map[string]any{},
		},
		Capabilities: map[string]bool{
			"editable":    true,
			"serverQuery": true,
			"reschedule":  true,
		},
		Meta: &domain.SlicePayloadMeta{
			QuerySchemaID: schemaID,
			Entity:        catalog.RequirementEntity,
			TotalCount:    len(items),
		},
	}
}

func RequirementKanbanPayload(schemaID string, records []domain.RequirementRecord) domain.SlicePayload {
	cards := make([]map[string]any, 0, len(records))
	for _, record := range records {
		cards = append(cards, map[string]any{
			"id":          record.ID,
			"version":     record.Version,
			"lane":        record.Status,
			"title":       record.Title,
			"priority":    record.Priority,
			"ownerName":   record.OwnerDisplayName,
			"projectName": record.ProjectName,
			"endDate":     record.PlannedEndDate,
			"progress":    record.Progress,
		})
	}

	lanes := []map[string]any{
		{"key": "planned", "title": "规划中", "statuses": []string{"planned"}},
		{"key": "in_progress", "title": "进行中", "statuses": []string{"in_progress"}},
		{"key": "review", "title": "评审中", "statuses": []string{"review"}},
		{"key": "done", "title": "已完成", "statuses": []string{"done"}},
	}

	return domain.SlicePayload{
		RendererType: catalog.KanbanRenderer,
		DataShape:    catalog.RequirementBoardData,
		Schema: map[string]any{
			"lanes": lanes,
		},
		Data: map[string]any{
			"cards": cards,
		},
		Capabilities: map[string]bool{
			"editable":    true,
			"serverQuery": true,
			"laneMove":    true,
		},
		Meta: &domain.SlicePayloadMeta{
			QuerySchemaID: schemaID,
			Entity:        catalog.RequirementEntity,
			TotalCount:    len(cards),
		},
	}
}
