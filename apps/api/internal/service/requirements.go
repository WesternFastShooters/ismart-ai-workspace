package service

import (
	"context"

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
	requirements, err := s.repo.ListRequirements(ctx)
	if err != nil {
		return domain.RequirementPoolResponse{}, err
	}
	users, err := s.repo.ListUsers(ctx)
	if err != nil {
		return domain.RequirementPoolResponse{}, err
	}
	projects, err := s.repo.ListProjects(ctx)
	if err != nil {
		return domain.RequirementPoolResponse{}, err
	}

	userMap := make(map[string]domain.UserEntity, len(users))
	for _, user := range users {
		userMap[user.ID] = user
	}

	projectMap := make(map[string]domain.ProjectEntity, len(projects))
	for _, project := range projects {
		projectMap[project.ID] = project
	}

	items := make([]domain.RequirementListItem, 0, len(requirements))
	for _, requirement := range requirements {
		ownerName := "未知"
		if user, ok := userMap[requirement.OwnerID]; ok {
			ownerName = user.Name
		}
		projectName := "未知项目"
		if project, ok := projectMap[requirement.ProjectID]; ok {
			projectName = project.Name
		}

		items = append(items, domain.RequirementListItem{
			ID:          requirement.ID,
			Title:       requirement.Title,
			Priority:    requirement.Priority,
			OwnerName:   ownerName,
			ProjectName: projectName,
			StartDate:   requirement.StartDate,
			EndDate:     requirement.EndDate,
			Status:      requirement.Status,
			Progress:    requirement.Progress,
			ParentID:    requirement.ParentID,
		})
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
