PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS User (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Project (
  id TEXT PRIMARY KEY,
  orgName TEXT NOT NULL,
  name TEXT NOT NULL,
  ownerId TEXT NOT NULL,
  startDate TEXT NOT NULL,
  endDate TEXT NOT NULL,
  status TEXT NOT NULL,
  relatedRevenue INTEGER NOT NULL,
  FOREIGN KEY (ownerId) REFERENCES User(id)
);

CREATE TABLE IF NOT EXISTS Bug (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  severity TEXT NOT NULL,
  status TEXT NOT NULL,
  assigneeId TEXT NOT NULL,
  projectId TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  dueDate TEXT NOT NULL,
  FOREIGN KEY (assigneeId) REFERENCES User(id),
  FOREIGN KEY (projectId) REFERENCES Project(id)
);

CREATE TABLE IF NOT EXISTS Requirement (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  priority TEXT NOT NULL,
  status TEXT NOT NULL,
  ownerId TEXT NOT NULL,
  projectId TEXT NOT NULL,
  startDate TEXT NOT NULL,
  endDate TEXT NOT NULL,
  progress INTEGER NOT NULL,
  parentId TEXT,
  FOREIGN KEY (ownerId) REFERENCES User(id),
  FOREIGN KEY (projectId) REFERENCES Project(id),
  FOREIGN KEY (parentId) REFERENCES Requirement(id)
);

CREATE TABLE IF NOT EXISTS Task (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  priority TEXT NOT NULL,
  assigneeId TEXT NOT NULL,
  projectId TEXT NOT NULL,
  startDate TEXT NOT NULL,
  dueDate TEXT NOT NULL,
  progress INTEGER NOT NULL,
  parentId TEXT,
  FOREIGN KEY (assigneeId) REFERENCES User(id),
  FOREIGN KEY (projectId) REFERENCES Project(id),
  FOREIGN KEY (parentId) REFERENCES Task(id)
);

CREATE TABLE IF NOT EXISTS Milestone (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL,
  ownerId TEXT NOT NULL,
  projectId TEXT NOT NULL,
  dueDate TEXT NOT NULL,
  progress INTEGER NOT NULL,
  "order" INTEGER NOT NULL,
  FOREIGN KEY (ownerId) REFERENCES User(id),
  FOREIGN KEY (projectId) REFERENCES Project(id)
);

CREATE TABLE IF NOT EXISTS RevenueSnapshot (
  id TEXT PRIMARY KEY,
  orgName TEXT NOT NULL,
  month TEXT NOT NULL,
  revenue INTEGER NOT NULL,
  target INTEGER NOT NULL,
  yoy REAL NOT NULL,
  relatedProjectIdsJson TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS KnowledgeDoc (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  content TEXT NOT NULL,
  tagsJson TEXT NOT NULL,
  source TEXT NOT NULL
);
