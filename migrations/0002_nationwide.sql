-- Nationwide configuration is isolated from historical app_state and student records.
CREATE TABLE IF NOT EXISTS branch_settings (
 key TEXT PRIMARY KEY,
 value TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS studio_access (
 token_hash TEXT PRIMARY KEY,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS studio_draft (
 id INTEGER PRIMARY KEY CHECK (id=1),
 value TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 0,
 updated_at TEXT NOT NULL,
 updated_by TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS studio_history (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 actor TEXT NOT NULL,
 kind TEXT NOT NULL,
 old_value TEXT NOT NULL,
 new_value TEXT NOT NULL,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS studio_published (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 actor TEXT NOT NULL,
 value TEXT NOT NULL,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS design_assets (
 id TEXT PRIMARY KEY,
 mime TEXT NOT NULL,
 bytes BLOB NOT NULL,
 created_at TEXT NOT NULL
);
