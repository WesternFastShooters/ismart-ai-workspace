package sqlite

import (
	"database/sql"
	"encoding/json"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/store/sqlite/sqlcgen"
)

func mapUser(row sqlcgen.User) domain.UserEntity {
	return domain.UserEntity{
		ID:    row.ID,
		Name:  row.Name,
		Title: row.Title,
	}
}

func mapUsers(rows []sqlcgen.User) []domain.UserEntity {
	items := make([]domain.UserEntity, 0, len(rows))
	for _, row := range rows {
		items = append(items, mapUser(row))
	}
	return items
}

func mapProject(row sqlcgen.Project) domain.ProjectEntity {
	return domain.ProjectEntity{
		ID:             row.ID,
		OrgName:        row.Orgname,
		Name:           row.Name,
		OwnerID:        row.Ownerid,
		StartDate:      row.Startdate,
		EndDate:        row.Enddate,
		Status:         row.Status,
		RelatedRevenue: row.Relatedrevenue != 0,
	}
}

func mapProjects(rows []sqlcgen.Project) []domain.ProjectEntity {
	items := make([]domain.ProjectEntity, 0, len(rows))
	for _, row := range rows {
		items = append(items, mapProject(row))
	}
	return items
}

func mapRequirement(row sqlcgen.Requirement) domain.RequirementEntity {
	return domain.RequirementEntity{
		ID:        row.ID,
		Title:     row.Title,
		Priority:  row.Priority,
		Status:    row.Status,
		OwnerID:   row.Ownerid,
		ProjectID: row.Projectid,
		StartDate: row.Startdate,
		EndDate:   row.Enddate,
		Progress:  int(row.Progress),
		ParentID:  nullString(row.Parentid),
	}
}

func mapRequirements(rows []sqlcgen.Requirement) []domain.RequirementEntity {
	items := make([]domain.RequirementEntity, 0, len(rows))
	for _, row := range rows {
		items = append(items, mapRequirement(row))
	}
	return items
}

func mapTask(row sqlcgen.Task) domain.TaskEntity {
	return domain.TaskEntity{
		ID:         row.ID,
		Title:      row.Title,
		Status:     row.Status,
		Priority:   row.Priority,
		AssigneeID: row.Assigneeid,
		ProjectID:  row.Projectid,
		StartDate:  row.Startdate,
		DueDate:    row.Duedate,
		Progress:   int(row.Progress),
		ParentID:   nullString(row.Parentid),
	}
}

func mapTasks(rows []sqlcgen.Task) []domain.TaskEntity {
	items := make([]domain.TaskEntity, 0, len(rows))
	for _, row := range rows {
		items = append(items, mapTask(row))
	}
	return items
}

func mapMilestones(rows []sqlcgen.Milestone) []domain.MilestoneEntity {
	items := make([]domain.MilestoneEntity, 0, len(rows))
	for _, row := range rows {
		items = append(items, domain.MilestoneEntity{
			ID:          row.ID,
			Title:       row.Title,
			Description: row.Description,
			Status:      row.Status,
			OwnerID:     row.Ownerid,
			ProjectID:   row.Projectid,
			DueDate:     row.Duedate,
			Progress:    int(row.Progress),
			Order:       int(row.Order),
		})
	}
	return items
}

func mapBug(row sqlcgen.Bug) domain.BugEntity {
	return domain.BugEntity{
		ID:         row.ID,
		Title:      row.Title,
		Severity:   row.Severity,
		Status:     row.Status,
		AssigneeID: row.Assigneeid,
		ProjectID:  row.Projectid,
		CreatedAt:  row.Createdat,
		DueDate:    row.Duedate,
	}
}

func mapBugs(rows []sqlcgen.Bug) []domain.BugEntity {
	items := make([]domain.BugEntity, 0, len(rows))
	for _, row := range rows {
		items = append(items, mapBug(row))
	}
	return items
}

func mapKnowledgeDocs(rows []sqlcgen.Knowledgedoc) []domain.KnowledgeDocEntity {
	items := make([]domain.KnowledgeDocEntity, 0, len(rows))
	for _, row := range rows {
		doc := domain.KnowledgeDocEntity{
			ID:       row.ID,
			Title:    row.Title,
			Category: row.Category,
			Content:  row.Content,
			Source:   row.Source,
		}
		if row.Tagsjson != "" {
			_ = json.Unmarshal([]byte(row.Tagsjson), &doc.Tags)
		}
		items = append(items, doc)
	}
	return items
}

func mapRevenueSnapshots(rows []sqlcgen.Revenuesnapshot) []domain.RevenueSnapshotEntity {
	items := make([]domain.RevenueSnapshotEntity, 0, len(rows))
	for _, row := range rows {
		item := domain.RevenueSnapshotEntity{
			ID:      row.ID,
			OrgName: row.Orgname,
			Month:   row.Month,
			Revenue: int(row.Revenue),
			Target:  int(row.Target),
			YoY:     row.Yoy,
		}
		if row.Relatedprojectidsjson != "" {
			_ = json.Unmarshal([]byte(row.Relatedprojectidsjson), &item.RelatedProjectIDs)
		}
		items = append(items, item)
	}
	return items
}

func nullString(value sql.NullString) string {
	if value.Valid {
		return value.String
	}
	return ""
}
