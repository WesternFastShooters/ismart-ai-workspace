package domain

type QueryField struct {
	Key string `json:"key"`
}

type QueryFilter struct {
	Field string `json:"field"`
	Op    string `json:"op"`
	Value any    `json:"value"`
}

type QuerySort struct {
	Field     string `json:"field"`
	Direction string `json:"direction"`
}

type QueryPagination struct {
	Page     int `json:"page"`
	PageSize int `json:"pageSize"`
}

type QueryGroupBy struct {
	Field string `json:"field"`
}

type QueryMetric struct {
	Type  string `json:"type"`
	Field string `json:"field,omitempty"`
	As    string `json:"as"`
}

type QueryRelation struct {
	Key    string       `json:"key"`
	Fields []QueryField `json:"fields"`
}

type QuerySchema struct {
	ID           string           `json:"id,omitempty"`
	Topic        string           `json:"topic"`
	Entity       string           `json:"entity"`
	RendererType string           `json:"rendererType"`
	DataShape    string           `json:"dataShape"`
	Mode         string           `json:"mode"`
	Fields       []QueryField     `json:"fields,omitempty"`
	Filters      []QueryFilter    `json:"filters,omitempty"`
	Sort         []QuerySort      `json:"sort,omitempty"`
	Pagination   *QueryPagination `json:"pagination,omitempty"`
	GroupBy      []QueryGroupBy   `json:"groupBy,omitempty"`
	Metrics      []QueryMetric    `json:"metrics,omitempty"`
	Relations    []QueryRelation  `json:"relations,omitempty"`
}

type FieldOption struct {
	Label string `json:"label"`
	Value string `json:"value"`
}

type EditorDefinition struct {
	Type        string        `json:"type"`
	Placeholder string        `json:"placeholder,omitempty"`
	Options     []FieldOption `json:"options,omitempty"`
}

type FieldDefinition struct {
	Key                 string            `json:"key"`
	Label               string            `json:"label"`
	ValueType           string            `json:"valueType"`
	SourcePath          string            `json:"sourcePath"`
	Readable            bool              `json:"readable"`
	Writable            bool              `json:"writable"`
	Sortable            bool              `json:"sortable"`
	FilterableOps       []string          `json:"filterableOps"`
	Groupable           bool              `json:"groupable"`
	AggregatableMetrics []string          `json:"aggregatableMetrics"`
	RendererTypes       []string          `json:"rendererTypes"`
	Editor              *EditorDefinition `json:"editor,omitempty"`
	EnumOptions         []FieldOption     `json:"enumOptions,omitempty"`
	RelationKey         string            `json:"relationKey,omitempty"`
}

type RendererDefinition struct {
	RendererType      string          `json:"rendererType"`
	DataShape         string          `json:"dataShape"`
	SupportedEntities []string        `json:"supportedEntities"`
	RequiredFieldSets [][]string      `json:"requiredFieldSets"`
	OptionalFieldSets [][]string      `json:"optionalFieldSets"`
	SupportedActions  []string        `json:"supportedActions"`
	Capabilities      map[string]bool `json:"capabilities"`
}

type CommandDefinition struct {
	DeltaType              string   `json:"deltaType"`
	Entity                 string   `json:"entity"`
	WritableFields         []string `json:"writableFields"`
	RequiredPermissions    []string `json:"requiredPermissions"`
	RequiresPreview        bool     `json:"requiresPreview"`
	RequiresApprovalRule   bool     `json:"requiresApprovalRule"`
	SupportedRendererTypes []string `json:"supportedRendererTypes"`
}

type BlockDefinitionDescriptor struct {
	BlockType        string          `json:"blockType"`
	RendererType     string          `json:"rendererType"`
	DataShape        string          `json:"dataShape"`
	Entity           string          `json:"entity"`
	SupportedActions []string        `json:"supportedActions"`
	Capabilities     map[string]bool `json:"capabilities"`
}

type WorkbenchCatalogEntity struct {
	Topic      string   `json:"topic"`
	Entity     string   `json:"entity"`
	BlockTypes []string `json:"blockTypes"`
}

type WorkbenchCatalogResponse struct {
	Entities  []WorkbenchCatalogEntity    `json:"entities"`
	Fields    []FieldDefinition           `json:"fields"`
	Renderers []RendererDefinition        `json:"renderers"`
	Commands  []CommandDefinition         `json:"commands"`
	Blocks    []BlockDefinitionDescriptor `json:"blocks"`
}

type DataGridColumnSchema struct {
	Key       string            `json:"key"`
	Label     string            `json:"label"`
	ValueType string            `json:"valueType"`
	Editable  bool              `json:"editable"`
	Width     int               `json:"width,omitempty"`
	Editor    *EditorDefinition `json:"editor,omitempty"`
}

type DataGridRow struct {
	ID      string         `json:"id"`
	Version int            `json:"version,omitempty"`
	Values  map[string]any `json:"values"`
}

type SlicePayloadMeta struct {
	QuerySchemaID string `json:"querySchemaId,omitempty"`
	Entity        string `json:"entity,omitempty"`
	TotalCount    int    `json:"totalCount,omitempty"`
}

