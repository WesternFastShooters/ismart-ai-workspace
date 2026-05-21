package domain

type RequirementEntity struct {
	ID        string `json:"id"`
	Title     string `json:"title"`
	Priority  string `json:"priority"`
	Status    string `json:"status"`
	OwnerID   string `json:"ownerId"`
	ProjectID string `json:"projectId"`
	StartDate string `json:"startDate"`
	EndDate   string `json:"endDate"`
	Progress  int    `json:"progress"`
	ParentID  string `json:"parentId,omitempty"`
}

type ProjectEntity struct {
	ID             string `json:"id"`
	OrgName        string `json:"orgName"`
	Name           string `json:"name"`
	OwnerID        string `json:"ownerId"`
	StartDate      string `json:"startDate"`
	EndDate        string `json:"endDate"`
	Status         string `json:"status"`
	RelatedRevenue bool   `json:"relatedRevenue"`
}

type RequirementListItem struct {
	ID          string `json:"id"`
	Title       string `json:"title"`
	Priority    string `json:"priority"`
	OwnerName   string `json:"ownerName"`
	ProjectName string `json:"projectName"`
	StartDate   string `json:"startDate"`
	EndDate     string `json:"endDate"`
	Status      string `json:"status"`
	Progress    int    `json:"progress"`
	ParentID    string `json:"parentId,omitempty"`
}

type GanttTaskItem = RequirementListItem

type TreeTableItem struct {
	RequirementListItem
	Children []TreeTableItem `json:"children,omitempty"`
}

type AnalyticChartDatum struct {
	Label    string `json:"label"`
	Value    int    `json:"value"`
	Category string `json:"category,omitempty"`
}

type RequirementPoolResponse struct {
	Items       []RequirementListItem `json:"items"`
	GanttItems  []GanttTaskItem       `json:"ganttItems"`
	TreeItems   []TreeTableItem       `json:"treeItems"`
	ChartItems  []AnalyticChartDatum  `json:"chartItems"`
	KanbanItems []RequirementListItem `json:"kanbanItems"`
}
