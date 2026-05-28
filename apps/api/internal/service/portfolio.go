package service

import (
	"context"
	"strconv"
	"time"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/repository"
)

type PortfolioService struct {
	repo repository.PortfolioRepository
	now  func() time.Time
}

func NewPortfolioService(repo repository.PortfolioRepository) *PortfolioService {
	return &PortfolioService{
		repo: repo,
		now:  time.Now,
	}
}

func (s *PortfolioService) QueryTasks(ctx context.Context) ([]domain.TaskListItem, error) {
	tasks, err := s.repo.ListTasks(ctx)
	if err != nil {
		return nil, err
	}
	users, err := s.repo.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	projects, err := s.repo.ListProjects(ctx)
	if err != nil {
		return nil, err
	}

	userMap := mapUsers(users)
	projectMap := mapProjects(projects)

	items := make([]domain.TaskListItem, 0, len(tasks))
	for _, task := range tasks {
		assigneeName := "未知"
		if user, ok := userMap[task.AssigneeID]; ok {
			assigneeName = user.Name
		}
		projectName := "未知项目"
		if project, ok := projectMap[task.ProjectID]; ok {
			projectName = project.Name
		}
		items = append(items, domain.TaskListItem{
			ID:           task.ID,
			Title:        task.Title,
			Status:       task.Status,
			Priority:     task.Priority,
			AssigneeName: assigneeName,
			ProjectName:  projectName,
			StartDate:    task.StartDate,
			DueDate:      task.DueDate,
			Progress:     task.Progress,
			ParentID:     task.ParentID,
		})
	}
	return items, nil
}

func (s *PortfolioService) QueryMilestones(ctx context.Context) ([]domain.MilestoneListItem, error) {
	milestones, err := s.repo.ListMilestones(ctx)
	if err != nil {
		return nil, err
	}
	users, err := s.repo.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	projects, err := s.repo.ListProjects(ctx)
	if err != nil {
		return nil, err
	}

	userMap := mapUsers(users)
	projectMap := mapProjects(projects)

	items := make([]domain.MilestoneListItem, 0, len(milestones))
	for _, milestone := range milestones {
		ownerName := "未知"
		if user, ok := userMap[milestone.OwnerID]; ok {
			ownerName = user.Name
		}
		projectName := "未知项目"
		if project, ok := projectMap[milestone.ProjectID]; ok {
			projectName = project.Name
		}
		items = append(items, domain.MilestoneListItem{
			ID:          milestone.ID,
			Title:       milestone.Title,
			Description: milestone.Description,
			Status:      milestone.Status,
			OwnerName:   ownerName,
			ProjectName: projectName,
			DueDate:     milestone.DueDate,
			Progress:    milestone.Progress,
			Order:       milestone.Order,
		})
	}
	return items, nil
}

func (s *PortfolioService) QueryRisks(ctx context.Context) ([]domain.RiskListItem, error) {
	risks, err := s.repo.ListRisks(ctx)
	if err != nil {
		return nil, err
	}
	users, err := s.repo.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	projects, err := s.repo.ListProjects(ctx)
	if err != nil {
		return nil, err
	}

	userMap := mapUsers(users)
	projectMap := mapProjects(projects)

	items := make([]domain.RiskListItem, 0, len(risks))
	for _, risk := range risks {
		ownerName := "未知"
		if user, ok := userMap[risk.OwnerID]; ok {
			ownerName = user.Name
		}
		projectName := "未知项目"
		if project, ok := projectMap[risk.ProjectID]; ok {
			projectName = project.Name
		}
		items = append(items, domain.RiskListItem{
			ID:          risk.ID,
			Title:       risk.Title,
			Category:    risk.Category,
			Level:       risk.Level,
			Status:      risk.Status,
			OwnerName:   ownerName,
			ProjectName: projectName,
			Probability: risk.Probability,
			Impact:      risk.Impact,
			DueDate:     risk.DueDate,
		})
	}
	return items, nil
}

func (s *PortfolioService) QueryIssues(ctx context.Context) ([]domain.IssueListItem, error) {
	issues, err := s.repo.ListIssues(ctx)
	if err != nil {
		return nil, err
	}
	users, err := s.repo.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	projects, err := s.repo.ListProjects(ctx)
	if err != nil {
		return nil, err
	}

	userMap := mapUsers(users)
	projectMap := mapProjects(projects)

	items := make([]domain.IssueListItem, 0, len(issues))
	for _, issue := range issues {
		ownerName := "未知"
		if user, ok := userMap[issue.OwnerID]; ok {
			ownerName = user.Name
		}
		projectName := "未知项目"
		if project, ok := projectMap[issue.ProjectID]; ok {
			projectName = project.Name
		}
		items = append(items, domain.IssueListItem{
			ID:           issue.ID,
			Title:        issue.Title,
			Description:  issue.Description,
			Severity:     issue.Severity,
			Status:       issue.Status,
			OwnerName:    ownerName,
			ProjectName:  projectName,
			IdentifiedAt: issue.IdentifiedAt,
			RootCause:    issue.RootCause,
		})
	}
	return items, nil
}

