PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS KnowledgeDoc;
DROP TABLE IF EXISTS RevenueSnapshot;
DROP TABLE IF EXISTS Milestone;
DROP TABLE IF EXISTS Task;
DROP TABLE IF EXISTS Requirement;
DROP TABLE IF EXISTS Bug;
DROP TABLE IF EXISTS Project;
DROP TABLE IF EXISTS User;

DROP VIEW IF EXISTS KnowledgeDoc;
DROP VIEW IF EXISTS RevenueSnapshot;
DROP VIEW IF EXISTS Milestone;
DROP VIEW IF EXISTS Task;
DROP VIEW IF EXISTS Requirement;
DROP VIEW IF EXISTS Bug;
DROP VIEW IF EXISTS Project;
DROP VIEW IF EXISTS User;

DROP TRIGGER IF EXISTS bug_view_insert;

DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS notification;
DROP TABLE IF EXISTS approval_step;
DROP TABLE IF EXISTS approval_instance;
DROP TABLE IF EXISTS workflow_instance;
DROP TABLE IF EXISTS workflow_definition;
DROP TABLE IF EXISTS comment;
DROP TABLE IF EXISTS attachment;
DROP TABLE IF EXISTS document_tag;
DROP TABLE IF EXISTS tag;
DROP TABLE IF EXISTS pmo_document;
DROP TABLE IF EXISTS weekly_report;
DROP TABLE IF EXISTS meeting_action;
DROP TABLE IF EXISTS meeting_minutes;
DROP TABLE IF EXISTS meeting;
DROP TABLE IF EXISTS revenue_project_link;
DROP TABLE IF EXISTS pmo_revenue_snapshot;
DROP TABLE IF EXISTS cost_actual;
DROP TABLE IF EXISTS budget_plan;
DROP TABLE IF EXISTS pmo_bug;
DROP TABLE IF EXISTS issue;
DROP TABLE IF EXISTS risk_response_action;
DROP TABLE IF EXISTS risk;
DROP TABLE IF EXISTS change_impact;
DROP TABLE IF EXISTS change_request;
DROP TABLE IF EXISTS requirement_relation;
DROP TABLE IF EXISTS pmo_requirement;
DROP TABLE IF EXISTS timesheet;
DROP TABLE IF EXISTS resource_allocation;
DROP TABLE IF EXISTS task_dependency;
DROP TABLE IF EXISTS pmo_milestone;
DROP TABLE IF EXISTS pmo_task;
DROP TABLE IF EXISTS wbs_node;
DROP TABLE IF EXISTS project_member;
DROP TABLE IF EXISTS project_status_history;
DROP TABLE IF EXISTS project_phase;
DROP TABLE IF EXISTS pmo_project;
DROP TABLE IF EXISTS program;
DROP TABLE IF EXISTS portfolio;
DROP TABLE IF EXISTS role_permission;
DROP TABLE IF EXISTS user_role;
DROP TABLE IF EXISTS permission;
DROP TABLE IF EXISTS role;
DROP TABLE IF EXISTS user_account;
DROP TABLE IF EXISTS department;
DROP TABLE IF EXISTS organization;

PRAGMA foreign_keys = ON;

