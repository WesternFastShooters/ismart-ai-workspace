package domain

type BugEntity struct {
	ID         string `json:"id"`
	Title      string `json:"title"`
	Severity   string `json:"severity"`
	Status     string `json:"status"`
	AssigneeID string `json:"assigneeId"`
	ProjectID  string `json:"projectId"`
	CreatedAt  string `json:"createdAt"`
	DueDate    string `json:"dueDate"`
}

type BugTableItem struct {
	ID           string `json:"id"`
	Title        string `json:"title"`
	Severity     string `json:"severity"`
	AssigneeName string `json:"assigneeName"`
	CreatedAt    string `json:"createdAt"`
	Status       string `json:"status"`
}

type BugQueryResponse struct {
	RangeLabel string         `json:"rangeLabel"`
	Items      []BugTableItem `json:"items"`
	Total      int            `json:"total"`
	HighCount  int            `json:"highCount"`
	OpenCount  int            `json:"openCount"`
}

type CreateBugRequest struct {
	Title        string `json:"title"`
	Severity     string `json:"severity"`
	AssigneeName string `json:"assigneeName"`
}

type CreateBugResponse struct {
	Bug  BugEntity    `json:"bug"`
	Item BugTableItem `json:"item"`
}

type UserEntity struct {
	ID    string
	Name  string
	Title string
}