func (s *PortfolioService) QueryProjectDashboard(ctx context.Context) (domain.ProjectDashboardResponse, error) {
	projects, err := s.repo.ListProjects(ctx)
	if err != nil {
		return domain.ProjectDashboardResponse{}, err
	}
	bugs, err := s.repo.ListBugs(ctx)
	if err != nil {
		return domain.ProjectDashboardResponse{}, err
	}
	requirements, err := s.repo.ListRequirements(ctx)
	if err != nil {
		return domain.ProjectDashboardResponse{}, err
	}
	tasks, err := s.repo.ListTasks(ctx)
	if err != nil {
		return domain.ProjectDashboardResponse{}, err
	}
	milestones, err := s.repo.ListMilestones(ctx)
	if err != nil {
		return domain.ProjectDashboardResponse{}, err
	}
	users, err := s.repo.ListUsers(ctx)
	if err != nil {
		return domain.ProjectDashboardResponse{}, err
	}

	userMap := mapUsers(users)

	projectCards := make([]domain.ProjectDashboardCard, 0, len(projects))
	for _, project := range projects {
		projectBugs := filterBugsByProject(bugs, project.ID)
		projectRequirements := filterRequirementsByProject(requirements, project.ID)
		projectTasks := filterTasksByProject(tasks, project.ID)
		projectMilestones := filterMilestonesByProject(milestones, project.ID)

		ownerName := "未知"
		if user, ok := userMap[project.OwnerID]; ok {
			ownerName = user.Name
		}

		projectCards = append(projectCards, domain.ProjectDashboardCard{
			ID:                 project.ID,
			OrgName:            project.OrgName,
			ProjectName:        project.Name,
			OwnerName:          ownerName,
			TimeRange:          project.StartDate + " ~ " + project.EndDate,
			Status:             project.Status,
			BugCount:           len(projectBugs),
			RequirementCount:   len(projectRequirements),
			TaskCount:          len(projectTasks),
			OpenTaskCount:      countOpenTasks(projectTasks),
			MilestoneCount:     len(projectMilestones),
			RiskMilestoneCount: countRiskMilestones(projectMilestones),
		})
	}

	summary := domain.ProjectDashboardResponse{
		SummaryCards: []domain.MetricCardItem{
			{
				Key:   "project_total",
				Label: "项目总数",
				Value: strconv.Itoa(len(projectCards)),
				Trend: strconv.Itoa(countProjectStatus(projectCards, "healthy")) + " 个健康",
			},
			{
				Key:   "project_risk",
				Label: "风险项目",
				Value: strconv.Itoa(len(projectCards) - countProjectStatus(projectCards, "healthy")),
				Trend: strconv.Itoa(countProjectStatus(projectCards, "delayed")) + " 个延期",
			},
			{
				Key:   "open_bug",
				Label: "未关闭 bug",
				Value: strconv.Itoa(countNonClosedBugs(bugs)),
				Trend: strconv.Itoa(countHighBugs(bugs)) + " 个高危",
			},
			{
				Key:   "risk_milestone",
				Label: "风险里程碑",
				Value: strconv.Itoa(countAllRiskMilestones(milestones)),
				Trend: strconv.Itoa(countOverdueTasks(tasks, s.now().Format("2006-01-02"))) + " 个任务逾期",
			},
		},
		ProjectCards: projectCards,
	}
	return summary, nil
}

func mapUsers(users []domain.UserEntity) map[string]domain.UserEntity {
	result := make(map[string]domain.UserEntity, len(users))
	for _, user := range users {
		result[user.ID] = user
	}
	return result
}

func mapProjects(projects []domain.ProjectEntity) map[string]domain.ProjectEntity {
	result := make(map[string]domain.ProjectEntity, len(projects))
	for _, project := range projects {
		result[project.ID] = project
	}
	return result
}

func filterBugsByProject(items []domain.BugEntity, projectID string) []domain.BugEntity {
	filtered := make([]domain.BugEntity, 0)
	for _, item := range items {
		if item.ProjectID == projectID {
			filtered = append(filtered, item)
		}
	}
	return filtered
}

func filterRequirementsByProject(items []domain.RequirementEntity, projectID string) []domain.RequirementEntity {
	filtered := make([]domain.RequirementEntity, 0)
	for _, item := range items {
		if item.ProjectID == projectID {
			filtered = append(filtered, item)
		}
	}
	return filtered
}

func filterTasksByProject(items []domain.TaskEntity, projectID string) []domain.TaskEntity {
	filtered := make([]domain.TaskEntity, 0)
	for _, item := range items {
		if item.ProjectID == projectID {
			filtered = append(filtered, item)
		}
	}
	return filtered
}

func filterMilestonesByProject(items []domain.MilestoneEntity, projectID string) []domain.MilestoneEntity {
	filtered := make([]domain.MilestoneEntity, 0)
	for _, item := range items {
		if item.ProjectID == projectID {
			filtered = append(filtered, item)
		}
	}
	return filtered
}

func countOpenTasks(items []domain.TaskEntity) int {
	total := 0
	for _, item := range items {
		if item.Status != "done" {
			total++
		}
	}
	return total
}

func countRiskMilestones(items []domain.MilestoneEntity) int {
	total := 0
	for _, item := range items {
		if item.Status == "at_risk" {
			total++
		}
	}
	return total
}

func countProjectStatus(items []domain.ProjectDashboardCard, status string) int {
	total := 0
	for _, item := range items {
		if item.Status == status {
			total++
		}
	}
	return total
}

func countNonClosedBugs(items []domain.BugEntity) int {
	total := 0
	for _, item := range items {
		if item.Status != "closed" {
			total++
		}
	}
	return total
}

func countHighBugs(items []domain.BugEntity) int {
	total := 0
	for _, item := range items {
		if item.Severity == "high" {
			total++
		}
	}
	return total
}

func countAllRiskMilestones(items []domain.MilestoneEntity) int {
	total := 0
	for _, item := range items {
		if item.Status == "at_risk" {
			total++
		}
	}
	return total
}

func countOverdueTasks(items []domain.TaskEntity, today string) int {
	total := 0
	for _, item := range items {
		if item.DueDate < today && item.Status != "done" {
			total++
		}
	}
	return total
}
