package seed

import (
	"context"
	"database/sql"
	"encoding/json"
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

func (d *demoDataset) insertUsers(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO User (id, name, title) VALUES (?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, user := range d.users {
		if _, err := stmt.ExecContext(ctx, user.ID, user.Name, user.Title); err != nil {
			return fmt.Errorf("insert user %s: %w", user.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertProjects(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO Project (id, orgName, name, ownerId, startDate, endDate, status, relatedRevenue) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, project := range d.projects {
		relatedRevenue := 0
		if project.RelatedRevenue {
			relatedRevenue = 1
		}
		if _, err := stmt.ExecContext(ctx, project.ID, project.OrgName, project.Name, project.OwnerID, project.StartDate, project.EndDate, project.Status, relatedRevenue); err != nil {
			return fmt.Errorf("insert project %s: %w", project.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertBugs(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO Bug (id, title, severity, status, assigneeId, projectId, createdAt, dueDate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, bug := range d.bugs {
		if _, err := stmt.ExecContext(ctx, bug.ID, bug.Title, bug.Severity, bug.Status, bug.AssigneeID, bug.ProjectID, bug.CreatedAt, bug.DueDate); err != nil {
			return fmt.Errorf("insert bug %s: %w", bug.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertRequirements(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO Requirement (id, title, priority, status, ownerId, projectId, startDate, endDate, progress, parentId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, requirement := range d.requirements {
		var parentID any
		if requirement.ParentID != "" {
			parentID = requirement.ParentID
		}
		if _, err := stmt.ExecContext(ctx, requirement.ID, requirement.Title, requirement.Priority, requirement.Status, requirement.OwnerID, requirement.ProjectID, requirement.StartDate, requirement.EndDate, requirement.Progress, parentID); err != nil {
			return fmt.Errorf("insert requirement %s: %w", requirement.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertTasks(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO Task (id, title, status, priority, assigneeId, projectId, startDate, dueDate, progress, parentId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, task := range d.tasks {
		var parentID any
		if task.ParentID != "" {
			parentID = task.ParentID
		}
		if _, err := stmt.ExecContext(ctx, task.ID, task.Title, task.Status, task.Priority, task.AssigneeID, task.ProjectID, task.StartDate, task.DueDate, task.Progress, parentID); err != nil {
			return fmt.Errorf("insert task %s: %w", task.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertMilestones(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO Milestone (id, title, description, status, ownerId, projectId, dueDate, progress, "order") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, milestone := range d.milestones {
		if _, err := stmt.ExecContext(ctx, milestone.ID, milestone.Title, milestone.Description, milestone.Status, milestone.OwnerID, milestone.ProjectID, milestone.DueDate, milestone.Progress, milestone.Order); err != nil {
			return fmt.Errorf("insert milestone %s: %w", milestone.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertRevenueSnapshots(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO RevenueSnapshot (id, orgName, month, revenue, target, yoy, relatedProjectIdsJson) VALUES (?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, snapshot := range d.revenueSnapshots {
		relatedProjectIDs, err := json.Marshal(snapshot.RelatedProjectIDs)
		if err != nil {
			return fmt.Errorf("marshal related project ids for %s: %w", snapshot.ID, err)
		}
		if _, err := stmt.ExecContext(ctx, snapshot.ID, snapshot.OrgName, snapshot.Month, snapshot.Revenue, snapshot.Target, snapshot.YoY, string(relatedProjectIDs)); err != nil {
			return fmt.Errorf("insert revenue snapshot %s: %w", snapshot.ID, err)
		}
	}
	return nil
}

func (d *demoDataset) insertKnowledgeDocs(ctx context.Context, tx *sql.Tx) error {
	stmt, err := tx.PrepareContext(ctx, `INSERT INTO KnowledgeDoc (id, title, category, content, tagsJson, source) VALUES (?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, doc := range d.knowledgeDocs {
		tags, err := json.Marshal(doc.Tags)
		if err != nil {
			return fmt.Errorf("marshal tags for %s: %w", doc.ID, err)
		}
		if _, err := stmt.ExecContext(ctx, doc.ID, doc.Title, doc.Category, doc.Content, string(tags), doc.Source); err != nil {
			return fmt.Errorf("insert knowledge doc %s: %w", doc.ID, err)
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
		project := projects[index%len(projects)]
		assignee := b.users[(index+7)%len(b.users)]
		createdAt := addDays("2026-05-01", index)
		bugs = append(bugs, domain.BugEntity{
			ID:         fmt.Sprintf("bug_extra_%03d", index+1),
			Title:      fmt.Sprintf("%s %03d", titlePool[index%len(titlePool)], index+1),
			Severity:   severities[index%len(severities)],
			Status:     statuses[index%len(statuses)],
			AssigneeID: assignee.ID,
			ProjectID:  project.ID,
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
		project := projects[groupIndex%len(projects)]
		owner := b.users[(groupIndex+11)%len(b.users)]
		startDate := addDays("2026-05-08", groupIndex*2)

		requirements = append(requirements, datasetRequirement{
			RequirementEntity: domain.RequirementEntity{
				ID:        rootID,
				Title:     rootTitle,
				Priority:  priorities[groupIndex%len(priorities)],
				Status:    statuses[groupIndex%len(statuses)],
				OwnerID:   owner.ID,
				ProjectID: project.ID,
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
					ProjectID: project.ID,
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
		project := projects[(groupIndex+5)%len(projects)]
		owner := b.users[(groupIndex+19)%len(b.users)]
		startDate := addDays("2026-05-01", groupIndex*3)

		tasks = append(tasks, datasetTask{
			TaskEntity: domain.TaskEntity{
				ID:         rootID,
				Title:      rootTitle,
				Status:     statuses[groupIndex%len(statuses)],
				Priority:   priorities[groupIndex%len(priorities)],
				AssigneeID: owner.ID,
				ProjectID:  project.ID,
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
					ProjectID:  project.ID,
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
