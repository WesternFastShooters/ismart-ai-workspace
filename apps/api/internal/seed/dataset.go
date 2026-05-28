package seed

import (
	"context"
	"database/sql"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/WesternFastShooters/ismart-ai-workspace/apps/api/internal/domain"
	"github.com/brianvoe/gofakeit/v7"
)

const seedValue uint64 = 20260521

type datasetProject struct {
	domain.ProjectEntity
}

type datasetRequirement struct {
	domain.RequirementEntity
}

type datasetTask struct {
	domain.TaskEntity
}

type datasetMilestone struct {
	domain.MilestoneEntity
}

type datasetKnowledgeDoc struct {
	domain.KnowledgeDocEntity
}

type demoDataset struct {
	users            []domain.UserEntity
	projects         []datasetProject
	bugs             []domain.BugEntity
	requirements     []datasetRequirement
	tasks            []datasetTask
	milestones       []datasetMilestone
	revenueSnapshots []domain.RevenueSnapshotEntity
	knowledgeDocs    []datasetKnowledgeDoc
}

type datasetBuilder struct {
	faker *gofakeit.Faker
	users []domain.UserEntity
}

func buildDemoDataset() (*demoDataset, error) {
	builder := &datasetBuilder{
		faker: gofakeit.New(seedValue),
	}

	users := builder.buildUsers()
	builder.users = users
	projects := builder.buildProjects()
	requirements := builder.buildRequirements(projects)
	tasks := builder.buildTasks(projects)
	milestones := builder.buildMilestones(projects)

	return &demoDataset{
		users:            users,
		projects:         projects,
		bugs:             builder.buildBugs(projects),
		requirements:     requirements,
		tasks:            tasks,
		milestones:       milestones,
		revenueSnapshots: builder.buildRevenueSnapshots(),
		knowledgeDocs:    builder.buildKnowledgeDocs(),
	}, nil
}

