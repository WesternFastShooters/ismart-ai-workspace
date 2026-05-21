-- name: ListUsers :many
SELECT id, name, title
FROM User
ORDER BY id ASC;

-- name: FindUserByName :one
SELECT id, name, title
FROM User
WHERE name = ?
LIMIT 1;

-- name: FindFirstUser :one
SELECT id, name, title
FROM User
ORDER BY id ASC
LIMIT 1;

-- name: ListProjects :many
SELECT id, orgName, name, ownerId, startDate, endDate, status, relatedRevenue
FROM Project
ORDER BY startDate ASC, id ASC;

-- name: ListRequirements :many
SELECT id, title, priority, status, ownerId, projectId, startDate, endDate, progress, parentId
FROM Requirement
ORDER BY startDate ASC, id ASC;

-- name: ListTasks :many
SELECT id, title, status, priority, assigneeId, projectId, startDate, dueDate, progress, parentId
FROM Task
ORDER BY startDate ASC, id ASC;

-- name: ListMilestones :many
SELECT id, title, description, status, ownerId, projectId, dueDate, progress, "order"
FROM Milestone
ORDER BY dueDate ASC, "order" ASC;

-- name: ListBugs :many
SELECT id, title, severity, status, assigneeId, projectId, createdAt, dueDate
FROM Bug
ORDER BY createdAt ASC;

-- name: CreateBug :exec
INSERT INTO Bug (id, title, severity, status, assigneeId, projectId, createdAt, dueDate)
VALUES (?, ?, ?, ?, ?, ?, ?, ?);

-- name: GetBugByID :one
SELECT id, title, severity, status, assigneeId, projectId, createdAt, dueDate
FROM Bug
WHERE id = ?
LIMIT 1;

-- name: ListRevenueSnapshots :many
SELECT id, orgName, month, revenue, target, yoy, relatedProjectIdsJson
FROM RevenueSnapshot
ORDER BY month ASC;

-- name: ListKnowledgeDocs :many
SELECT id, title, category, content, tagsJson, source
FROM KnowledgeDoc
ORDER BY id ASC;
