import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dataDir = path.resolve(process.env.DATA_DIR || "data");
fs.mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(path.join(dataDir, "atswa.db"));

const SCHEMA_VERSION = 4;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name     TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    username      TEXT NOT NULL UNIQUE,
    student_id    TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone         TEXT,
    level         TEXT,
    email_reminders INTEGER NOT NULL DEFAULT 1,
    result_alerts   INTEGER NOT NULL DEFAULT 1,
    weekly_report   INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    used_at    TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subjects (
    code          TEXT PRIMARY KEY,
    title         TEXT NOT NULL,
    level         TEXT NOT NULL,
    lessons_total INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS topics (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_code TEXT NOT NULL REFERENCES subjects(code),
    title        TEXT NOT NULL,
    position     INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notes (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id INTEGER NOT NULL REFERENCES topics(id),
    summary  TEXT NOT NULL,
    body     TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS flashcards (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id INTEGER NOT NULL REFERENCES topics(id),
    front    TEXT NOT NULL,
    back     TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS questions (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_code  TEXT NOT NULL REFERENCES subjects(code),
    topic_id      INTEGER REFERENCES topics(id),
    prompt        TEXT NOT NULL,
    options       TEXT NOT NULL,
    correct_index INTEGER NOT NULL,
    explanation   TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS assessments (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    kind               TEXT NOT NULL CHECK (kind IN ('practice', 'exam')),
    subject_code       TEXT REFERENCES subjects(code),
    topic_id           INTEGER REFERENCES topics(id),
    title              TEXT NOT NULL,
    description        TEXT NOT NULL,
    question_count     INTEGER NOT NULL,
    time_limit_minutes INTEGER NOT NULL,
    schedule_label     TEXT
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assessment_id     INTEGER NOT NULL REFERENCES assessments(id),
    question_ids      TEXT NOT NULL,
    flagged_ids       TEXT,
    mode              TEXT,
    started_at        TEXT NOT NULL,
    submitted_at      TEXT,
    score             INTEGER,
    total             INTEGER,
    time_spent_seconds INTEGER
  );

  CREATE TABLE IF NOT EXISTS answers (
    attempt_id    INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
    question_id   INTEGER NOT NULL REFERENCES questions(id),
    chosen_index  INTEGER NOT NULL,
    is_correct    INTEGER NOT NULL,
    PRIMARY KEY (attempt_id, question_id)
  );

  CREATE TABLE IF NOT EXISTS materials (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    title        TEXT NOT NULL,
    kind         TEXT NOT NULL,
    subject_code TEXT REFERENCES subjects(code),
    detail       TEXT NOT NULL,
    added_label  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    kind       TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notification_reads (
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, notification_id)
  );

  CREATE TABLE IF NOT EXISTS reported_issues (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES questions(id),
    reason      TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    resolved_at TEXT
  );

  CREATE TABLE IF NOT EXISTS user_subjects (
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_code TEXT NOT NULL REFERENCES subjects(code),
    PRIMARY KEY (user_id, subject_code)
  );

  CREATE TABLE IF NOT EXISTS flashcard_reviews (
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    flashcard_id  INTEGER NOT NULL REFERENCES flashcards(id) ON DELETE CASCADE,
    due_at        TEXT NOT NULL,
    reviews       INTEGER NOT NULL DEFAULT 0,
    last_result   TEXT,
    PRIMARY KEY (user_id, flashcard_id)
  );

  CREATE TABLE IF NOT EXISTS schema_meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`;

db.exec(SCHEMA);

/*
 * Version 2 replaced the flat "stage" syllabus with levels, topics, notes and
 * flashcards, and added the fields a timed mock records. Account rows survive;
 * syllabus and attempt data are rebuilt because their shape changed.
 */
function migrate() {
  const version = Number(
    db.prepare("SELECT value FROM schema_meta WHERE key = 'version'").get()?.value || 0
  );

  const columns = db.prepare("PRAGMA table_info(users)").all().map((row) => row.name);
  if (!columns.includes("level")) db.exec("ALTER TABLE users ADD COLUMN level TEXT");
  if (columns.includes("sitting")) db.exec("ALTER TABLE users DROP COLUMN sitting");

  if (version >= SCHEMA_VERSION) return;

  db.exec("PRAGMA foreign_keys = OFF;");
  db.exec(`
    DROP TABLE IF EXISTS flashcard_reviews;
    DROP TABLE IF EXISTS user_subjects;
    DROP TABLE IF EXISTS answers;
    DROP TABLE IF EXISTS attempts;
    DROP TABLE IF EXISTS reported_issues;
    DROP TABLE IF EXISTS assessments;
    DROP TABLE IF EXISTS questions;
    DROP TABLE IF EXISTS notes;
    DROP TABLE IF EXISTS flashcards;
    DROP TABLE IF EXISTS topics;
    DROP TABLE IF EXISTS materials;
    DROP TABLE IF EXISTS notification_reads;
    DROP TABLE IF EXISTS notifications;
    DROP TABLE IF EXISTS subjects;
  `);
  db.exec(SCHEMA);
  db.exec("PRAGMA foreign_keys = ON;");

  db.prepare(
    "INSERT INTO schema_meta (key, value) VALUES ('version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).run(String(SCHEMA_VERSION));
}

migrate();
