-- Preserve closed-week counts when a student record is deliberately removed.
-- Contains no student name, phone, email, contact notes or student ID.
CREATE TABLE IF NOT EXISTS closed_week_ledger (
 id TEXT PRIMARY KEY,
 member_id TEXT NOT NULL DEFAULT '',
 counted_week TEXT NOT NULL,
 source TEXT NOT NULL DEFAULT '',
 recorded_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_closed_week_ledger_week ON closed_week_ledger(counted_week);
CREATE TABLE IF NOT EXISTS studio_proposal_sets (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 actor TEXT NOT NULL,
 source TEXT NOT NULL,
 value TEXT NOT NULL,
 created_at TEXT NOT NULL
);