type SlicePayload struct {
	RendererType string            `json:"rendererType"`
	DataShape    string            `json:"dataShape"`
	Schema       map[string]any    `json:"schema"`
	Data         map[string]any    `json:"data"`
	Capabilities map[string]bool   `json:"capabilities"`
	Meta         *SlicePayloadMeta `json:"meta,omitempty"`
}

type BlockActionTarget struct {
	Entity string   `json:"entity"`
	ID     string   `json:"id,omitempty"`
	IDs    []string `json:"ids,omitempty"`
	Field  string   `json:"field,omitempty"`
}

type BlockAction struct {
	ActionType   string            `json:"actionType"`
	RendererType string            `json:"rendererType"`
	DataShape    string            `json:"dataShape"`
	WidgetID     string            `json:"widgetId"`
	WorkspaceID  string            `json:"workspaceId,omitempty"`
	Target       BlockActionTarget `json:"target"`
	Payload      map[string]any    `json:"payload"`
}

type MutationDeltaTarget struct {
	IDs []string `json:"ids"`
}

type MutationDeltaConcurrency struct {
	TargetVersions map[string]int `json:"targetVersions"`
	Policy         string         `json:"policy"`
}

type MutationDeltaContext struct {
	Topic         string `json:"topic"`
	RendererType  string `json:"rendererType"`
	DataShape     string `json:"dataShape"`
	WidgetID      string `json:"widgetId,omitempty"`
	WorkspaceID   string `json:"workspaceId,omitempty"`
	QuerySchemaID string `json:"querySchemaId,omitempty"`
}

type MutationDelta struct {
	RequestID   string                    `json:"requestId,omitempty"`
	DeltaType   string                    `json:"deltaType"`
	Entity      string                    `json:"entity"`
	Target      MutationDeltaTarget       `json:"target"`
	Changes     map[string]any            `json:"changes"`
	Concurrency *MutationDeltaConcurrency `json:"concurrency,omitempty"`
	Context     MutationDeltaContext      `json:"context"`
}

type CommandPreviewChange struct {
	Field  string `json:"field"`
	Before any    `json:"before"`
	After  any    `json:"after"`
}

type CommandPreview struct {
	DeltaType string                 `json:"deltaType"`
	Entity    string                 `json:"entity"`
	TargetIDs []string               `json:"targetIds"`
	Summary   string                 `json:"summary"`
	Changes   []CommandPreviewChange `json:"changes"`
}

type WorkspacePatchOperation struct {
	Op          string            `json:"op"`
	WorkspaceID string            `json:"workspaceId"`
	WidgetID    string            `json:"widgetId,omitempty"`
	Region      string            `json:"region,omitempty"`
	Widget      map[string]any    `json:"widget,omitempty"`
	Items       []any             `json:"items,omitempty"`
	Meta        map[string]string `json:"meta,omitempty"`
}

type WorkspacePatch struct {
	Patches []WorkspacePatchOperation `json:"patches"`
}

type WorkspaceRefreshPolicy struct {
	Mode          string        `json:"mode"`
	QuerySchemaID string        `json:"querySchemaId,omitempty"`
	WidgetID      string        `json:"widgetId,omitempty"`
	WorkspaceID   string        `json:"workspaceId,omitempty"`
	SlicePayload  *SlicePayload `json:"slicePayload,omitempty"`
}

type MutationPreviewRequest struct {
	Delta MutationDelta `json:"delta"`
}

type MutationPreviewResponse struct {
	PreviewToken       string          `json:"previewToken"`
	CommandPreview     CommandPreview  `json:"commandPreview"`
	AffectedVersions   map[string]int  `json:"affectedVersions"`
	RequiresApproval   bool            `json:"requiresApproval"`
	WorkspacePatchPlan *WorkspacePatch `json:"workspacePatchPlan,omitempty"`
}

type MutationExecuteRequest struct {
	Delta          MutationDelta `json:"delta"`
	PreviewToken   string        `json:"previewToken"`
	IdempotencyKey string        `json:"idempotencyKey"`
}

type MutationResult struct {
	CommandPreview   CommandPreview         `json:"commandPreview"`
	WorkspacePatch   *WorkspacePatch        `json:"workspacePatch,omitempty"`
	RefreshPolicy    WorkspaceRefreshPolicy `json:"refreshPolicy"`
	AffectedVersions map[string]int         `json:"affectedVersions"`
}

type RequirementRecord struct {
	ID               string
	Title            string
	Priority         string
	Status           string
	OwnerID          string
	OwnerDisplayName string
	OwnerEmail       string
	ProjectID        string
	ProjectName      string
	PlannedStartDate string
	PlannedEndDate   string
	Progress         int
	ParentID         string
	Version          int
}

type RequirementUpdateFieldsInput struct {
	ID               string
	Title            *string
	Priority         *string
	Status           *string
	PlannedStartDate *string
	PlannedEndDate   *string
	Progress         *int
	OwnerID          *string
	TargetVersion    int
	ActorID          string
}
