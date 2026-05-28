package catalog

import "github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"

const (
	RequirementEntity       = "requirement"
	RequirementTopic        = "requirement"
	TaskEntity              = "task"
	TaskTopic               = "task"
	MilestoneEntity         = "milestone"
	MilestoneTopic          = "milestone"
	RiskEntity              = "risk"
	RiskTopic               = "risk"
	IssueEntity             = "issue"
	IssueTopic              = "issue"
	DataGridRenderer        = "data-grid/v1"
	GanttRenderer           = "gantt/v1"
	KanbanRenderer          = "kanban/v1"
	RequirementDataShape    = "requirement-records"
	TaskDataShape           = "task-records"
	MilestoneDataShape      = "milestone-records"
	RiskDataShape           = "risk-records"
	IssueDataShape          = "issue-records"
	RequirementScheduleData = "requirement-schedule"
	RequirementBoardData    = "requirement-board"
	RequirementBlockType    = "requirement-table"
	TaskBlockType           = "task-table"
	MilestoneBlockType      = "milestone-table"
	RiskBlockType           = "risk-table"
	IssueBlockType          = "issue-table"
	RequirementGanttBlock   = "requirement-gantt"
	RequirementKanbanBlock  = "requirement-kanban"
	UpdateFieldsDelta       = "update_fields"
	MoveScheduleDelta       = "move_schedule"
	TransitionStatusDelta   = "transition_status"
)