CREATE TABLE organization (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  short_name TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE department (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  parent_department_id TEXT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  manager_id TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (organization_id) REFERENCES organization(id),
  FOREIGN KEY (parent_department_id) REFERENCES department(id)
);

CREATE TABLE user_account (
  id TEXT PRIMARY KEY,
  organization_id TEXT,
  department_id TEXT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  mobile TEXT,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  employee_no TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (organization_id) REFERENCES organization(id),
  FOREIGN KEY (department_id) REFERENCES department(id)
);

CREATE TABLE role (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'project',
  description TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE permission (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  resource TEXT NOT NULL,
  action TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE user_role (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  project_id TEXT,
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES user_account(id),
  FOREIGN KEY (role_id) REFERENCES role(id)
);

CREATE TABLE role_permission (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL,
  permission_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (role_id) REFERENCES role(id),
  FOREIGN KEY (permission_id) REFERENCES permission(id)
);

CREATE TABLE portfolio (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  owner_id TEXT,
  priority TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'active',
  description TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (organization_id) REFERENCES organization(id),
  FOREIGN KEY (owner_id) REFERENCES user_account(id)
);

CREATE TABLE program (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  portfolio_id TEXT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  manager_id TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  description TEXT,
  start_date TEXT,
  planned_end_date TEXT,
  actual_end_date TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (organization_id) REFERENCES organization(id),
  FOREIGN KEY (portfolio_id) REFERENCES portfolio(id),
  FOREIGN KEY (manager_id) REFERENCES user_account(id)
);

CREATE TABLE pmo_project (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  portfolio_id TEXT,
  program_id TEXT,
  owner_department_id TEXT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  project_type TEXT NOT NULL DEFAULT 'delivery',
  priority TEXT NOT NULL DEFAULT 'medium',
  sponsor_id TEXT,
  manager_id TEXT NOT NULL,
  start_date TEXT NOT NULL,
  planned_end_date TEXT NOT NULL,
  actual_end_date TEXT,
  status TEXT NOT NULL DEFAULT 'planned',
  health_status TEXT NOT NULL DEFAULT 'green',
  budget_amount INTEGER NOT NULL DEFAULT 0,
  is_revenue_related INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  charter TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (organization_id) REFERENCES organization(id),
  FOREIGN KEY (portfolio_id) REFERENCES portfolio(id),
  FOREIGN KEY (program_id) REFERENCES program(id),
  FOREIGN KEY (owner_department_id) REFERENCES department(id),
  FOREIGN KEY (sponsor_id) REFERENCES user_account(id),
  FOREIGN KEY (manager_id) REFERENCES user_account(id)
);

CREATE TABLE project_phase (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  phase_order INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned',
  planned_start_date TEXT,
  planned_end_date TEXT,
  actual_start_date TEXT,
  actual_end_date TEXT,
  gate_status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id)
);

CREATE TABLE project_status_history (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  previous_status TEXT,
  current_status TEXT NOT NULL,
  previous_health_status TEXT,
  current_health_status TEXT NOT NULL,
  changed_by TEXT,
  changed_at TEXT NOT NULL,
  change_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (changed_by) REFERENCES user_account(id)
);

CREATE TABLE project_member (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role_id TEXT,
  responsibility TEXT,
  allocation_percent INTEGER NOT NULL DEFAULT 100,
  joined_at TEXT,
  left_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (user_id) REFERENCES user_account(id),
  FOREIGN KEY (role_id) REFERENCES role(id)
);

CREATE TABLE wbs_node (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  parent_wbs_node_id TEXT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  node_type TEXT NOT NULL DEFAULT 'work_package',
  node_order INTEGER NOT NULL DEFAULT 1,
  owner_id TEXT,
  planned_start_date TEXT,
  planned_end_date TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (parent_wbs_node_id) REFERENCES wbs_node(id),
  FOREIGN KEY (owner_id) REFERENCES user_account(id)
);

CREATE TABLE pmo_task (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  wbs_node_id TEXT,
  parent_task_id TEXT,
  requirement_id TEXT,
  phase_id TEXT,
  title TEXT NOT NULL,
  task_type TEXT NOT NULL DEFAULT 'execution',
  status TEXT NOT NULL DEFAULT 'todo',
  priority TEXT NOT NULL DEFAULT 'P1',
  assignee_id TEXT NOT NULL,
  planned_start_date TEXT NOT NULL,
  planned_end_date TEXT NOT NULL,
  actual_start_date TEXT,
  actual_end_date TEXT,
  progress INTEGER NOT NULL DEFAULT 0,
  workload_hours INTEGER NOT NULL DEFAULT 0,
  remaining_hours INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (wbs_node_id) REFERENCES wbs_node(id),
  FOREIGN KEY (parent_task_id) REFERENCES pmo_task(id),
  FOREIGN KEY (phase_id) REFERENCES project_phase(id),
  FOREIGN KEY (assignee_id) REFERENCES user_account(id)
);

CREATE TABLE task_dependency (
  id TEXT PRIMARY KEY,
  predecessor_task_id TEXT NOT NULL,
  successor_task_id TEXT NOT NULL,
  dependency_type TEXT NOT NULL DEFAULT 'finish_to_start',
  lag_days INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (predecessor_task_id) REFERENCES pmo_task(id),
  FOREIGN KEY (successor_task_id) REFERENCES pmo_task(id)
);

CREATE TABLE pmo_milestone (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  phase_id TEXT,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned',
  due_date TEXT NOT NULL,
  actual_date TEXT,
  progress INTEGER NOT NULL DEFAULT 0,
  display_order INTEGER NOT NULL DEFAULT 1,
  acceptance_criteria TEXT,
  acceptance_result TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (phase_id) REFERENCES project_phase(id),
  FOREIGN KEY (owner_id) REFERENCES user_account(id)
);

CREATE TABLE resource_allocation (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  task_id TEXT,
  user_id TEXT NOT NULL,
  role_id TEXT,
  allocation_percent INTEGER NOT NULL DEFAULT 100,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (task_id) REFERENCES pmo_task(id),
  FOREIGN KEY (user_id) REFERENCES user_account(id),
  FOREIGN KEY (role_id) REFERENCES role(id)
);

CREATE TABLE timesheet (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  task_id TEXT,
  user_id TEXT NOT NULL,
  work_date TEXT NOT NULL,
  hours REAL NOT NULL,
  work_type TEXT NOT NULL DEFAULT 'delivery',
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (task_id) REFERENCES pmo_task(id),
  FOREIGN KEY (user_id) REFERENCES user_account(id)
);

CREATE TABLE pmo_requirement (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  parent_requirement_id TEXT,
  proposer_id TEXT,
  owner_id TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'internal',
  business_value TEXT,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'P1',
  status TEXT NOT NULL DEFAULT 'planned',
  planned_start_date TEXT NOT NULL,
  planned_end_date TEXT NOT NULL,
  actual_end_date TEXT,
  progress INTEGER NOT NULL DEFAULT 0,
  review_result TEXT,
  decision_record TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (parent_requirement_id) REFERENCES pmo_requirement(id),
  FOREIGN KEY (proposer_id) REFERENCES user_account(id),
  FOREIGN KEY (owner_id) REFERENCES user_account(id)
);

CREATE TABLE requirement_relation (
  id TEXT PRIMARY KEY,
  requirement_id TEXT NOT NULL,
  related_entity_type TEXT NOT NULL,
  related_entity_id TEXT NOT NULL,
  relation_type TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (requirement_id) REFERENCES pmo_requirement(id)
);

CREATE TABLE change_request (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  requirement_id TEXT,
  requester_id TEXT NOT NULL,
  change_type TEXT NOT NULL,
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  impact_scope TEXT,
  impact_schedule TEXT,
  impact_cost TEXT,
  impact_resource TEXT,
  status TEXT NOT NULL DEFAULT 'submitted',
  approved_at TEXT,
  approved_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (requirement_id) REFERENCES pmo_requirement(id),
  FOREIGN KEY (requester_id) REFERENCES user_account(id),
  FOREIGN KEY (approved_by) REFERENCES user_account(id)
);

CREATE TABLE change_impact (
  id TEXT PRIMARY KEY,
  change_request_id TEXT NOT NULL,
  impact_category TEXT NOT NULL,
  impact_description TEXT NOT NULL,
  delta_value REAL,
  delta_unit TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (change_request_id) REFERENCES change_request(id)
);

CREATE TABLE risk (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  probability INTEGER NOT NULL,
  impact INTEGER NOT NULL,
  level TEXT NOT NULL,
  response_strategy TEXT NOT NULL,
  mitigation_plan TEXT,
  trigger_condition TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (owner_id) REFERENCES user_account(id)
);

CREATE TABLE risk_response_action (
  id TEXT PRIMARY KEY,
  risk_id TEXT NOT NULL,
  action_title TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  due_date TEXT,
  status TEXT NOT NULL DEFAULT 'todo',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (risk_id) REFERENCES risk(id),
  FOREIGN KEY (owner_id) REFERENCES user_account(id)
);

CREATE TABLE issue (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  severity TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open',
  identified_at TEXT NOT NULL,
  resolved_at TEXT,
  root_cause TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (owner_id) REFERENCES user_account(id)
);

CREATE TABLE pmo_bug (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  requirement_id TEXT,
  assignee_id TEXT NOT NULL,
  title TEXT NOT NULL,
  severity TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL,
  due_date TEXT NOT NULL,
  resolved_at TEXT,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (requirement_id) REFERENCES pmo_requirement(id),
  FOREIGN KEY (assignee_id) REFERENCES user_account(id)
);

CREATE TABLE budget_plan (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  phase_id TEXT,
  budget_period TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (phase_id) REFERENCES project_phase(id)
);

CREATE TABLE cost_actual (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  phase_id TEXT,
  cost_period TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY',
  cost_type TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (phase_id) REFERENCES project_phase(id)
);

CREATE TABLE pmo_revenue_snapshot (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  snapshot_month TEXT NOT NULL,
  revenue_amount INTEGER NOT NULL,
  target_amount INTEGER NOT NULL,
  yoy_rate REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (organization_id) REFERENCES organization(id)
);

CREATE TABLE revenue_project_link (
  id TEXT PRIMARY KEY,
  snapshot_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (snapshot_id) REFERENCES pmo_revenue_snapshot(id),
  FOREIGN KEY (project_id) REFERENCES pmo_project(id)
);

CREATE TABLE meeting (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  title TEXT NOT NULL,
  organizer_id TEXT NOT NULL,
  meeting_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (organizer_id) REFERENCES user_account(id)
);

CREATE TABLE meeting_minutes (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  decision_record TEXT,
  recorder_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (meeting_id) REFERENCES meeting(id),
  FOREIGN KEY (recorder_id) REFERENCES user_account(id)
);

CREATE TABLE meeting_action (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL,
  due_date TEXT,
  status TEXT NOT NULL DEFAULT 'todo',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (meeting_id) REFERENCES meeting(id),
  FOREIGN KEY (owner_id) REFERENCES user_account(id)
);

CREATE TABLE weekly_report (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  reporter_id TEXT NOT NULL,
  report_week TEXT NOT NULL,
  progress_summary TEXT NOT NULL,
  risk_summary TEXT,
  next_plan TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (reporter_id) REFERENCES user_account(id)
);

CREATE TABLE pmo_document (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  content TEXT NOT NULL,
  source TEXT NOT NULL,
  version_label TEXT NOT NULL DEFAULT 'v1',
  author_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (author_id) REFERENCES user_account(id)
);

CREATE TABLE tag (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE document_tag (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (document_id) REFERENCES pmo_document(id),
  FOREIGN KEY (tag_id) REFERENCES tag(id)
);

CREATE TABLE attachment (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  document_id TEXT,
  file_name TEXT NOT NULL,
  file_uri TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  uploaded_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES pmo_project(id),
  FOREIGN KEY (document_id) REFERENCES pmo_document(id),
  FOREIGN KEY (uploaded_by) REFERENCES user_account(id)
);

CREATE TABLE comment (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  author_id TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (author_id) REFERENCES user_account(id)
);

CREATE TABLE workflow_definition (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  definition_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE workflow_instance (
  id TEXT PRIMARY KEY,
  workflow_definition_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'running',
  started_by TEXT,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (workflow_definition_id) REFERENCES workflow_definition(id),
  FOREIGN KEY (started_by) REFERENCES user_account(id)
);

CREATE TABLE approval_instance (
  id TEXT PRIMARY KEY,
  workflow_instance_id TEXT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  requester_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  requested_at TEXT NOT NULL,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (workflow_instance_id) REFERENCES workflow_instance(id),
  FOREIGN KEY (requester_id) REFERENCES user_account(id)
);

CREATE TABLE approval_step (
  id TEXT PRIMARY KEY,
  approval_instance_id TEXT NOT NULL,
  step_order INTEGER NOT NULL,
  approver_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  decision_note TEXT,
  decided_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (approval_instance_id) REFERENCES approval_instance(id),
  FOREIGN KEY (approver_id) REFERENCES user_account(id)
);

CREATE TABLE notification (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  channel TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  sent_at TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES user_account(id)
);

CREATE TABLE audit_log (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  before_value TEXT,
  after_value TEXT,
  trace_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_by TEXT,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (actor_id) REFERENCES user_account(id)
);

CREATE INDEX idx_department_org ON department(organization_id);
CREATE INDEX idx_user_org ON user_account(organization_id);
CREATE INDEX idx_user_department ON user_account(department_id);
CREATE INDEX idx_program_portfolio ON program(portfolio_id);
CREATE INDEX idx_project_org ON pmo_project(organization_id);
CREATE INDEX idx_project_portfolio ON pmo_project(portfolio_id);
CREATE INDEX idx_project_program ON pmo_project(program_id);
CREATE INDEX idx_project_manager ON pmo_project(manager_id);
CREATE INDEX idx_project_member_project ON project_member(project_id);
CREATE INDEX idx_project_member_user ON project_member(user_id);
CREATE INDEX idx_requirement_project ON pmo_requirement(project_id);
CREATE INDEX idx_task_project ON pmo_task(project_id);
CREATE INDEX idx_task_assignee ON pmo_task(assignee_id);
CREATE INDEX idx_milestone_project ON pmo_milestone(project_id);
CREATE INDEX idx_bug_project ON pmo_bug(project_id);
CREATE INDEX idx_bug_assignee ON pmo_bug(assignee_id);
CREATE INDEX idx_revenue_snapshot_org ON pmo_revenue_snapshot(organization_id);
CREATE INDEX idx_revenue_project_link_snapshot ON revenue_project_link(snapshot_id);
CREATE INDEX idx_document_project ON pmo_document(project_id);
CREATE INDEX idx_document_tag_document ON document_tag(document_id);

CREATE VIEW User AS
SELECT
  id,
  display_name AS name,
  job_title AS title
FROM user_account
WHERE deleted_at IS NULL;

CREATE VIEW Project AS
SELECT
  p.id,
  org.name AS orgName,
  p.name,
  p.manager_id AS ownerId,
  p.start_date AS startDate,
  p.planned_end_date AS endDate,
  p.status,
  p.is_revenue_related AS relatedRevenue
FROM pmo_project p
JOIN organization org ON org.id = p.organization_id
WHERE p.deleted_at IS NULL
  AND org.deleted_at IS NULL;

CREATE VIEW Requirement AS
SELECT
  id,
  title,
  priority,
  status,
  owner_id AS ownerId,
  project_id AS projectId,
  planned_start_date AS startDate,
  planned_end_date AS endDate,
  progress,
  parent_requirement_id AS parentId
FROM pmo_requirement
WHERE deleted_at IS NULL;

CREATE VIEW Task AS
SELECT
  id,
  title,
  status,
  priority,
  assignee_id AS assigneeId,
  project_id AS projectId,
  planned_start_date AS startDate,
  planned_end_date AS dueDate,
  progress,
  parent_task_id AS parentId
FROM pmo_task
WHERE deleted_at IS NULL;

CREATE VIEW Milestone AS
SELECT
  id,
  title,
  description,
  status,
  owner_id AS ownerId,
  project_id AS projectId,
  due_date AS dueDate,
  progress,
  display_order AS "order"
FROM pmo_milestone
WHERE deleted_at IS NULL;

CREATE VIEW Bug AS
SELECT
  id,
  title,
  severity,
  status,
  assignee_id AS assigneeId,
  project_id AS projectId,
  created_at AS createdAt,
  due_date AS dueDate
FROM pmo_bug
WHERE deleted_at IS NULL;

CREATE VIEW RevenueSnapshot AS
SELECT
  rs.id,
  org.name AS orgName,
  rs.snapshot_month AS month,
  rs.revenue_amount AS revenue,
  rs.target_amount AS target,
  rs.yoy_rate AS yoy,
  CASE
    WHEN COUNT(rpl.project_id) = 0 THEN '[]'
    ELSE '[' || GROUP_CONCAT('"' || rpl.project_id || '"', ',') || ']'
  END AS relatedProjectIdsJson
FROM pmo_revenue_snapshot rs
JOIN organization org ON org.id = rs.organization_id
LEFT JOIN revenue_project_link rpl ON rpl.snapshot_id = rs.id AND rpl.deleted_at IS NULL
WHERE rs.deleted_at IS NULL
  AND org.deleted_at IS NULL
GROUP BY rs.id, org.name, rs.snapshot_month, rs.revenue_amount, rs.target_amount, rs.yoy_rate;

CREATE VIEW KnowledgeDoc AS
SELECT
  d.id,
  d.title,
  d.category,
  d.content,
  CASE
    WHEN COUNT(t.id) = 0 THEN '[]'
    ELSE '[' || GROUP_CONCAT('"' || REPLACE(t.name, '"', '""') || '"', ',') || ']'
  END AS tagsJson,
  d.source
FROM pmo_document d
LEFT JOIN document_tag dt ON dt.document_id = d.id AND dt.deleted_at IS NULL
LEFT JOIN tag t ON t.id = dt.tag_id AND t.deleted_at IS NULL
WHERE d.deleted_at IS NULL
GROUP BY d.id, d.title, d.category, d.content, d.source;

CREATE TRIGGER bug_view_insert
INSTEAD OF INSERT ON Bug
BEGIN
  INSERT INTO pmo_bug (
    id,
    project_id,
    assignee_id,
    title,
    severity,
    status,
    created_at,
    due_date
  ) VALUES (
    NEW.id,
    NEW.projectId,
    NEW.assigneeId,
    NEW.title,
    NEW.severity,
    COALESCE(NEW.status, 'open'),
    NEW.createdAt,
    NEW.dueDate
  );
END;
