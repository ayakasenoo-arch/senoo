-- These tables are needed by existing student/strategy code on a brand-new D1.
-- Do not apply this file to the Kansai production database.
CREATE TABLE IF NOT EXISTS students (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, university TEXT NOT NULL DEFAULT '', grade TEXT NOT NULL DEFAULT '',
 phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', assignee TEXT NOT NULL DEFAULT '',
 source TEXT NOT NULL DEFAULT '', stage TEXT NOT NULL DEFAULT '未接触', last_contact TEXT NOT NULL DEFAULT '',
 next_contact TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', notice_confirmed INTEGER NOT NULL DEFAULT 0,
 version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_students_stage ON students(stage);
CREATE INDEX IF NOT EXISTS idx_students_next_contact ON students(next_contact);
CREATE TABLE IF NOT EXISTS student_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,student_id TEXT NOT NULL,actor TEXT NOT NULL,
 action TEXT NOT NULL,occurred_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS student_invitation_settings (
 student_id TEXT PRIMARY KEY,assignee_member_id TEXT NOT NULL DEFAULT '',
 application_date TEXT NOT NULL DEFAULT '',count_policy TEXT NOT NULL DEFAULT 'pending',updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS student_invitation_events (
 student_id TEXT PRIMARY KEY,member_id TEXT NOT NULL,counted_week TEXT NOT NULL,
 application_date TEXT NOT NULL,counted_at TEXT NOT NULL,actor TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_invitation_event_member_week ON student_invitation_events(member_id,counted_week);
CREATE TABLE IF NOT EXISTS weekly_strategy (
 week_start TEXT PRIMARY KEY,plan_text TEXT NOT NULL DEFAULT '',execution_text TEXT NOT NULL DEFAULT '',
 analysis_json TEXT NOT NULL DEFAULT '',analysis_input_hash TEXT NOT NULL DEFAULT '',
 analysis_model TEXT NOT NULL DEFAULT '',analysis_at TEXT NOT NULL DEFAULT '',updated_by TEXT NOT NULL DEFAULT '',
 updated_at TEXT NOT NULL DEFAULT '',version INTEGER NOT NULL DEFAULT 0
);