func RequirementFieldCatalog() []domain.FieldDefinition {
	ownerOptions := []domain.FieldOption{
		{Label: "张三", Value: "u1"},
		{Label: "李四", Value: "u2"},
	}

	return []domain.FieldDefinition{
		field("requirement.id", "需求ID", "string", "pmo_requirement.id", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("requirement.title", "需求名称", "string", "pmo_requirement.title", true, true, textEditor("输入需求名称"), nil, []string{DataGridRenderer}),
		field("requirement.priority", "优先级", "enum", "pmo_requirement.priority", true, true, selectEditor([]string{"P0", "P1", "P2"}), []string{"P0", "P1", "P2"}, []string{DataGridRenderer}),
		field("requirement.status", "状态", "enum", "pmo_requirement.status", true, true, selectEditor([]string{"planned", "in_progress", "review", "done"}), []string{"planned", "in_progress", "review", "done"}, []string{DataGridRenderer}),
		field("requirement.progress", "进度(%)", "integer", "pmo_requirement.progress", true, true, textEditor("0-100"), nil, []string{DataGridRenderer}),
		field("requirement.plannedStartDate", "开始日期", "date", "pmo_requirement.planned_start_date", true, true, textEditor("YYYY-MM-DD"), nil, []string{DataGridRenderer, GanttRenderer}),
		field("requirement.plannedEndDate", "结束日期", "date", "pmo_requirement.planned_end_date", true, true, textEditor("YYYY-MM-DD"), nil, []string{DataGridRenderer, GanttRenderer, KanbanRenderer}),
		field("requirement.owner.displayName", "负责人", "string", "user_account.display_name", true, false, readonlyEditor(), nil, []string{DataGridRenderer, GanttRenderer, KanbanRenderer}),
		field("requirement.owner.email", "负责人邮箱", "string", "user_account.email", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("requirement.ownerId", "负责人ID", "relation", "pmo_requirement.owner_id", false, true, &domain.EditorDefinition{
			Type:    "select",
			Options: ownerOptions,
		}, nil, []string{DataGridRenderer}),
		field("requirement.project.name", "所属项目", "string", "pmo_project.name", true, false, readonlyEditor(), nil, []string{DataGridRenderer, GanttRenderer, KanbanRenderer}),
	}
}

func TaskFieldCatalog() []domain.FieldDefinition {
	return []domain.FieldDefinition{
		field("task.id", "任务ID", "string", "pmo_task.id", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("task.title", "任务名称", "string", "pmo_task.title", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("task.status", "状态", "enum", "pmo_task.status", true, false, readonlyEditor(), []string{"todo", "in_progress", "blocked", "done"}, []string{DataGridRenderer}),
		field("task.priority", "优先级", "enum", "pmo_task.priority", true, false, readonlyEditor(), []string{"P0", "P1", "P2"}, []string{DataGridRenderer}),
		field("task.assignee.displayName", "负责人", "string", "user_account.display_name", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("task.project.name", "所属项目", "string", "pmo_project.name", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("task.plannedStartDate", "开始日期", "date", "pmo_task.planned_start_date", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("task.plannedEndDate", "结束日期", "date", "pmo_task.planned_end_date", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("task.progress", "进度(%)", "integer", "pmo_task.progress", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
	}
}

func MilestoneFieldCatalog() []domain.FieldDefinition {
	return []domain.FieldDefinition{
		field("milestone.id", "里程碑ID", "string", "pmo_milestone.id", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("milestone.title", "里程碑名称", "string", "pmo_milestone.title", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("milestone.description", "描述", "text", "pmo_milestone.description", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("milestone.status", "状态", "enum", "pmo_milestone.status", true, false, readonlyEditor(), []string{"planned", "at_risk", "done"}, []string{DataGridRenderer}),
		field("milestone.owner.displayName", "负责人", "string", "user_account.display_name", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("milestone.project.name", "所属项目", "string", "pmo_project.name", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("milestone.dueDate", "截止日期", "date", "pmo_milestone.due_date", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("milestone.progress", "进度(%)", "integer", "pmo_milestone.progress", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("milestone.order", "顺序", "integer", "pmo_milestone.display_order", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
	}
}

func RiskFieldCatalog() []domain.FieldDefinition {
	return []domain.FieldDefinition{
		field("risk.id", "风险ID", "string", "risk.id", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("risk.title", "风险标题", "string", "risk.title", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("risk.status", "状态", "enum", "risk.status", true, false, readonlyEditor(), []string{"open", "mitigated", "closed"}, []string{DataGridRenderer}),
		field("risk.level", "等级", "enum", "risk.level", true, false, readonlyEditor(), []string{"low", "medium", "high"}, []string{DataGridRenderer}),
		field("risk.category", "类别", "string", "risk.category", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("risk.owner.displayName", "负责人", "string", "user_account.display_name", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("risk.project.name", "所属项目", "string", "pmo_project.name", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("risk.probability", "概率", "integer", "risk.probability", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("risk.impact", "影响", "integer", "risk.impact", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("risk.dueDate", "截止日期", "date", "risk.due_date", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
	}
}

func IssueFieldCatalog() []domain.FieldDefinition {
	return []domain.FieldDefinition{
		field("issue.id", "问题ID", "string", "issue.id", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("issue.title", "问题标题", "string", "issue.title", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("issue.description", "描述", "text", "issue.description", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("issue.status", "状态", "enum", "issue.status", true, false, readonlyEditor(), []string{"open", "resolved", "closed"}, []string{DataGridRenderer}),
		field("issue.severity", "严重程度", "enum", "issue.severity", true, false, readonlyEditor(), []string{"low", "medium", "high"}, []string{DataGridRenderer}),
		field("issue.owner.displayName", "负责人", "string", "user_account.display_name", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("issue.project.name", "所属项目", "string", "pmo_project.name", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("issue.identifiedAt", "发现时间", "date", "issue.identified_at", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
		field("issue.rootCause", "根因", "text", "issue.root_cause", true, false, readonlyEditor(), nil, []string{DataGridRenderer}),
	}
}

func WorkbenchCatalog() domain.WorkbenchCatalogResponse {
	fields := append([]domain.FieldDefinition{}, RequirementFieldCatalog()...)
	fields = append(fields, TaskFieldCatalog()...)
	fields = append(fields, MilestoneFieldCatalog()...)
	fields = append(fields, RiskFieldCatalog()...)
	fields = append(fields, IssueFieldCatalog()...)

	return domain.WorkbenchCatalogResponse{
		Entities: []domain.WorkbenchCatalogEntity{
			{Topic: RequirementTopic, Entity: RequirementEntity, BlockTypes: []string{RequirementBlockType, RequirementGanttBlock, RequirementKanbanBlock}},
			{Topic: TaskTopic, Entity: TaskEntity, BlockTypes: []string{TaskBlockType}},
			{Topic: MilestoneTopic, Entity: MilestoneEntity, BlockTypes: []string{MilestoneBlockType}},
			{Topic: RiskTopic, Entity: RiskEntity, BlockTypes: []string{RiskBlockType}},
			{Topic: IssueTopic, Entity: IssueEntity, BlockTypes: []string{IssueBlockType}},
		},
		Fields: fields,
		Renderers: []domain.RendererDefinition{
			{
				RendererType:      DataGridRenderer,
				DataShape:         RequirementDataShape,
				SupportedEntities: []string{RequirementEntity},
				RequiredFieldSets: [][]string{{"requirement.title", "requirement.status"}},
				OptionalFieldSets: [][]string{{"requirement.priority", "requirement.owner.displayName", "requirement.owner.email", "requirement.project.name", "requirement.plannedStartDate", "requirement.plannedEndDate", "requirement.progress"}},
				SupportedActions:  []string{"cell_edit_committed", "request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable":    true,
					"columnAdd":   true,
					"serverQuery": true,
				},
			},
			{
				RendererType:      GanttRenderer,
				DataShape:         RequirementScheduleData,
				SupportedEntities: []string{RequirementEntity},
				RequiredFieldSets: [][]string{{"requirement.title", "requirement.plannedStartDate", "requirement.plannedEndDate"}},
				OptionalFieldSets: [][]string{{"requirement.status", "requirement.owner.displayName", "requirement.project.name", "requirement.progress"}},
				SupportedActions:  []string{"schedule_move_committed"},
				Capabilities: map[string]bool{
					"editable":    true,
					"serverQuery": true,
					"reschedule":  true,
				},
			},
			{
				RendererType:      KanbanRenderer,
				DataShape:         RequirementBoardData,
				SupportedEntities: []string{RequirementEntity},
				RequiredFieldSets: [][]string{{"requirement.title", "requirement.status"}},
				OptionalFieldSets: [][]string{{"requirement.priority", "requirement.owner.displayName", "requirement.project.name", "requirement.plannedEndDate", "requirement.progress"}},
				SupportedActions:  []string{"kanban_card_transitioned"},
				Capabilities: map[string]bool{
					"editable":    true,
					"serverQuery": true,
					"laneMove":    true,
				},
			},
			{
				RendererType:      DataGridRenderer,
				DataShape:         TaskDataShape,
				SupportedEntities: []string{TaskEntity},
				RequiredFieldSets: [][]string{{"task.title", "task.status"}},
				OptionalFieldSets: [][]string{{"task.priority", "task.assignee.displayName", "task.project.name", "task.plannedStartDate", "task.plannedEndDate", "task.progress"}},
				SupportedActions:  []string{"request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable":    false,
					"columnAdd":   true,
					"serverQuery": true,
				},
			},
			{
				RendererType:      DataGridRenderer,
				DataShape:         MilestoneDataShape,
				SupportedEntities: []string{MilestoneEntity},
				RequiredFieldSets: [][]string{{"milestone.title", "milestone.status"}},
				OptionalFieldSets: [][]string{{"milestone.owner.displayName", "milestone.project.name", "milestone.dueDate", "milestone.progress", "milestone.order", "milestone.description"}},
				SupportedActions:  []string{"request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable":    false,
					"columnAdd":   true,
					"serverQuery": true,
				},
			},
			{
				RendererType:      DataGridRenderer,
				DataShape:         RiskDataShape,
				SupportedEntities: []string{RiskEntity},
				RequiredFieldSets: [][]string{{"risk.title", "risk.status"}},
				OptionalFieldSets: [][]string{{"risk.level", "risk.category", "risk.owner.displayName", "risk.project.name", "risk.probability", "risk.impact", "risk.dueDate"}},
				SupportedActions:  []string{"request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable":    false,
					"columnAdd":   true,
					"serverQuery": true,
				},
			},
			{
				RendererType:      DataGridRenderer,
				DataShape:         IssueDataShape,
				SupportedEntities: []string{IssueEntity},
				RequiredFieldSets: [][]string{{"issue.title", "issue.status"}},
				OptionalFieldSets: [][]string{{"issue.severity", "issue.owner.displayName", "issue.project.name", "issue.identifiedAt", "issue.rootCause", "issue.description"}},
				SupportedActions:  []string{"request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable":    false,
					"columnAdd":   true,
					"serverQuery": true,
				},
			},
		},
		Commands: []domain.CommandDefinition{
			{
				DeltaType:              UpdateFieldsDelta,
				Entity:                 RequirementEntity,
				WritableFields:         []string{"title", "priority", "status", "progress", "plannedStartDate", "plannedEndDate", "ownerId"},
				RequiredPermissions:    []string{"project.write"},
				RequiresPreview:        true,
				RequiresApprovalRule:   false,
				SupportedRendererTypes: []string{DataGridRenderer},
			},
			{
				DeltaType:              MoveScheduleDelta,
				Entity:                 RequirementEntity,
				WritableFields:         []string{"plannedStartDate", "plannedEndDate"},
				RequiredPermissions:    []string{"project.write"},
				RequiresPreview:        true,
				RequiresApprovalRule:   false,
				SupportedRendererTypes: []string{GanttRenderer},
			},
			{
				DeltaType:              TransitionStatusDelta,
				Entity:                 RequirementEntity,
				WritableFields:         []string{"status"},
				RequiredPermissions:    []string{"project.write"},
				RequiresPreview:        true,
				RequiresApprovalRule:   false,
				SupportedRendererTypes: []string{KanbanRenderer},
			},
		},
		Blocks: []domain.BlockDefinitionDescriptor{
			{
				BlockType:        RequirementBlockType,
				RendererType:     DataGridRenderer,
				DataShape:        RequirementDataShape,
				Entity:           RequirementEntity,
				SupportedActions: []string{"cell_edit_committed", "request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable":  true,
					"followup":  true,
					"requery":   true,
					"readwrite": true,
				},
			},
			{
				BlockType:        TaskBlockType,
				RendererType:     DataGridRenderer,
				DataShape:        TaskDataShape,
				Entity:           TaskEntity,
				SupportedActions: []string{"request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable": false,
					"followup": true,
					"requery":  true,
				},
			},
			{
				BlockType:        MilestoneBlockType,
				RendererType:     DataGridRenderer,
				DataShape:        MilestoneDataShape,
				Entity:           MilestoneEntity,
				SupportedActions: []string{"request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable": false,
					"followup": true,
					"requery":  true,
				},
			},
			{
				BlockType:        RiskBlockType,
				RendererType:     DataGridRenderer,
				DataShape:        RiskDataShape,
				Entity:           RiskEntity,
				SupportedActions: []string{"request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable": false,
					"followup": true,
					"requery":  true,
				},
			},
			{
				BlockType:        IssueBlockType,
				RendererType:     DataGridRenderer,
				DataShape:        IssueDataShape,
				Entity:           IssueEntity,
				SupportedActions: []string{"request_add_column", "request_sort_change", "request_filter_change", "row_selection_changed"},
				Capabilities: map[string]bool{
					"editable": false,
					"followup": true,
					"requery":  true,
				},
			},
			{
				BlockType:        RequirementGanttBlock,
				RendererType:     GanttRenderer,
				DataShape:        RequirementScheduleData,
				Entity:           RequirementEntity,
				SupportedActions: []string{"schedule_move_committed"},
				Capabilities: map[string]bool{
					"editable":   true,
					"followup":   true,
					"requery":    true,
					"reschedule": true,
				},
			},
			{
				BlockType:        RequirementKanbanBlock,
				RendererType:     KanbanRenderer,
				DataShape:        RequirementBoardData,
				Entity:           RequirementEntity,
				SupportedActions: []string{"kanban_card_transitioned"},
				Capabilities: map[string]bool{
					"editable":  true,
					"followup":  true,
					"requery":   true,
					"laneMove":  true,
					"readwrite": true,
				},
			},
		},
	}
}

func FindField(key string) *domain.FieldDefinition {
	for _, field := range WorkbenchCatalog().Fields {
		if field.Key == key {
			copy := field
			return &copy
		}
	}
	return nil
}

func SupportsTopicEntity(topic, entity string) bool {
	for _, item := range WorkbenchCatalog().Entities {
		if item.Topic == topic && item.Entity == entity {
			return true
		}
	}
	return false
}

func IsRendererSupported(rendererType, dataShape, entity string) bool {
	for _, renderer := range WorkbenchCatalog().Renderers {
		if renderer.RendererType != rendererType || renderer.DataShape != dataShape {
			continue
		}
		for _, supportedEntity := range renderer.SupportedEntities {
			if supportedEntity == entity {
				return true
			}
		}
	}
	return false
}

func RequiredFields(rendererType, dataShape, entity string) []string {
	for _, renderer := range WorkbenchCatalog().Renderers {
		if renderer.RendererType != rendererType || renderer.DataShape != dataShape {
			continue
		}
		supported := false
		for _, supportedEntity := range renderer.SupportedEntities {
			if supportedEntity == entity {
				supported = true
				break
			}
		}
		if !supported {
			continue
		}
		fields := make([]string, 0, len(renderer.RequiredFieldSets))
		for _, set := range renderer.RequiredFieldSets {
			fields = append(fields, set...)
		}
		return fields
	}
	return nil
}

func IsWritableField(field string) bool {
	for _, allowed := range []string{"title", "priority", "status", "progress", "plannedStartDate", "plannedEndDate", "ownerId"} {
		if field == allowed {
			return true
		}
	}
	return false
}

func field(
	key string,
	label string,
	valueType string,
	sourcePath string,
	readable bool,
	writable bool,
	editor *domain.EditorDefinition,
	enumValues []string,
	rendererTypes []string,
) domain.FieldDefinition {
	options := make([]domain.FieldOption, 0, len(enumValues))
	for _, value := range enumValues {
		options = append(options, domain.FieldOption{Label: value, Value: value})
	}

	filterableOps := []string{"eq", "neq"}
	if valueType == "string" || valueType == "text" || valueType == "enum" {
		filterableOps = append(filterableOps, "contains", "in")
	}
	if valueType == "integer" || valueType == "date" {
		filterableOps = append(filterableOps, "gte", "lte")
	}

	return domain.FieldDefinition{
		Key:                 key,
		Label:               label,
		ValueType:           valueType,
		SourcePath:          sourcePath,
		Readable:            readable,
		Writable:            writable,
		Sortable:            readable,
		FilterableOps:       filterableOps,
		Groupable:           false,
		AggregatableMetrics: []string{},
		RendererTypes:       rendererTypes,
		Editor:              editor,
		EnumOptions:         options,
	}
}

func textEditor(placeholder string) *domain.EditorDefinition {
	return &domain.EditorDefinition{Type: "text", Placeholder: placeholder}
}

func selectEditor(values []string) *domain.EditorDefinition {
	options := make([]domain.FieldOption, 0, len(values))
	for _, value := range values {
		options = append(options, domain.FieldOption{Label: value, Value: value})
	}
	return &domain.EditorDefinition{Type: "select", Options: options}
}

func readonlyEditor() *domain.EditorDefinition {
	return &domain.EditorDefinition{Type: "readonly"}
}