func (d *demoDataset) insertOrganizations(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO organization (id, code, name, short_name) VALUES (?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	seen := map[string]struct{}{}
	for _, pmo_project := range d.projects {
		if _, ok := seen[pmo_project.OrgName]; ok {
			continue
		}
		seen[pmo_project.OrgName] = struct{}{}
		orgID := organizationIDForName(pmo_project.OrgName)
		if _, err := stmt.ExecContext(ctx, orgID, organizationCodeForName(pmo_project.OrgName), pmo_project.OrgName, shortOrgName(pmo_project.OrgName)); err != nil {
			return fmt.Errorf("insert organization %s: %w", orgID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertDepartments(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO department (id, organization_id, code, name) VALUES (?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, orgName := range sortedOrganizationNames(d.projects) {
		orgID := organizationIDForName(orgName)
		depts := []struct {
			ID   string
			Code string
			Name string
		}{
			{ID: orgID + "_pmo", Code: "PMO", Name: "PMO办公室"},
			{ID: orgID + "_biz", Code: "BIZ", Name: "业务管理部"},
			{ID: orgID + "_rnd", Code: "RND", Name: "研发交付部"},
		}
		for _, dept := range depts {
			if _, err := stmt.ExecContext(ctx, dept.ID, orgID, dept.Code, dept.Name); err != nil {
				return fmt.Errorf("insert department %s: %w", dept.ID, err)
			}
		}
	}
	return nil
}

func (d *demoDataset) insertUsers(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO user_account (id, username, email, password_hash, display_name, job_title, status) VALUES (?, ?, ?, ?, ?, ?, 'active')`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, user := range d.users {
		if _, err := stmt.ExecContext(ctx, user.ID, usernameForUser(user), emailForUser(user), defaultPasswordHash(), user.Name, user.Title); err != nil {
			return fmt.Errorf("insert user %s: %w", user.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertRolesAndPermissions(ctx context.Context, tx *sql.Tx) error {
	roleStmt, err := tx.PrepareContext(ctx, `INSERT INTO role (id, code, name, scope, description) VALUES (?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer roleStmt.Close()

	permissionStmt, err := tx.PrepareContext(ctx, `INSERT INTO permission (id, code, name, resource, action, description) VALUES (?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer permissionStmt.Close()

	userRoleStmt, err := tx.PrepareContext(ctx, `INSERT INTO user_role (id, user_id, role_id) VALUES (?, ?, ?)`)
	if err != nil {
		return err
	}
	defer userRoleStmt.Close()

	rolePermissionStmt, err := tx.PrepareContext(ctx, `INSERT INTO role_permission (id, role_id, permission_id) VALUES (?, ?, ?)`)
	if err != nil {
		return err
	}
	defer rolePermissionStmt.Close()

	roles := []struct {
		ID, Code, Name, Scope, Description string
	}{
		{"role_pmo", "PMO", "PMO", "org", "组织级 PMO 治理角色"},
		{"role_pm", "PM", "项目经理", "project", "项目计划与交付负责人"},
		{"role_biz", "BIZ_OWNER", "业务负责人", "project", "业务目标 owner"},
		{"role_rd", "RD_OWNER", "研发负责人", "project", "研发与交付 owner"},
	}

	permissions := []struct {
		ID, Code, Name, Resource, Action, Description string
	}{
		{"perm_project_read", "project.read", "查看项目", "project", "read", "查看项目与组合数据"},
		{"perm_project_write", "project.write", "编辑项目", "project", "write", "编辑项目主数据"},
		{"perm_risk_manage", "risk.manage", "管理风险", "risk", "manage", "登记与关闭风险"},
		{"perm_approval_operate", "approval.operate", "处理审批", "approval", "operate", "发起与处理审批"},
	}

	for _, role := range roles {
		if _, err := roleStmt.ExecContext(ctx, role.ID, role.Code, role.Name, role.Scope, role.Description); err != nil {
			return fmt.Errorf("insert role %s: %w", role.ID, err)
		}
	}
	for _, permission := range permissions {
		if _, err := permissionStmt.ExecContext(ctx, permission.ID, permission.Code, permission.Name, permission.Resource, permission.Action, permission.Description); err != nil {
			return fmt.Errorf("insert permission %s: %w", permission.ID, err)
		}
	}

	assignments := map[string]string{
		"user_zhangsan": "role_pmo",
		"user_lisi":     "role_pm",
		"user_wangmin":  "role_biz",
		"user_chenchen": "role_rd",
	}
	for userID, roleID := range assignments {
		if _, err := userRoleStmt.ExecContext(ctx, "user_role_"+userID, userID, roleID); err != nil {
			return fmt.Errorf("insert user_role for %s: %w", userID, err)
		}
	}
	for _, role := range roles {
		for _, permission := range permissions {
			if _, err := rolePermissionStmt.ExecContext(ctx, "role_perm_"+role.ID+"_"+permission.ID, role.ID, permission.ID); err != nil {
				return fmt.Errorf("insert role_permission %s/%s: %w", role.ID, permission.ID, err)
			}
		}
	}
	return nil
}

func (d *demoDataset) insertPortfolios(ctx context.Context, tx *sql.Tx) error {
	portfolioStmt, err := tx.PrepareContext(ctx, `INSERT INTO portfolio (id, organization_id, code, name, owner_id, priority, status, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer portfolioStmt.Close()

	programStmt, err := tx.PrepareContext(ctx, `INSERT INTO program (id, organization_id, portfolio_id, code, name, manager_id, status, start_date, planned_end_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer programStmt.Close()

	for _, orgName := range sortedOrganizationNames(d.projects) {
		orgID := organizationIDForName(orgName)
		portfolioID := "portfolio_" + orgID
		if _, err := portfolioStmt.ExecContext(ctx, portfolioID, orgID, strings.ToUpper(orgID), orgName+"项目组合", "user_zhangsan", "high", "active", "按组织维度管理项目组合"); err != nil {
			return fmt.Errorf("insert portfolio %s: %w", portfolioID, err)
		}
		programID := "program_" + orgID
		if _, err := programStmt.ExecContext(ctx, programID, orgID, portfolioID, "PGM_"+strings.ToUpper(orgID), orgName+"重点项目群", "user_lisi", "active", "2026-01-01", "2026-12-31"); err != nil {
			return fmt.Errorf("insert program %s: %w", programID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertProjects(ctx context.Context, tx *sql.Tx) error {
	projectStmt, err := tx.PrepareContext(ctx, `INSERT INTO pmo_project (id, organization_id, portfolio_id, program_id, code, name, project_type, priority, manager_id, start_date, planned_end_date, status, health_status, budget_amount, is_revenue_related, description) VALUES (?, ?, ?, ?, ?, ?, 'delivery', ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer projectStmt.Close()

	memberStmt, err := tx.PrepareContext(ctx, `INSERT INTO project_member (id, project_id, user_id, role_id, responsibility, allocation_percent, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer memberStmt.Close()

	statusStmt, err := tx.PrepareContext(ctx, `INSERT INTO project_status_history (id, project_id, current_status, current_health_status, changed_by, changed_at, change_reason) VALUES (?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer statusStmt.Close()

	for _, pmo_project := range d.projects {
		orgID := organizationIDForName(pmo_project.OrgName)
		portfolioID := "portfolio_" + orgID
		programID := "program_" + orgID
		relatedRevenue := 0
		if pmo_project.RelatedRevenue {
			relatedRevenue = 1
		}
		if _, err := projectStmt.ExecContext(
			ctx,
			pmo_project.ID,
			orgID,
			portfolioID,
			programID,
			projectCode(pmo_project.ID),
			pmo_project.Name,
			projectPriority(pmo_project.Status),
			pmo_project.OwnerID,
			pmo_project.StartDate,
			pmo_project.EndDate,
			pmo_project.Status,
			healthStatus(pmo_project.Status),
			projectBudget(pmo_project),
			relatedRevenue,
			pmo_project.Name+" - PMO 演示项目",
		); err != nil {
			return fmt.Errorf("insert pmo_project %s: %w", pmo_project.ID, err)
		}
		if _, err := memberStmt.ExecContext(ctx, "project_member_"+pmo_project.ID+"_owner", pmo_project.ID, pmo_project.OwnerID, roleIDForTitle(findUserTitle(d.users, pmo_project.OwnerID)), "项目负责人", 100, pmo_project.StartDate); err != nil {
			return fmt.Errorf("insert pmo_project member %s: %w", pmo_project.ID, err)
		}
		if _, err := statusStmt.ExecContext(ctx, "project_status_"+pmo_project.ID, pmo_project.ID, pmo_project.Status, healthStatus(pmo_project.Status), pmo_project.OwnerID, pmo_project.StartDate, "初始化导入"); err != nil {
			return fmt.Errorf("insert pmo_project status %s: %w", pmo_project.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertBugs(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO pmo_bug (id, title, severity, status, assignee_id, project_id, created_at, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, pmo_bug := range d.bugs {
		if _, err := stmt.ExecContext(ctx, pmo_bug.ID, pmo_bug.Title, pmo_bug.Severity, pmo_bug.Status, pmo_bug.AssigneeID, pmo_bug.ProjectID, pmo_bug.CreatedAt, pmo_bug.DueDate); err != nil {
			return fmt.Errorf("insert pmo_bug %s: %w", pmo_bug.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertRequirements(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO pmo_requirement (id, title, priority, status, owner_id, project_id, planned_start_date, planned_end_date, progress, parent_requirement_id, source, business_value) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, pmo_requirement := range d.requirements {
		var parentID any
		if pmo_requirement.ParentID != "" {
			parentID = pmo_requirement.ParentID
		}
		if _, err := stmt.ExecContext(ctx, pmo_requirement.ID, pmo_requirement.Title, pmo_requirement.Priority, pmo_requirement.Status, pmo_requirement.OwnerID, pmo_requirement.ProjectID, pmo_requirement.StartDate, pmo_requirement.EndDate, pmo_requirement.Progress, parentID, "internal", "提升项目治理质量"); err != nil {
			return fmt.Errorf("insert pmo_requirement %s: %w", pmo_requirement.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertTasks(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO pmo_task (id, title, status, priority, assignee_id, project_id, planned_start_date, planned_end_date, progress, parent_task_id, task_type, workload_hours, remaining_hours) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'execution', ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, pmo_task := range d.tasks {
		var parentID any
		if pmo_task.ParentID != "" {
			parentID = pmo_task.ParentID
		}
		workload := maxInt(pmo_task.Progress/5, 8)
		if _, err := stmt.ExecContext(ctx, pmo_task.ID, pmo_task.Title, pmo_task.Status, pmo_task.Priority, pmo_task.AssigneeID, pmo_task.ProjectID, pmo_task.StartDate, pmo_task.DueDate, pmo_task.Progress, parentID, workload, maxInt(0, workload-pmo_task.Progress/10)); err != nil {
			return fmt.Errorf("insert pmo_task %s: %w", pmo_task.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertMilestones(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO pmo_milestone (id, title, description, status, owner_id, project_id, due_date, progress, display_order, acceptance_criteria) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, pmo_milestone := range d.milestones {
		if _, err := stmt.ExecContext(ctx, pmo_milestone.ID, pmo_milestone.Title, pmo_milestone.Description, pmo_milestone.Status, pmo_milestone.OwnerID, pmo_milestone.ProjectID, pmo_milestone.DueDate, pmo_milestone.Progress, pmo_milestone.Order, "按计划完成阶段验收"); err != nil {
			return fmt.Errorf("insert pmo_milestone %s: %w", pmo_milestone.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertRevenueSnapshots(ctx context.Context, tx *sql.Tx) error {
	snapshotStmt, err := tx.PrepareContext(ctx, `INSERT INTO pmo_revenue_snapshot (id, organization_id, snapshot_month, revenue_amount, target_amount, yoy_rate) VALUES (?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer snapshotStmt.Close()

	linkStmt, err := tx.PrepareContext(ctx, `INSERT INTO revenue_project_link (id, snapshot_id, project_id) VALUES (?, ?, ?)`)
	if err != nil {
		return err
	}
	defer linkStmt.Close()

	for _, snapshot := range d.revenueSnapshots {
		orgID := organizationIDForName(snapshot.OrgName)
		if _, err := snapshotStmt.ExecContext(ctx, snapshot.ID, orgID, snapshot.Month, snapshot.Revenue, snapshot.Target, snapshot.YoY); err != nil {
			return fmt.Errorf("insert revenue snapshot %s: %w", snapshot.ID, err)
		}
		for index, projectID := range snapshot.RelatedProjectIDs {
			linkID := fmt.Sprintf("rev_link_%s_%02d", snapshot.ID, index+1)
			if _, err := linkStmt.ExecContext(ctx, linkID, snapshot.ID, projectID); err != nil {
				return fmt.Errorf("insert revenue pmo_project link %s: %w", linkID, err)
			}
		}
	}
	return nil
}

func (d *demoDataset) insertKnowledgeDocs(ctx context.Context, tx *sql.Tx) error {
	docStmt, err := tx.PrepareContext(ctx, `INSERT INTO pmo_document (id, project_id, title, category, content, source, version_label, author_id) VALUES (?, ?, ?, ?, ?, ?, 'v1', ?)`)
	if err != nil {
		return err
	}
	defer docStmt.Close()

	tagStmt, err := tx.PrepareContext(ctx, `INSERT OR IGNORE INTO tag (id, name) VALUES (?, ?)`)
	if err != nil {
		return err
	}
	defer tagStmt.Close()

	docTagStmt, err := tx.PrepareContext(ctx, `INSERT INTO document_tag (id, document_id, tag_id) VALUES (?, ?, ?)`)
	if err != nil {
		return err
	}
	defer docTagStmt.Close()

	for _, doc := range d.knowledgeDocs {
		projectID := pickKnowledgeProject(doc.Category)
		if _, err := docStmt.ExecContext(ctx, doc.ID, projectID, doc.Title, doc.Category, doc.Content, doc.Source, "user_zhangsan"); err != nil {
			return fmt.Errorf("insert knowledge doc %s: %w", doc.ID, err)
		}
		for index, tagName := range doc.Tags {
			tagID := tagIDForName(tagName)
			if _, err := tagStmt.ExecContext(ctx, tagID, tagName); err != nil {
				return fmt.Errorf("insert tag %s: %w", tagID, err)
			}
			if _, err := docTagStmt.ExecContext(ctx, fmt.Sprintf("doc_tag_%s_%02d", doc.ID, index+1), doc.ID, tagID); err != nil {
				return fmt.Errorf("insert document_tag %s/%s: %w", doc.ID, tagID, err)
			}
		}
	}
	return nil
}

func (d *demoDataset) insertGovernanceData(ctx context.Context, tx *sql.Tx) error {
	statements := []string{
		`INSERT INTO workflow_definition (id, code, name, entity_type, definition_json) VALUES ('wf_change', 'CHANGE_APPROVAL', '变更审批流', 'change_request', '{"steps":["pm","pmo"]}')`,
		`INSERT INTO workflow_instance (id, workflow_definition_id, entity_type, entity_id, status, started_by, started_at) VALUES ('wfi_change_1', 'wf_change', 'change_request', 'cr_wallet_growth', 'running', 'user_lisi', '2026-05-10')`,
		`INSERT INTO approval_instance (id, workflow_instance_id, entity_type, entity_id, requester_id, status, requested_at) VALUES ('appr_1', 'wfi_change_1', 'change_request', 'cr_wallet_growth', 'user_lisi', 'pending', '2026-05-10')`,
		`INSERT INTO approval_step (id, approval_instance_id, step_order, approver_id, status) VALUES ('appr_step_1', 'appr_1', 1, 'user_zhangsan', 'pending')`,
		`INSERT INTO change_request (id, project_id, requester_id, change_type, title, reason, impact_scope, impact_schedule, impact_cost, impact_resource, status) VALUES ('cr_wallet_growth', 'project_wallet_growth', 'user_lisi', 'schedule', '支付成功率一期排期调整', '埋点 SDK 升级依赖外部发布时间', '影响一期范围内联调任务', '预计顺延 5 天', '增加联调人力成本', '需额外研发支持', 'submitted')`,
		`INSERT INTO change_impact (id, change_request_id, impact_category, impact_description, delta_value, delta_unit) VALUES ('ci_wallet_growth', 'cr_wallet_growth', 'schedule', '关键路径顺延', 5, 'day')`,
		`INSERT INTO risk (id, project_id, owner_id, title, category, probability, impact, level, response_strategy, mitigation_plan, trigger_condition, status, due_date) VALUES ('risk_wallet_sdk', 'project_wallet_growth', 'user_zhangsan', '埋点 SDK 发布时间不稳定', 'schedule', 4, 4, 'high', 'mitigate', '提前准备兼容方案并锁定联调窗口', '外部 SDK 未按期发布', 'open', '2026-06-05')`,
		`INSERT INTO risk_response_action (id, risk_id, action_title, owner_id, due_date, status) VALUES ('risk_action_wallet_sdk', 'risk_wallet_sdk', '准备 SDK 兼容回退方案', 'user_chenchen', '2026-05-30', 'in_progress')`,
		`INSERT INTO issue (id, project_id, owner_id, title, description, severity, status, identified_at, root_cause) VALUES ('issue_wallet_report', 'project_wallet_growth', 'user_lisi', '漏斗报表口径不一致', '支付漏斗与经营报表口径存在差异', 'medium', 'open', '2026-05-18', '指标口径未统一')`,
		`INSERT INTO budget_plan (id, project_id, budget_period, amount, currency) VALUES ('budget_wallet_2026_05', 'project_wallet_growth', '2026-05', 250000, 'CNY')`,
		`INSERT INTO cost_actual (id, project_id, cost_period, amount, currency, cost_type, note) VALUES ('cost_wallet_2026_05', 'project_wallet_growth', '2026-05', 218000, 'CNY', 'labor', '一期研发与测试投入')`,
		`INSERT INTO meeting (id, project_id, title, organizer_id, meeting_time, status) VALUES ('meeting_wallet_weekly', 'project_wallet_growth', '钱包增长项目周会', 'user_lisi', '2026-05-20 10:00:00', 'completed')`,
		`INSERT INTO meeting_minutes (id, meeting_id, summary, decision_record, recorder_id) VALUES ('minutes_wallet_weekly', 'meeting_wallet_weekly', '确认埋点联调与报表核对节奏', '先完成埋点补齐，再统一漏斗口径', 'user_zhangsan')`,
		`INSERT INTO meeting_action (id, meeting_id, owner_id, title, due_date, status) VALUES ('meeting_action_wallet_1', 'meeting_wallet_weekly', 'user_chenchen', '完成 SDK 升级联调', '2026-05-27', 'in_progress')`,
		`INSERT INTO weekly_report (id, project_id, reporter_id, report_week, progress_summary, risk_summary, next_plan) VALUES ('weekly_wallet_2026w21', 'project_wallet_growth', 'user_zhangsan', '2026-W21', '埋点补齐完成 60%，漏斗核对已启动', 'SDK 发布时间仍有不确定性', '推进联调并准备回退方案')`,
		`INSERT INTO notification (id, user_id, channel, title, content, status, sent_at) VALUES ('notif_1', 'user_zhangsan', 'in_app', '风险提醒', '钱包增长项目存在高风险项待跟进', 'sent', '2026-05-20 10:10:00')`,
		`INSERT INTO audit_log (id, actor_id, entity_type, entity_id, action, before_value, after_value, trace_id) VALUES ('audit_1', 'user_zhangsan', 'risk', 'risk_wallet_sdk', 'create', NULL, '{"status":"open"}', 'trace_seed_1')`,
		`INSERT INTO attachment (id, project_id, file_name, file_uri, mime_type, uploaded_by) VALUES ('attachment_1', 'project_wallet_growth', 'wallet-growth-weekly.pdf', '/knowledge/wallet-growth-weekly.pdf', 'application/pdf', 'user_zhangsan')`,
		`INSERT INTO comment (id, entity_type, entity_id, author_id, content) VALUES ('comment_1', 'project', 'project_wallet_growth', 'user_wangmin', '请关注一期上线前的指标口径一致性。')`,
	}

	for _, statement := range statements {
		if _, err := tx.ExecContext(ctx, statement); err != nil {
			return fmt.Errorf("insert governance data %q: %w", statement, err)
		}
	}
	return nil
}

func (b *datasetBuilder) buildUsers() []domain.UserEntity {
	baseUsers := []domain.UserEntity{
		{ID: "user_zhangsan", Name: "张三", Title: "高级 PMO"},
		{ID: "user_lisi", Name: "李四", Title: "项目经理"},
		{ID: "user_wangmin", Name: "王敏", Title: "钱包科技负责人"},
		{ID: "user_chenchen", Name: "陈晨", Title: "研发负责人"},
	}

	userTitles := []string{"高级 PMO", "项目经理", "研发负责人", "产品经理", "测试负责人", "数据分析师", "业务负责人", "交付经理"}

	users := append([]domain.UserEntity{}, baseUsers...)
	for index := 0; index < 116; index++ {
		users = append(users, domain.UserEntity{
			ID:    fmt.Sprintf("user_extra_%03d", index+1),
			Name:  generateChineseName(index),
			Title: userTitles[index%len(userTitles)],
		})
	}

	return users
}

func (b *datasetBuilder) buildProjects() []datasetProject {
	baseProjects := []datasetProject{
		{ProjectEntity: domain.ProjectEntity{ID: "project_wallet_growth", OrgName: "钱包科技", Name: "钱包拉新增长项目", OwnerID: "user_wangmin", StartDate: "2026-04-03", EndDate: "2026-07-18", Status: "healthy", RelatedRevenue: true}},
		{ProjectEntity: domain.ProjectEntity{ID: "project_wallet_risk", OrgName: "钱包科技", Name: "支付风控升级项目", OwnerID: "user_chenchen", StartDate: "2026-05-06", EndDate: "2026-08-01", Status: "risk", RelatedRevenue: true}},
		{ProjectEntity: domain.ProjectEntity{ID: "project_bg_delivery", OrgName: "粤港澳大湾区BG", Name: "BG 重点项目交付治理", OwnerID: "user_lisi", StartDate: "2026-03-12", EndDate: "2026-06-30", Status: "delayed", RelatedRevenue: false}},
		{ProjectEntity: domain.ProjectEntity{ID: "project_risk_center", OrgName: "钱包科技", Name: "风险决策中台项目", OwnerID: "user_chenchen", StartDate: "2026-02-08", EndDate: "2026-07-12", Status: "risk", RelatedRevenue: true}},
		{ProjectEntity: domain.ProjectEntity{ID: "project_customer_ops", OrgName: "客户运营BG", Name: "客户运营自动化项目", OwnerID: "user_lisi", StartDate: "2026-01-22", EndDate: "2026-06-21", Status: "healthy", RelatedRevenue: true}},
		{ProjectEntity: domain.ProjectEntity{ID: "project_data_portal", OrgName: "数据平台BG", Name: "经营数据门户项目", OwnerID: "user_wangmin", StartDate: "2026-02-15", EndDate: "2026-08-10", Status: "healthy", RelatedRevenue: true}},
	}

	organizations := []string{"钱包科技", "粤港澳大湾区BG", "客户运营BG", "数据平台BG", "供应链BG", "支付业务BG"}
	themes := []string{"增长", "风控", "交付", "治理", "运营", "数据", "协同", "体验", "效率", "流程"}
	statuses := []string{"healthy", "risk", "delayed"}

	projects := append([]datasetProject{}, baseProjects...)
	for index := 0; index < 100; index++ {
		orgName := organizations[index%len(organizations)]
		startDate := addDays("2026-01-06", index*2)
		endDate := addDays(startDate, 50+(index%30))
		ownerID := b.users[index%len(b.users)].ID
		projects = append(projects, datasetProject{
			ProjectEntity: domain.ProjectEntity{
				ID:             fmt.Sprintf("project_extra_%03d", index+1),
				OrgName:        orgName,
				Name:           fmt.Sprintf("%s%s专项%03d", orgName, themes[index%len(themes)], index+1),
				OwnerID:        ownerID,
				StartDate:      startDate,
				EndDate:        endDate,
				Status:         statuses[index%len(statuses)],
				RelatedRevenue: orgName == "钱包科技" || index%4 == 0,
			},
		})
	}

	return projects
}

func (b *datasetBuilder) buildBugs(projects []datasetProject) []domain.BugEntity {
	titlePool := []string{
		"审批流按钮重复提交", "列表筛选条件未记忆", "看板拖拽顺序错乱", "甘特图时间轴偏移", "导出 CSV 缺少表头",
		"移动端卡片溢出", "字段校验提示错误", "消息通知延迟发送", "标签颜色渲染异常", "详情页面面包屑缺失",
		"附件上传后无法预览", "搜索结果分页异常", "统计图表刷新不及时", "权限不足时仍可点击按钮", "表单校验顺序混乱",
		"项目卡片状态错误", "列表行高异常", "负责人下拉为空",
	}

	base := []domain.BugEntity{
		{ID: "bug_1", Title: "支付页验证码重复发送", Severity: "high", Status: "open", AssigneeID: "user_zhangsan", ProjectID: "project_wallet_growth", CreatedAt: "2026-05-08", DueDate: "2026-05-12"},
		{ID: "bug_2", Title: "风控规则回滚后白名单失效", Severity: "high", Status: "in_progress", AssigneeID: "user_chenchen", ProjectID: "project_wallet_risk", CreatedAt: "2026-05-16", DueDate: "2026-05-22"},
		{ID: "bug_3", Title: "账单页导出为空", Severity: "medium", Status: "open", AssigneeID: "user_lisi", ProjectID: "project_wallet_growth", CreatedAt: "2026-06-03", DueDate: "2026-06-11"},
		{ID: "bug_4", Title: "移动端审批状态不同步", Severity: "medium", Status: "closed", AssigneeID: "user_zhangsan", ProjectID: "project_bg_delivery", CreatedAt: "2026-06-17", DueDate: "2026-06-21"},
	}

	severities := []string{"low", "medium", "high", "medium"}
	statuses := []string{"open", "in_progress", "closed", "open"}

	bugs := append([]domain.BugEntity{}, base...)
	for index := 0; index < 120; index++ {
		pmo_project := projects[index%len(projects)]
		assignee := b.users[(index+7)%len(b.users)]
		createdAt := addDays("2026-05-01", index)
		bugs = append(bugs, domain.BugEntity{
			ID:         fmt.Sprintf("bug_extra_%03d", index+1),
			Title:      fmt.Sprintf("%s %03d", titlePool[index%len(titlePool)], index+1),
			Severity:   severities[index%len(severities)],
			Status:     statuses[index%len(statuses)],
			AssigneeID: assignee.ID,
			ProjectID:  pmo_project.ID,
			CreatedAt:  createdAt,
			DueDate:    addDays(createdAt, 4+(index%5)),
		})
	}
	return bugs
}

func (b *datasetBuilder) buildRequirements(projects []datasetProject) []datasetRequirement {
	rootTitles := []string{"统一需求池入口", "需求分组与标签", "审批人字段扩展", "钱包支付成功率提升", "支付链路埋点补齐", "优惠券核销页体验优化", "风控白名单配置台", "项目治理流程标准化", "经营数据看板建设", "风险处理自动化", "跨部门协作台账升级", "里程碑状态同步", "需求流转自动化", "项目通知中心", "角色权限矩阵"}
	childTitles := []string{"字段配置", "流程配置", "权限校验"}
	priorities := []string{"P0", "P1", "P2"}
	statuses := []string{"planned", "in_progress", "review", "done"}
	progressRoot := []int{10, 32, 54, 76, 88, 96}
	progressChild := []int{12, 28, 46, 64, 82, 94}

	base := []datasetRequirement{
		{RequirementEntity: domain.RequirementEntity{ID: "req_1", Title: "统一需求池入口", Priority: "P0", Status: "in_progress", OwnerID: "user_zhangsan", ProjectID: "project_bg_delivery", StartDate: "2026-05-06", EndDate: "2026-05-28", Progress: 72}},
		{RequirementEntity: domain.RequirementEntity{ID: "req_1_1", Title: "需求分组与标签", Priority: "P1", Status: "review", OwnerID: "user_lisi", ProjectID: "project_bg_delivery", StartDate: "2026-05-09", EndDate: "2026-05-18", Progress: 92, ParentID: "req_1"}},
		{RequirementEntity: domain.RequirementEntity{ID: "req_1_2", Title: "审批人字段扩展", Priority: "P0", Status: "in_progress", OwnerID: "user_chenchen", ProjectID: "project_bg_delivery", StartDate: "2026-05-12", EndDate: "2026-05-26", Progress: 66, ParentID: "req_1"}},
		{RequirementEntity: domain.RequirementEntity{ID: "req_2", Title: "钱包支付成功率提升", Priority: "P0", Status: "planned", OwnerID: "user_wangmin", ProjectID: "project_wallet_growth", StartDate: "2026-06-01", EndDate: "2026-06-24", Progress: 18}},
		{RequirementEntity: domain.RequirementEntity{ID: "req_2_1", Title: "支付链路埋点补齐", Priority: "P1", Status: "planned", OwnerID: "user_zhangsan", ProjectID: "project_wallet_growth", StartDate: "2026-06-02", EndDate: "2026-06-10", Progress: 8, ParentID: "req_2"}},
		{RequirementEntity: domain.RequirementEntity{ID: "req_2_2", Title: "优惠券核销页体验优化", Priority: "P2", Status: "done", OwnerID: "user_lisi", ProjectID: "project_wallet_growth", StartDate: "2026-05-02", EndDate: "2026-05-17", Progress: 100, ParentID: "req_2"}},
		{RequirementEntity: domain.RequirementEntity{ID: "req_3", Title: "风控白名单配置台", Priority: "P1", Status: "review", OwnerID: "user_chenchen", ProjectID: "project_wallet_risk", StartDate: "2026-05-20", EndDate: "2026-06-12", Progress: 84}},
	}

	requirements := append([]datasetRequirement{}, base...)
	for groupIndex := 0; groupIndex < 30; groupIndex++ {
		rootIndex := groupIndex * 4
		rootID := fmt.Sprintf("req_extra_%03d", rootIndex+1)
		rootTitle := rootTitles[groupIndex%len(rootTitles)]
		pmo_project := projects[groupIndex%len(projects)]
		owner := b.users[(groupIndex+11)%len(b.users)]
		startDate := addDays("2026-05-08", groupIndex*2)

		requirements = append(requirements, datasetRequirement{
			RequirementEntity: domain.RequirementEntity{
				ID:        rootID,
				Title:     rootTitle,
				Priority:  priorities[groupIndex%len(priorities)],
				Status:    statuses[groupIndex%len(statuses)],
				OwnerID:   owner.ID,
				ProjectID: pmo_project.ID,
				StartDate: startDate,
				EndDate:   addDays(startDate, 14),
				Progress:  progressRoot[groupIndex%len(progressRoot)],
			},
		})

		for childIndex := 0; childIndex < 3; childIndex++ {
			itemIndex := rootIndex + childIndex + 1
			childOwner := b.users[(groupIndex+childIndex+17)%len(b.users)]
			childStart := addDays("2026-05-08", groupIndex*2+childIndex+1)
			requirements = append(requirements, datasetRequirement{
				RequirementEntity: domain.RequirementEntity{
					ID:        fmt.Sprintf("req_extra_%03d", itemIndex+1),
					Title:     fmt.Sprintf("%s - %s", rootTitle, childTitles[childIndex]),
					Priority:  priorities[(groupIndex+childIndex+1)%len(priorities)],
					Status:    statuses[(groupIndex+childIndex+1)%len(statuses)],
					OwnerID:   childOwner.ID,
					ProjectID: pmo_project.ID,
					StartDate: childStart,
					EndDate:   addDays("2026-05-08", groupIndex*2+childIndex+10),
					Progress:  progressChild[(groupIndex+childIndex)%len(progressChild)],
					ParentID:  rootID,
				},
			})
		}
	}
	return requirements
}

func (b *datasetBuilder) buildTasks(projects []datasetProject) []datasetTask {
	rootTitles := []string{"项目周报例行准备", "需求池月度治理", "缺陷归因跟进", "里程碑对齐检查", "发布节奏管控", "数据口径统一", "风险清单更新", "负责人同步会", "跨团队依赖梳理", "工作台体验优化", "周会材料输出", "审批流状态核验", "看板与甘特图核对", "里程碑验收追踪", "风险闭环复盘"}
	childTitles := []string{"输出材料整理", "数据核对", "协作人确认", "回归验证"}
	statuses := []string{"todo", "in_progress", "blocked", "done"}
	priorities := []string{"P0", "P1", "P2"}
	progressRoot := []int{0, 18, 36, 54, 72, 88}
	progressChild := []int{0, 16, 32, 48, 64, 80}

	base := []datasetTask{
		{TaskEntity: domain.TaskEntity{ID: "task_1", Title: "梳理需求池字段与权限边界", Status: "done", Priority: "P0", AssigneeID: "user_zhangsan", ProjectID: "project_bg_delivery", StartDate: "2026-05-06", DueDate: "2026-05-12", Progress: 100}},
		{TaskEntity: domain.TaskEntity{ID: "task_1_1", Title: "确认审批流字段映射", Status: "done", Priority: "P1", AssigneeID: "user_lisi", ProjectID: "project_bg_delivery", StartDate: "2026-05-07", DueDate: "2026-05-10", Progress: 100, ParentID: "task_1"}},
		{TaskEntity: domain.TaskEntity{ID: "task_1_2", Title: "补充需求池筛选器", Status: "in_progress", Priority: "P1", AssigneeID: "user_chenchen", ProjectID: "project_bg_delivery", StartDate: "2026-05-11", DueDate: "2026-05-18", Progress: 78, ParentID: "task_1"}},
		{TaskEntity: domain.TaskEntity{ID: "task_2", Title: "支付成功率埋点联调", Status: "in_progress", Priority: "P0", AssigneeID: "user_zhangsan", ProjectID: "project_wallet_growth", StartDate: "2026-06-01", DueDate: "2026-06-10", Progress: 62}},
		{TaskEntity: domain.TaskEntity{ID: "task_2_1", Title: "埋点 SDK 版本升级", Status: "blocked", Priority: "P1", AssigneeID: "user_lisi", ProjectID: "project_wallet_growth", StartDate: "2026-06-03", DueDate: "2026-06-07", Progress: 35, ParentID: "task_2"}},
		{TaskEntity: domain.TaskEntity{ID: "task_2_2", Title: "支付漏斗看板核对", Status: "todo", Priority: "P2", AssigneeID: "user_wangmin", ProjectID: "project_wallet_growth", StartDate: "2026-06-08", DueDate: "2026-06-14", Progress: 0, ParentID: "task_2"}},
		{TaskEntity: domain.TaskEntity{ID: "task_3", Title: "风控升级灰度发布", Status: "todo", Priority: "P0", AssigneeID: "user_chenchen", ProjectID: "project_wallet_risk", StartDate: "2026-05-20", DueDate: "2026-05-29", Progress: 15}},
		{TaskEntity: domain.TaskEntity{ID: "task_3_1", Title: "白名单策略回归测试", Status: "in_progress", Priority: "P1", AssigneeID: "user_lisi", ProjectID: "project_wallet_risk", StartDate: "2026-05-21", DueDate: "2026-05-27", Progress: 48, ParentID: "task_3"}},
	}

	tasks := append([]datasetTask{}, base...)
	for groupIndex := 0; groupIndex < 30; groupIndex++ {
		rootIndex := groupIndex * 4
		rootID := fmt.Sprintf("task_extra_%03d", rootIndex+1)
		rootTitle := rootTitles[groupIndex%len(rootTitles)]
		pmo_project := projects[(groupIndex+5)%len(projects)]
		owner := b.users[(groupIndex+19)%len(b.users)]
		startDate := addDays("2026-05-01", groupIndex*3)

		tasks = append(tasks, datasetTask{
			TaskEntity: domain.TaskEntity{
				ID:         rootID,
				Title:      rootTitle,
				Status:     statuses[groupIndex%len(statuses)],
				Priority:   priorities[groupIndex%len(priorities)],
				AssigneeID: owner.ID,
				ProjectID:  pmo_project.ID,
				StartDate:  startDate,
				DueDate:    addDays(startDate, 7),
				Progress:   progressRoot[groupIndex%len(progressRoot)],
			},
		})

		for childIndex := 0; childIndex < 3; childIndex++ {
			itemIndex := rootIndex + childIndex + 1
			childStart := addDays("2026-05-01", groupIndex*3+childIndex+1)
			tasks = append(tasks, datasetTask{
				TaskEntity: domain.TaskEntity{
					ID:         fmt.Sprintf("task_extra_%03d", itemIndex+1),
					Title:      fmt.Sprintf("%s - %s", rootTitle, childTitles[childIndex]),
					Status:     statuses[(groupIndex+childIndex+1)%len(statuses)],
					Priority:   priorities[(groupIndex+childIndex+1)%len(priorities)],
					AssigneeID: b.users[(groupIndex+childIndex+23)%len(b.users)].ID,
					ProjectID:  pmo_project.ID,
					StartDate:  childStart,
					DueDate:    addDays("2026-05-01", groupIndex*3+childIndex+8),
					Progress:   progressChild[(groupIndex+childIndex)%len(progressChild)],
					ParentID:   rootID,
				},
			})
		}
	}
	return tasks
}

func (b *datasetBuilder) buildMilestones(projects []datasetProject) []datasetMilestone {
	titles := []string{"治理方案评审", "首版看板上线", "试运行复盘", "流程固化完成", "指标口径锁定", "跨团队依赖清零", "系统灰度发布", "正式验收", "经营周报稳定输出", "需求池联动完成", "风险台账闭环", "团队 SOP 统一", "发布节奏收敛", "大盘指标稳定", "审批流升级完成"}
	descriptions := []string{"完成方案评审并冻结交付边界。", "可视化看板对业务方开放。", "试运行数据回收并形成改进项。", "治理流程纳入常态化机制。", "统一业务指标口径并发布说明。", "清理跨团队依赖并明确 owner。", "完成小流量灰度和回滚预案。", "完成验收并准备上线答辩。"}
	statuses := []string{"planned", "at_risk", "done", "planned"}
	progresses := []int{5, 20, 38, 55, 73, 90}

	base := []datasetMilestone{
		{MilestoneEntity: domain.MilestoneEntity{ID: "mile_1", Title: "需求池 v1 上线", Description: "统一入口完成，包含需求分组、审批人和标签能力。", Status: "done", OwnerID: "user_zhangsan", ProjectID: "project_bg_delivery", DueDate: "2026-05-18", Progress: 100, Order: 1}},
		{MilestoneEntity: domain.MilestoneEntity{ID: "mile_2", Title: "支付成功率优化一期", Description: "完成埋点补齐和关键漏斗可视化。", Status: "at_risk", OwnerID: "user_wangmin", ProjectID: "project_wallet_growth", DueDate: "2026-06-14", Progress: 68, Order: 2}},
		{MilestoneEntity: domain.MilestoneEntity{ID: "mile_3", Title: "风控白名单配置台 Beta", Description: "提供可配置白名单策略与发布回滚能力。", Status: "planned", OwnerID: "user_chenchen", ProjectID: "project_wallet_risk", DueDate: "2026-06-22", Progress: 24, Order: 3}},
		{MilestoneEntity: domain.MilestoneEntity{ID: "mile_4", Title: "BG 重点项目交付复盘", Description: "完成各项目里程碑复盘和遗留风险清单。", Status: "planned", OwnerID: "user_lisi", ProjectID: "project_bg_delivery", DueDate: "2026-06-28", Progress: 5, Order: 4}},
	}

	milestones := append([]datasetMilestone{}, base...)
	for index := 0; index < 120; index++ {
		milestones = append(milestones, datasetMilestone{
			MilestoneEntity: domain.MilestoneEntity{
				ID:          fmt.Sprintf("mile_extra_%03d", index+1),
				Title:       fmt.Sprintf("%s %03d", titles[index%len(titles)], index+1),
				Description: descriptions[index%len(descriptions)],
				Status:      statuses[index%len(statuses)],
				OwnerID:     b.users[(index+31)%len(b.users)].ID,
				ProjectID:   projects[(index+9)%len(projects)].ID,
				DueDate:     addDays("2026-05-15", index*2),
				Progress:    progresses[index%len(progresses)],
				Order:       index + 5,
			},
		})
	}
	return milestones
}

func (b *datasetBuilder) buildRevenueSnapshots() []domain.RevenueSnapshotEntity {
	base := []domain.RevenueSnapshotEntity{
		{ID: "rev_01", OrgName: "钱包科技", Month: "2026-01", Revenue: 910, Target: 1000, YoY: 0.08, RelatedProjectIDs: []string{"project_wallet_growth"}},
		{ID: "rev_02", OrgName: "钱包科技", Month: "2026-02", Revenue: 980, Target: 1000, YoY: 0.10, RelatedProjectIDs: []string{"project_wallet_growth"}},
		{ID: "rev_03", OrgName: "钱包科技", Month: "2026-03", Revenue: 1050, Target: 1020, YoY: 0.12, RelatedProjectIDs: []string{"project_wallet_growth", "project_wallet_risk"}},
		{ID: "rev_04", OrgName: "钱包科技", Month: "2026-04", Revenue: 1110, Target: 1050, YoY: 0.13, RelatedProjectIDs: []string{"project_wallet_growth", "project_wallet_risk"}},
		{ID: "rev_05", OrgName: "钱包科技", Month: "2026-05", Revenue: 1090, Target: 1080, YoY: 0.11, RelatedProjectIDs: []string{"project_wallet_growth", "project_wallet_risk"}},
		{ID: "rev_06", OrgName: "钱包科技", Month: "2026-06", Revenue: 1160, Target: 1100, YoY: 0.15, RelatedProjectIDs: []string{"project_wallet_growth", "project_wallet_risk"}},
	}

	orgs := []string{"钱包科技", "粤港澳大湾区BG", "客户运营BG", "数据平台BG"}
	relatedProjects := map[string][]string{
		"钱包科技":     {"project_wallet_growth", "project_wallet_risk", "project_risk_center"},
		"粤港澳大湾区BG": {"project_bg_delivery"},
		"客户运营BG":   {"project_customer_ops"},
		"数据平台BG":   {"project_data_portal"},
	}

	snapshots := append([]domain.RevenueSnapshotEntity{}, base...)
	for index := 0; index < 120; index++ {
		orgName := orgs[index%len(orgs)]
		snapshots = append(snapshots, domain.RevenueSnapshotEntity{
			ID:                fmt.Sprintf("rev_extra_%03d", index+1),
			OrgName:           orgName,
			Month:             addMonths("2025-01-01", index),
			Revenue:           880 + index*8 + (index%5)*11,
			Target:            920 + index*7,
			YoY:               0.06 + float64(index%12)*0.008,
			RelatedProjectIDs: slices.Clone(relatedProjects[orgName]),
		})
	}

	return snapshots
}

func (b *datasetBuilder) buildKnowledgeDocs() []datasetKnowledgeDoc {
	base := []datasetKnowledgeDoc{
		{KnowledgeDocEntity: domain.KnowledgeDocEntity{ID: "doc_career_1", Title: "PMO 转岗成长路径", Category: "career", Content: "实习生转 PMO 的关键是建立项目节奏感、风险识别能力、跨团队沟通和会议纪要闭环能力。建议先从周报、会议纪要、风险清单维护、里程碑跟踪做起。", Tags: []string{"实习生", "PMO", "成长路径"}, Source: "ismart 知识库 / PMO Onboarding"}},
		{KnowledgeDocEntity: domain.KnowledgeDocEntity{ID: "doc_career_2", Title: "PMO 入门 checklist", Category: "career", Content: "PMO 新人前 30 天建议完成：熟悉项目台账，掌握需求/缺陷/里程碑三类对象，建立周会纪要模板，并能独立跟踪 action items。", Tags: []string{"PMO", "checklist", "入门"}, Source: "ismart 知识库 / PMO Checklist"}},
		{KnowledgeDocEntity: domain.KnowledgeDocEntity{ID: "doc_leadership_1", Title: "领导对 BG 项目交付的常见关注点", Category: "leadership", Content: "领导通常关注项目是否按期交付、跨部门依赖是否被提前暴露、风险是否有 owner 和整改时限，以及项目对业务目标的直接影响。", Tags: []string{"领导", "项目", "看法"}, Source: "ismart 妙记摘录 / 重点项目周会"}},
		{KnowledgeDocEntity: domain.KnowledgeDocEntity{ID: "doc_project_1", Title: "钱包科技营收联动项目说明", Category: "project", Content: "钱包拉新增长项目与支付风控升级项目共同影响钱包科技营收表现，前者拉动新增交易规模，后者降低拦截误伤率并改善支付成功率。", Tags: []string{"钱包科技", "营收", "相关项目"}, Source: "ismart 项目周报 / 钱包科技经营专题"}},
	}

	topicPools := map[string][]string{
		"career":     {"PMO 周报模板", "需求跟进方法", "风险识别清单", "会议纪要闭环", "里程碑巡检", "跨团队协作", "状态汇报技巧", "项目台账维护"},
		"leadership": {"管理层看项目的方式", "BG 周会关注重点", "风险暴露原则", "项目健康度判断", "交付节奏评估", "跨部门依赖管理", "业务目标对齐", "里程碑异常识别"},
		"project":    {"项目大盘解读", "任务清单治理", "里程碑风险识别", "缺陷趋势分析", "需求池管理", "工作台编排", "报表联动分析", "项目看板设计"},
	}

	categories := []string{"career", "leadership", "project"}
	docs := append([]datasetKnowledgeDoc{}, base...)
	for index := 0; index < 120; index++ {
		category := categories[index%len(categories)]
		topic := topicPools[category][index%len(topicPools[category])]
		content := b.buildKnowledgeContent(category, topic)
		docs = append(docs, datasetKnowledgeDoc{
			KnowledgeDocEntity: domain.KnowledgeDocEntity{
				ID:       fmt.Sprintf("doc_extra_%03d", index+1),
				Title:    fmt.Sprintf("%s %03d", topic, index+1),
				Category: category,
				Content:  content,
				Tags:     []string{category, topic, "mock"},
				Source:   fmt.Sprintf("ismart 知识库 / %s", topic),
			},
		})
	}
	return docs
}

func (b *datasetBuilder) buildKnowledgeContent(category, topic string) string {
	paragraph := strings.TrimSpace(b.faker.Sentence(14))
	switch category {
	case "career":
		return fmt.Sprintf("围绕 %s，建议先稳定周会、周报、风险台账和里程碑节奏，再逐步承担跨团队沟通与闭环职责。%s", topic, localizeSentence(paragraph))
	case "leadership":
		return fmt.Sprintf("在 %s 场景里，管理层通常先看延期风险、owner 清晰度、业务影响和纠偏时限。%s", topic, localizeSentence(paragraph))
	default:
		return fmt.Sprintf("在 %s 场景下，建议把数据、任务、风险和动作放到同一个工作台里联动查看。%s", topic, localizeSentence(paragraph))
	}
}

func sortedOrganizationNames(projects []datasetProject) []string {
	seen := map[string]struct{}{}
	names := make([]string, 0)
	for _, pmo_project := range projects {
		if _, ok := seen[pmo_project.OrgName]; ok {
			continue
		}
		seen[pmo_project.OrgName] = struct{}{}
		names = append(names, pmo_project.OrgName)
	}
	slices.Sort(names)
	return names
}

func organizationIDForName(name string) string {
	switch name {
	case "钱包科技":
		return "org_wallet"
	case "粤港澳大湾区BG":
		return "org_gba_bg"
	case "客户运营BG":
		return "org_customer_ops"
	case "数据平台BG":
		return "org_data_platform"
	case "供应链BG":
		return "org_supply_chain"
	case "支付业务BG":
		return "org_payment_bg"
	default:
		return "org_" + slugifyASCII(name)
	}
}

func organizationCodeForName(name string) string {
	return strings.ToUpper(strings.TrimPrefix(organizationIDForName(name), "org_"))
}

func shortOrgName(name string) string {
	return strings.TrimSuffix(name, "BG")
}

func usernameForUser(user domain.UserEntity) string {
	return slugifyASCII(user.ID)
}

func emailForUser(user domain.UserEntity) string {
	return usernameForUser(user) + "@pmo.local"
}

func defaultPasswordHash() string {
	return "$2a$10$demo.pmo.seed.hash.for.db.refactor.only"
}

func roleIDForTitle(title string) string {
	switch {
	case strings.Contains(title, "PMO"):
		return "role_pmo"
	case strings.Contains(title, "项目经理"), strings.Contains(title, "交付"):
		return "role_pm"
	case strings.Contains(title, "研发"):
		return "role_rd"
	default:
		return "role_biz"
	}
}

func findUserTitle(users []domain.UserEntity, userID string) string {
	for _, user := range users {
		if user.ID == userID {
			return user.Title
		}
	}
	return ""
}

func projectCode(projectID string) string {
	return strings.ToUpper(strings.TrimPrefix(projectID, "project_"))
}

func projectPriority(status string) string {
	switch status {
	case "delayed":
		return "P0"
	case "risk":
		return "P1"
	default:
		return "P2"
	}
}

func healthStatus(status string) string {
	switch status {
	case "delayed":
		return "red"
	case "risk":
		return "yellow"
	default:
		return "green"
	}
}

func projectBudget(pmo_project datasetProject) int {
	budget := 180000 + len(pmo_project.Name)*1200
	if pmo_project.RelatedRevenue {
		budget += 80000
	}
	return budget
}

func tagIDForName(name string) string {
	return "tag_" + slugifyASCII(name)
}

func pickKnowledgeProject(category string) string {
	switch category {
	case "project":
		return "project_wallet_growth"
	case "leadership":
		return "project_bg_delivery"
	default:
		return "project_customer_ops"
	}
}

func slugifyASCII(input string) string {
	replacer := strings.NewReplacer(
		" ", "_",
		"-", "_",
		"/", "_",
		".", "_",
	)
	cleaned := replacer.Replace(strings.ToLower(input))
	var builder strings.Builder
	for _, r := range cleaned {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') || r == '_' {
			builder.WriteRune(r)
		}
	}
	if builder.Len() == 0 {
		return "seed"
	}
	return builder.String()
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

func generateChineseName(index int) string {
	surnames := []string{"赵", "钱", "孙", "李", "周", "吴", "郑", "王", "冯", "陈", "褚", "卫", "蒋", "沈", "韩", "杨"}
	givenA := []string{"子", "思", "嘉", "宇", "一", "若", "佳", "瑞", "昊", "晨", "天", "可", "乐", "安", "云", "泽"}
	givenB := []string{"宁", "远", "航", "然", "瑶", "轩", "彤", "琪", "阳", "溪", "峰", "航", "泽", "萌", "涵", "彬"}

	surname := surnames[index%len(surnames)]
	first := givenA[(index/len(surnames))%len(givenA)]
	second := givenB[(index/(len(surnames)*len(givenA)))%len(givenB)]
	return surname + first + second
}

func addDays(date string, offset int) string {
	parsed := mustParseDate(date)
	return parsed.AddDate(0, 0, offset).Format("2006-01-02")
}

func addMonths(date string, offset int) string {
	parsed := mustParseDate(date)
	return parsed.AddDate(0, offset, 0).Format("2006-01")
}

func mustParseDate(date string) time.Time {
	parsed, err := time.Parse("2006-01-02", date)
	if err != nil {
		panic(err)
	}
	return parsed
}

func localizeSentence(sentence string) string {
	replacer := strings.NewReplacer(
		".", "。",
		",", "，",
		"project", "项目",
		"meeting", "会议",
		"team", "团队",
		"delivery", "交付",
		"risk", "风险",
	)
	return replacer.Replace(sentence)
}
