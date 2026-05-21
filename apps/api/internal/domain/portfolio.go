package domain

type TaskEntity struct {
	ID         string `json:"id"`
	Title      string `json:"title"`
	Status     string `json:"status"`
	Priority   string `json:"priority"`
	AssigneeID string `json:"assigneeId"`
	ProjectID  string `json:"projectId"`
	StartDate  string `json:"startDate"`
	DueDate    string `json:"dueDate"`
	Progress   int    `json:"progress"`
	ParentID   string `json:"parentId,omitempty"`
}

type MilestoneEntity struct {
	ID          string `json:"id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Status      string `json:"status"`
	OwnerID     string `json:"ownerId"`
	ProjectID   string `json:"projectId"`
	DueDate     string `json:"dueDate"`
	Progress    int    `json:"progress"`
	Order       int    `json:"order"`
}

type TaskListItem struct {
	ID           string `json:"id"`
	Title        string `json:"title"`
	Status       string `json:"status"`
	Priority     string `json:"priority"`
	AssigneeName string `json:"assigneeName"`
	ProjectName  string `json:"projectName"`
	StartDate    string `json:"startDate"`
	DueDate      string `json:"dueDate"`
	Progress     int    `json:"progress"`
	ParentID     string `json:"parentId,omitempty"`
}

type MilestoneListItem struct {
	ID          string `json:"id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Status      string `json:"status"`
	OwnerName   string `json:"ownerName"`
	ProjectName string `json:"projectName"`
	DueDate     string `json:"dueDate"`
	Progress    int    `json:"progress"`
	Order       int    `json:"order"`
}

type MetricCardItem struct {
	Key   string `json:"key"`
	Label string `json:"label"`
	Value string `json:"value"`
	Trend string `json:"trend,omitempty"`
}

type ProjectDashboardCard struct {
	ID                 string `json:"id"`
	OrgName            string `json:"orgName"`
	ProjectName        string `json:"projectName"`
	OwnerName          string `json:"ownerName"`
	TimeRange          string `json:"timeRange"`
	Status             string `json:"status"`
	BugCount           int    `json:"bugCount"`
	RequirementCount   int    `json:"requirementCount"`
	TaskCount          int    `json:"taskCount"`
	OpenTaskCount      int    `json:"openTaskCount"`
	MilestoneCount     int    `json:"milestoneCount"`
	RiskMilestoneCount int    `json:"riskMilestoneCount"`
}

type ProjectDashboardResponse struct {
	SummaryCards []MetricCardItem       `json:"summaryCards"`
	ProjectCards []ProjectDashboardCard `json:"projectCards"`
}
