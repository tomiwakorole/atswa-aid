import express from "express";
import crypto from "node:crypto";
import { db } from "./db.js";
import { mailConfigured, resetEmail, sendMail } from "./mailer.js";
import {
  clearCookie,
  createSession,
  currentUser,
  destroySession,
  hashPassword,
  publicUser,
  readCookie,
  requireUser,
  sessionToken,
  sessionCookie,
  verifyPassword,
} from "./auth.js";

export const api = express.Router();
api.use(express.json());

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const today = () => new Date().toISOString();
const LEVELS = ["ATS 1", "ATS 2"];
const RESET_MINUTES = 60;

function fail(res, status, message) {
  res.status(status).json({ error: message });
}

const percentOf = (correct, answered) =>
  answered ? Math.round((correct / answered) * 100) : null;

function subjectRows(userId) {
  return db
    .prepare(
      `SELECT s.code, s.title, s.level, s.lessons_total AS lessons,
              (SELECT COUNT(*) FROM topics t WHERE t.subject_code = s.code) AS topics,
              (SELECT COUNT(*) FROM questions q WHERE q.subject_code = s.code) AS bank,
              (SELECT COUNT(*) FROM answers a
                 JOIN attempts at ON at.id = a.attempt_id
                 WHERE at.user_id = ? AND at.submitted_at IS NOT NULL
                   AND a.question_id IN (SELECT id FROM questions WHERE subject_code = s.code)) AS answered,
              (SELECT COUNT(*) FROM answers a
                 JOIN attempts at ON at.id = a.attempt_id
                 WHERE at.user_id = ? AND at.submitted_at IS NOT NULL AND a.is_correct = 1
                   AND a.question_id IN (SELECT id FROM questions WHERE subject_code = s.code)) AS correct
       FROM subjects s
       ORDER BY s.rowid`
    )
    .all(userId, userId);
}

function topicPerformance(userId) {
  return db
    .prepare(
      `SELECT t.id, t.title, t.subject_code, s.title AS subject,
              COUNT(a.question_id) AS answered,
              COALESCE(SUM(a.is_correct), 0) AS correct
       FROM topics t
       JOIN subjects s ON s.code = t.subject_code
       LEFT JOIN questions q ON q.topic_id = t.id
       LEFT JOIN answers a ON a.question_id = q.id
       LEFT JOIN attempts at ON at.id = a.attempt_id AND at.user_id = ? AND at.submitted_at IS NOT NULL
       WHERE at.id IS NOT NULL
       GROUP BY t.id
       ORDER BY t.id`
    )
    .all(userId)
    .map((row) => ({
      id: row.id,
      title: row.title,
      subjectCode: row.subject_code,
      subject: row.subject,
      answered: row.answered,
      percent: percentOf(row.correct, row.answered),
    }));
}

/* ---------------------------------- auth --------------------------------- */

api.post("/auth/signup", (req, res) => {
  const fullName = String(req.body?.fullName || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");

  if (!fullName || !email || !username || !password) {
    return fail(res, 400, "Please fill in all required fields.");
  }
  if (!EMAIL_RE.test(email)) return fail(res, 400, "Enter a valid email address.");
  if (username.length < 3) return fail(res, 400, "Username must be at least 3 characters.");
  if (password.length < 8) return fail(res, 400, "Password must be at least 8 characters.");

  const clash = db
    .prepare("SELECT email, username FROM users WHERE email = ? OR lower(username) = lower(?)")
    .get(email, username);
  if (clash) {
    return fail(
      res,
      409,
      clash.email === email
        ? "An account with this email already exists."
        : "That username is already taken."
    );
  }

  const next = db.prepare("SELECT COUNT(*) AS n FROM users").get().n + 1;
  const studentId = `ATS-${String(next).padStart(5, "0")}`;

  const result = db
    .prepare(
      `INSERT INTO users (full_name, email, username, student_id, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(fullName, email, username, studentId, hashPassword(password), today());

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(Number(result.lastInsertRowid));
  const session = createSession(user.id);
  res.setHeader("Set-Cookie", sessionCookie(session.token, session.expiresAt));
  res.status(201).json({ user: publicUser(user), token: session.token });
});

api.post("/auth/login", (req, res) => {
  const identifier = String(req.body?.identifier || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  if (!identifier || !password) return fail(res, 400, "Enter your email or username and password.");

  const user = db
    .prepare(
      `SELECT * FROM users
       WHERE lower(email) = ? OR lower(username) = ? OR lower(student_id) = ?`
    )
    .get(identifier, identifier, identifier);

  if (!user || !verifyPassword(password, user.password_hash)) {
    return fail(res, 401, "Incorrect email, username, or password.");
  }

  const session = createSession(user.id);
  res.setHeader("Set-Cookie", sessionCookie(session.token, session.expiresAt));
  res.json({ user: publicUser(user), token: session.token });
});

api.post("/auth/logout", (req, res) => {
  destroySession(sessionToken(req));
  res.setHeader("Set-Cookie", clearCookie());
  res.json({ ok: true });
});

api.get("/auth/me", (req, res) => {
  const user = currentUser(req);
  res.json({ user: user ? publicUser(user) : null });
});

/* ------------------------------ password reset ---------------------------- */

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

function appBaseUrl(req) {
  if (process.env.PUBLIC_APP_URL) return process.env.PUBLIC_APP_URL.replace(/\/$/, "");
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  return `${proto}://${req.get("host")}`;
}

/*
 * Always answers the same way, whether or not the address is registered, so
 * the page cannot be used to discover who has an account.
 */
api.post("/auth/forgot-password", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const generic = {
    message: "If that email belongs to an account, a reset link is on its way.",
  };

  if (!EMAIL_RE.test(email)) return fail(res, 400, "Enter a valid email address.");

  const user = db.prepare("SELECT * FROM users WHERE lower(email) = ?").get(email);
  if (!user) return res.json(generic);

  // One live link at a time, and no more than one request a minute.
  const recent = db
    .prepare("SELECT created_at FROM password_resets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1")
    .get(user.id);
  if (recent && Date.now() - new Date(recent.created_at).getTime() < 60_000) {
    return res.json(generic);
  }

  db.prepare("DELETE FROM password_resets WHERE user_id = ?").run(user.id);

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + RESET_MINUTES * 60_000).toISOString();
  db.prepare(
    "INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
  ).run(hashToken(token), user.id, expiresAt, today());

  const url = `${appBaseUrl(req)}/reset-password?token=${token}`;
  const firstName = String(user.full_name || "").split(" ")[0] || "there";

  if (!mailConfigured()) {
    console.warn(
      `[mail] No email service configured. Password reset link for ${user.email}: ${url}`
    );
    return res.json({
      ...generic,
      mailConfigured: false,
    });
  }

  try {
    const { text, html } = resetEmail({ name: firstName, url, minutes: RESET_MINUTES });
    await sendMail({
      to: user.email,
      subject: "Reset your ATSWA AID password",
      text,
      html,
    });
  } catch (error) {
    console.error("[mail] Could not send reset email:", error.message);
    return fail(res, 502, "We could not send the reset email just now. Please try again shortly.");
  }

  res.json(generic);
});

api.get("/auth/reset-password/:token", (req, res) => {
  const row = db
    .prepare(
      `SELECT r.expires_at, r.used_at, u.full_name FROM password_resets r
       JOIN users u ON u.id = r.user_id WHERE r.token_hash = ?`
    )
    .get(hashToken(String(req.params.token || "")));

  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    return fail(res, 410, "This reset link has expired. Request a new one.");
  }

  res.json({ name: String(row.full_name || "").split(" ")[0] || "there" });
});

api.post("/auth/reset-password", (req, res) => {
  const token = String(req.body?.token || "");
  const password = String(req.body?.password || "");

  if (password.length < 8) return fail(res, 400, "Password must be at least 8 characters.");

  const row = db
    .prepare(
      `SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL`
    )
    .get(hashToken(token));

  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    return fail(res, 410, "This reset link has expired. Request a new one.");
  }

  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
    hashPassword(password),
    row.user_id
  );
  db.prepare("UPDATE password_resets SET used_at = ? WHERE token_hash = ?").run(
    today(),
    row.token_hash
  );
  // Sign out everywhere else, since the old password may have been in the wrong hands.
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(row.user_id);

  res.json({ message: "Password updated. You can sign in with it now." });
});

/* -------------------------------- onboarding ------------------------------ */

function syllabusTree() {
  const rows = db.prepare("SELECT code, title, level FROM subjects ORDER BY rowid").all();
  return LEVELS.map((level) => ({
    level,
    subjects: rows
      .filter((row) => row.level === level)
      .map((row) => ({ code: row.code, title: row.title })),
  }));
}

api.get("/syllabus", (_req, res) => {
  res.json({ syllabus: syllabusTree() });
});

api.get("/onboarding", requireUser, (req, res) => {
  const subjects = db
    .prepare("SELECT subject_code FROM user_subjects WHERE user_id = ?")
    .all(req.user.id)
    .map((row) => row.subject_code);
  res.json({
    complete: Boolean(req.user.level) && subjects.length > 0,
    level: req.user.level || "",
    subjects,
    syllabus: syllabusTree(),
  });
});

api.post("/onboarding", requireUser, (req, res) => {
  const level = String(req.body?.level || "").trim();
  const requested = Array.isArray(req.body?.subjects)
    ? req.body.subjects.map((code) => String(code))
    : [];

  if (!LEVELS.includes(level)) return fail(res, 400, "Choose ATS 1 or ATS 2.");
  if (!requested.length) return fail(res, 400, "Choose at least one subject.");

  const valid = db
    .prepare("SELECT code FROM subjects WHERE level = ?")
    .all(level)
    .map((row) => row.code);
  const chosen = requested.filter((code) => valid.includes(code));
  if (!chosen.length) return fail(res, 400, "Those subjects are not part of that level.");

  db.prepare("UPDATE users SET level = ? WHERE id = ?").run(level, req.user.id);
  db.prepare("DELETE FROM user_subjects WHERE user_id = ?").run(req.user.id);
  const insert = db.prepare(
    "INSERT OR IGNORE INTO user_subjects (user_id, subject_code) VALUES (?, ?)"
  );
  for (const code of chosen) insert.run(req.user.id, code);

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  res.json({ user: publicUser(user) });
});

/* --------------------------------- profile -------------------------------- */

api.get("/profile", requireUser, (req, res) => {
  const attempts = db
    .prepare("SELECT COUNT(*) AS n FROM attempts WHERE user_id = ? AND submitted_at IS NOT NULL")
    .get(req.user.id).n;
  const subjects = db
    .prepare(
      `SELECT s.code, s.title FROM user_subjects us JOIN subjects s ON s.code = us.subject_code
       WHERE us.user_id = ? ORDER BY s.rowid`
    )
    .all(req.user.id);
  res.json({
    user: publicUser(req.user),
    stats: { attempts },
    subjects,
  });
});

api.patch("/profile", requireUser, (req, res) => {
  const fullName = String(req.body?.fullName ?? req.user.full_name).trim();
  const phone = String(req.body?.phone ?? req.user.phone ?? "").trim();
  const prefs = req.body?.preferences || {};

  if (fullName.length < 2) return fail(res, 400, "Enter your full name.");

  const bit = (value, fallback) => (value === undefined ? fallback : value ? 1 : 0);
  db.prepare(
    `UPDATE users SET full_name = ?, phone = ?, email_reminders = ?, result_alerts = ?, weekly_report = ?
     WHERE id = ?`
  ).run(
    fullName,
    phone,
    bit(prefs.emailReminders, req.user.email_reminders),
    bit(prefs.resultAlerts, req.user.result_alerts),
    bit(prefs.weeklyReport, req.user.weekly_report),
    req.user.id
  );

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  res.json({ user: publicUser(user) });
});

api.post("/profile/password", requireUser, (req, res) => {
  const current = String(req.body?.currentPassword || "");
  const next = String(req.body?.newPassword || "");
  if (!verifyPassword(current, req.user.password_hash)) {
    return fail(res, 400, "Your current password is not correct.");
  }
  if (next.length < 8) return fail(res, 400, "New password must be at least 8 characters.");
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(next), req.user.id);
  res.json({ ok: true });
});

/* -------------------------------- dashboard ------------------------------- */

function studyStreak(userId) {
  const days = db
    .prepare(
      `SELECT DISTINCT date(submitted_at) AS day FROM attempts
       WHERE user_id = ? AND submitted_at IS NOT NULL ORDER BY day DESC`
    )
    .all(userId)
    .map((row) => row.day);
  if (!days.length) return 0;

  const dayMs = 864e5;
  const startOf = (iso) => Date.parse(iso + "T00:00:00Z");
  const now = Date.now();
  const newest = startOf(days[0]);
  if (now - newest > 2 * dayMs) return 0;

  let streak = 1;
  for (let i = 1; i < days.length; i += 1) {
    if (startOf(days[i - 1]) - startOf(days[i]) === dayMs) streak += 1;
    else break;
  }
  return streak;
}

api.get("/dashboard", requireUser, (req, res) => {
  const uid = req.user.id;
  const enrolled = db
    .prepare(
      `SELECT s.code, s.title FROM user_subjects us JOIN subjects s ON s.code = us.subject_code
       WHERE us.user_id = ? ORDER BY s.rowid`
    )
    .all(uid);
  const codes = enrolled.map((row) => row.code);
  const inClause = codes.length ? `(${codes.map(() => "?").join(",")})` : "(NULL)";

  const totals = db
    .prepare(
      `SELECT COUNT(*) AS attempts,
              COALESCE(SUM(time_spent_seconds), 0) AS seconds,
              COALESCE(SUM(score), 0) AS scored,
              COALESCE(SUM(total), 0) AS asked
       FROM attempts WHERE user_id = ? AND submitted_at IS NOT NULL`
    )
    .get(uid);

  const recent = db
    .prepare(
      `SELECT at.id, at.score, at.total, at.submitted_at, at.mode, a.title, s.title AS subject
       FROM attempts at
       JOIN assessments a ON a.id = at.assessment_id
       LEFT JOIN subjects s ON s.code = a.subject_code
       WHERE at.user_id = ? AND at.submitted_at IS NOT NULL
       ORDER BY at.submitted_at DESC LIMIT 3`
    )
    .all(uid);

  const next = db
    .prepare(
      `SELECT a.id, a.title, a.question_count, a.time_limit_minutes, a.kind, s.title AS subject
       FROM assessments a
       LEFT JOIN subjects s ON s.code = a.subject_code
       WHERE a.kind = 'exam' AND a.subject_code IN ${inClause}
         AND a.id NOT IN (SELECT assessment_id FROM attempts WHERE user_id = ? AND submitted_at IS NOT NULL)
       ORDER BY a.id LIMIT 3`
    )
    .all(...codes, uid);

  const topics = topicPerformance(uid).filter((row) => row.percent !== null);
  const weakest = topics.slice().sort((a, b) => a.percent - b.percent).slice(0, 3);
  const strongest = topics.slice().sort((a, b) => b.percent - a.percent).slice(0, 3);
  const bySubject = subjectRows(uid).filter((row) => codes.includes(row.code));

  const graded = db
    .prepare(
      `SELECT COUNT(*) AS n, COALESCE(SUM(ta.score), 0) AS score, COALESCE(SUM(ta.total), 0) AS total
       FROM attempts ta JOIN assessments a ON a.id = ta.assessment_id
       WHERE ta.user_id = ? AND ta.submitted_at IS NOT NULL AND a.kind = 'exam'`
    )
    .get(uid);

  res.json({
    stats: {
      courses: codes.length,
      studyHours: Math.round((totals.seconds / 3600) * 10) / 10,
      practiceScore: percentOf(totals.scored, totals.asked),
      streak: studyStreak(uid),
      attempts: totals.attempts,
      mocks: graded.n,
      readiness: percentOf(graded.score, graded.total),
      topicsAnswered: topics.length,
    },
    enrolled,
    next,
    recent: recent.map((row) => ({
      ...row,
      percent: row.total ? Math.round((row.score / row.total) * 100) : 0,
    })),
    progress: bySubject.map((row) => ({
      code: row.code,
      subject: row.title,
      percent: percentOf(row.correct, row.answered) ?? 0,
      answered: row.answered,
    })),
    weakest,
    strongest,
  });
});

/* -------------------------------- catalogue ------------------------------- */

api.get("/subjects", requireUser, (req, res) => {
  const enrolled = db
    .prepare("SELECT subject_code FROM user_subjects WHERE user_id = ?")
    .all(req.user.id)
    .map((row) => row.subject_code);
  res.json({
    subjects: subjectRows(req.user.id).map((row) => ({
      code: row.code,
      title: row.title,
      level: row.level,
      lessons: row.lessons,
      topics: row.topics,
      bank: row.bank,
      enrolled: enrolled.includes(row.code),
      answered: row.answered,
      percent: percentOf(row.correct, row.answered) ?? 0,
    })),
  });
});

api.get("/subjects/:code", requireUser, (req, res) => {
  const subject = db
    .prepare("SELECT code, title, level FROM subjects WHERE code = ?")
    .get(req.params.code);
  if (!subject) return fail(res, 404, "That subject does not exist.");

  const topics = db
    .prepare(
      `SELECT t.id, t.title, t.position,
              (SELECT COUNT(*) FROM questions q WHERE q.topic_id = t.id) AS bank,
              (SELECT COUNT(*) FROM answers a JOIN attempts at ON at.id = a.attempt_id
                 WHERE at.user_id = ? AND at.submitted_at IS NOT NULL
                   AND a.question_id IN (SELECT id FROM questions WHERE topic_id = t.id)) AS answered,
              (SELECT COUNT(*) FROM answers a JOIN attempts at ON at.id = a.attempt_id
                 WHERE at.user_id = ? AND at.submitted_at IS NOT NULL AND a.is_correct = 1
                   AND a.question_id IN (SELECT id FROM questions WHERE topic_id = t.id)) AS correct
       FROM topics t WHERE t.subject_code = ? ORDER BY t.position`
    )
    .all(req.user.id, req.user.id, subject.code)
    .map((row) => ({
      id: row.id,
      title: row.title,
      position: row.position,
      bank: row.bank,
      answered: row.answered,
      percent: percentOf(row.correct, row.answered),
    }));

  res.json({ subject, topics });
});

api.get("/topics/:id", requireUser, (req, res) => {
  const topic = db
    .prepare(
      `SELECT t.id, t.title, t.position, s.code AS subjectCode, s.title AS subject
       FROM topics t JOIN subjects s ON s.code = t.subject_code WHERE t.id = ?`
    )
    .get(Number(req.params.id));
  if (!topic) return fail(res, 404, "That topic does not exist.");

  const note = db.prepare("SELECT summary, body FROM notes WHERE topic_id = ?").get(topic.id);
  const cards = db
    .prepare("SELECT id, front, back FROM flashcards WHERE topic_id = ? ORDER BY id")
    .all(topic.id);
  const stats = db
    .prepare(
      `SELECT COUNT(*) AS answered, COALESCE(SUM(a.is_correct), 0) AS correct
       FROM answers a JOIN attempts at ON at.id = a.attempt_id
       WHERE at.user_id = ? AND at.submitted_at IS NOT NULL
         AND a.question_id IN (SELECT id FROM questions WHERE topic_id = ?)`
    )
    .get(req.user.id, topic.id);
  const sets = db
    .prepare(
      `SELECT id, kind, title, question_count, time_limit_minutes
       FROM assessments WHERE topic_id = ?
       ORDER BY CASE kind WHEN 'exam' THEN 0 ELSE 1 END, id`
    )
    .all(topic.id);

  res.json({
    topic,
    note: note || { summary: "", body: "" },
    flashcards: cards,
    stats: { answered: stats.answered, percent: percentOf(stats.correct, stats.answered) },
    assessments: sets.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      questionCount: row.question_count,
      timeLimitMinutes: row.time_limit_minutes,
    })),
  });
});

api.get("/assessments", requireUser, (req, res) => {
  const kind = req.query.kind === "exam" ? "exam" : req.query.kind === "practice" ? "practice" : null;
  const where = ["us.user_id = ?"];
  const params = [req.user.id];
  if (kind) {
    where.push("a.kind = ?");
    params.push(kind);
  }
  if (req.query.subject) {
    where.push("a.subject_code = ?");
    params.push(String(req.query.subject));
  }

  const rows = db
    .prepare(
      `SELECT a.*, s.title AS subject, t.title AS topic,
              (SELECT COUNT(*) FROM attempts att
                 WHERE att.assessment_id = a.id AND att.user_id = ? AND att.submitted_at IS NOT NULL) AS taken,
              (SELECT MAX(CAST(att.score AS REAL) / NULLIF(att.total, 0)) FROM attempts att
                 WHERE att.assessment_id = a.id AND att.user_id = ? AND att.submitted_at IS NOT NULL) AS best
       FROM assessments a
       LEFT JOIN subjects s ON s.code = a.subject_code
       LEFT JOIN topics t ON t.id = a.topic_id
       JOIN user_subjects us ON us.subject_code = a.subject_code
       WHERE ${where.join(" AND ")}
       GROUP BY a.id
       ORDER BY CASE a.kind WHEN 'exam' THEN 0 ELSE 1 END,
                CASE WHEN a.topic_id IS NULL THEN 0 ELSE 1 END,
                a.id`
    )
    .all(req.user.id, req.user.id, ...params);

  res.json({
    assessments: rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      description: row.description,
      subject: row.subject || "All subjects",
      subjectCode: row.subject_code,
      topic: row.topic,
      questionCount: row.question_count,
      timeLimitMinutes: row.time_limit_minutes,
      scheduleLabel: row.schedule_label,
      taken: row.taken,
      best: row.best === null ? null : Math.round(row.best * 100),
    })),
  });
});

/* --------------------------------- attempts ------------------------------- */

function questionPool({ subjectCode, topicId, limit }) {
  if (topicId) {
    return db
      .prepare("SELECT id FROM questions WHERE topic_id = ? ORDER BY RANDOM() LIMIT ?")
      .all(topicId, limit);
  }
  if (subjectCode) {
    return db
      .prepare("SELECT id FROM questions WHERE subject_code = ? ORDER BY RANDOM() LIMIT ?")
      .all(subjectCode, limit);
  }
  return db.prepare("SELECT id FROM questions ORDER BY RANDOM() LIMIT ?").all(limit);
}

function startAttempt(userId, assessment, ids, mode) {
  const result = db
    .prepare(
      "INSERT INTO attempts (user_id, assessment_id, question_ids, mode, started_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(userId, assessment, JSON.stringify(ids), mode, today());
  return Number(result.lastInsertRowid);
}

api.post("/attempts", requireUser, (req, res) => {
  const assessmentId = Number(req.body?.assessmentId);
  const assessment = db.prepare("SELECT * FROM assessments WHERE id = ?").get(assessmentId);
  if (!assessment) return fail(res, 404, "That assessment does not exist.");

  const open = db
    .prepare(
      "SELECT id FROM attempts WHERE user_id = ? AND assessment_id = ? AND submitted_at IS NULL ORDER BY id DESC LIMIT 1"
    )
    .get(req.user.id, assessmentId);
  if (open) return res.json({ attemptId: open.id, resumed: true });

  const pool = questionPool({
    subjectCode: assessment.subject_code,
    topicId: assessment.topic_id,
    limit: assessment.question_count,
  });
  if (!pool.length) return fail(res, 400, "This paper has no questions yet.");

  const attemptId = startAttempt(
    req.user.id,
    assessmentId,
    pool.map((row) => row.id),
    assessment.kind
  );
  res.status(201).json({ attemptId, resumed: false });
});

/* Practice built from the student's own history, not from a fixed paper. */
api.post("/practice", requireUser, (req, res) => {
  const mode = String(req.body?.mode || "");
  const count = Math.min(20, Math.max(5, Number(req.body?.count) || 10));
  if (!["weak", "wrong"].includes(mode)) {
    return fail(res, 400, "Choose weak areas or wrong-answer review.");
  }

  let rows = [];
  let description = "";
  if (mode === "wrong") {
    rows = db
      .prepare(
        `SELECT q.id FROM questions q
         WHERE q.id IN (
             SELECT a.question_id FROM answers a JOIN attempts at ON at.id = a.attempt_id
             WHERE at.user_id = ? AND at.submitted_at IS NOT NULL AND a.is_correct = 0)
           AND q.id NOT IN (
             SELECT a.question_id FROM answers a JOIN attempts at ON at.id = a.attempt_id
             WHERE at.user_id = ? AND at.submitted_at IS NOT NULL AND a.is_correct = 1)
         ORDER BY RANDOM() LIMIT ?`
      )
      .all(req.user.id, req.user.id, count);
    description = "Questions you answered wrong and have not since answered correctly.";
  } else {
    const weak = topicPerformance(req.user.id)
      .filter((row) => row.percent !== null)
      .sort((a, b) => a.percent - b.percent)
      .slice(0, 5);
    if (weak.length) {
      rows = db
        .prepare(
          `SELECT id FROM questions WHERE topic_id IN (${weak.map(() => "?").join(",")})
           ORDER BY RANDOM() LIMIT ?`
        )
        .all(...weak.map((row) => row.id), count);
      description = `Drawn from ${weak.map((row) => row.title).join(", ")}.`;
    }
  }

  if (!rows.length) {
    return fail(
      res,
      400,
      mode === "wrong"
        ? "No wrong answers to review yet. Submit a practice set or mock first."
        : "Weak areas appear once you have answered questions in at least one topic."
    );
  }

  const title = mode === "wrong" ? "Wrong-answer review" : "Weak-areas practice";
  const set = db
    .prepare(
      `INSERT INTO assessments
         (kind, subject_code, topic_id, title, description, question_count, time_limit_minutes, schedule_label)
       VALUES ('practice', NULL, NULL, ?, ?, ?, 20, NULL)`
    )
    .run(title, description, rows.length);

  const attemptId = startAttempt(
    req.user.id,
    Number(set.lastInsertRowid),
    rows.map((row) => row.id),
    mode === "wrong" ? "wrong" : "weak"
  );
  res.status(201).json({ attemptId, resumed: false });
});

function loadAttempt(attemptId, userId) {
  return db
    .prepare("SELECT * FROM attempts WHERE id = ? AND user_id = ?")
    .get(attemptId, userId);
}

api.get("/attempts/:id", requireUser, (req, res) => {
  const attempt = loadAttempt(Number(req.params.id), req.user.id);
  if (!attempt) return fail(res, 404, "Attempt not found.");
  if (attempt.submitted_at) return fail(res, 409, "This attempt has already been submitted.");

  const ids = JSON.parse(attempt.question_ids);
  const questions = ids.map((id) => {
    const q = db.prepare("SELECT id, prompt, options FROM questions WHERE id = ?").get(id);
    return { id: q.id, prompt: q.prompt, options: JSON.parse(q.options) };
  });
  const assessment = db
    .prepare("SELECT title, kind, time_limit_minutes FROM assessments WHERE id = ?")
    .get(attempt.assessment_id);

  const saved = db
    .prepare("SELECT question_id, chosen_index FROM answers WHERE attempt_id = ?")
    .all(attempt.id);

  res.json({
    attemptId: attempt.id,
    title: assessment.title,
    mode: attempt.mode || assessment.kind,
    startedAt: attempt.started_at,
    timeLimitMinutes: assessment.time_limit_minutes,
    flagged: attempt.flagged_ids ? JSON.parse(attempt.flagged_ids) : [],
    questions,
    answers: Object.fromEntries(saved.map((row) => [row.question_id, row.chosen_index])),
  });
});

/* Autosave keeps the attempt intact if the connection drops mid-paper. */
api.patch("/attempts/:id", requireUser, (req, res) => {
  const attempt = loadAttempt(Number(req.params.id), req.user.id);
  if (!attempt) return fail(res, 404, "Attempt not found.");
  if (attempt.submitted_at) return fail(res, 409, "This attempt has already been submitted.");

  if (Array.isArray(req.body?.flagged)) {
    const flagged = req.body.flagged.filter((id) => Number.isInteger(id));
    db.prepare("UPDATE attempts SET flagged_ids = ? WHERE id = ?").run(
      JSON.stringify(flagged),
      attempt.id
    );
  }

  const answers = req.body?.answers && typeof req.body.answers === "object" ? req.body.answers : {};
  const save = db.prepare(
    `INSERT INTO answers (attempt_id, question_id, chosen_index, is_correct) VALUES (?, ?, ?, 0)
     ON CONFLICT(attempt_id, question_id) DO UPDATE SET chosen_index = excluded.chosen_index`
  );
  for (const [questionId, chosen] of Object.entries(answers)) {
    if (Number.isInteger(chosen)) save.run(attempt.id, Number(questionId), chosen);
  }
  res.json({ ok: true, savedAt: today() });
});

api.post("/attempts/:id/submit", requireUser, (req, res) => {
  const attempt = loadAttempt(Number(req.params.id), req.user.id);
  if (!attempt) return fail(res, 404, "Attempt not found.");
  if (attempt.submitted_at) return fail(res, 409, "This attempt has already been submitted.");

  const ids = JSON.parse(attempt.question_ids);
  const submitted = req.body?.answers && typeof req.body.answers === "object" ? req.body.answers : {};

  let score = 0;
  const insert = db.prepare(
    `INSERT INTO answers (attempt_id, question_id, chosen_index, is_correct) VALUES (?, ?, ?, ?)
     ON CONFLICT(attempt_id, question_id) DO UPDATE SET chosen_index = excluded.chosen_index,
       is_correct = excluded.is_correct`
  );
  const review = [];

  for (const questionId of ids) {
    const question = db.prepare("SELECT * FROM questions WHERE id = ?").get(questionId);
    const raw = submitted[questionId];
    const chosen = Number.isInteger(raw) ? raw : -1;
    const isCorrect = chosen === question.correct_index;
    if (isCorrect) score += 1;
    insert.run(attempt.id, questionId, chosen, isCorrect ? 1 : 0);
    review.push({
      id: question.id,
      topicId: question.topic_id,
      prompt: question.prompt,
      options: JSON.parse(question.options),
      correctIndex: question.correct_index,
      chosenIndex: chosen,
      isCorrect,
      explanation: question.explanation,
    });
  }

  const seconds = Math.max(
    1,
    Math.round((Date.now() - new Date(attempt.started_at).getTime()) / 1000)
  );
  db.prepare(
    "UPDATE attempts SET submitted_at = ?, score = ?, total = ?, time_spent_seconds = ? WHERE id = ?"
  ).run(today(), score, ids.length, seconds, attempt.id);

  const assessment = db
    .prepare("SELECT title, kind FROM assessments WHERE id = ?")
    .get(attempt.assessment_id);
  const percent = Math.round((score / ids.length) * 100);

  res.json({
    attemptId: attempt.id,
    title: assessment.title,
    kind: assessment.kind,
    passed: percent >= 50,
    score,
    total: ids.length,
    percent,
    timeSpentSeconds: seconds,
    review,
  });
});

/* --------------------------------- results -------------------------------- */

api.get("/results", requireUser, (req, res) => {
  const attempts = db
    .prepare(
      `SELECT at.id, at.score, at.total, at.submitted_at, at.time_spent_seconds, at.mode,
              a.title, a.kind, s.title AS subject
       FROM attempts at
       JOIN assessments a ON a.id = at.assessment_id
       LEFT JOIN subjects s ON s.code = a.subject_code
       WHERE at.user_id = ? AND at.submitted_at IS NOT NULL
       ORDER BY at.submitted_at DESC`
    )
    .all(req.user.id)
    .map((row) => ({
      id: row.id,
      title: row.title,
      kind: row.kind,
      mode: row.mode || row.kind,
      subject: row.subject || "All subjects",
      score: row.score,
      total: row.total,
      percent: row.total ? Math.round((row.score / row.total) * 100) : 0,
      submittedAt: row.submitted_at,
      minutes: Math.max(1, Math.round(row.time_spent_seconds / 60)),
    }));

  const trend = db
    .prepare(
      `SELECT at.id, at.submitted_at, at.score, at.total, a.title
       FROM attempts at JOIN assessments a ON a.id = at.assessment_id
       WHERE at.user_id = ? AND at.submitted_at IS NOT NULL AND a.kind = 'exam'
       ORDER BY at.submitted_at LIMIT 12`
    )
    .all(req.user.id)
    .map((row) => ({
      id: row.id,
      label: row.title,
      percent: row.total ? Math.round((row.score / row.total) * 100) : 0,
      submittedAt: row.submitted_at,
    }));

  const performance = topicPerformance(req.user.id)
    .filter((row) => row.answered > 0)
    .sort((a, b) => b.percent - a.percent);

  res.json({
    attempts,
    trend,
    performance,
    weakest: performance.slice().reverse().slice(0, 3),
  });
});

api.get("/results/:id", requireUser, (req, res) => {
  const attempt = loadAttempt(Number(req.params.id), req.user.id);
  if (!attempt || !attempt.submitted_at) return fail(res, 404, "Result not found.");

  const ids = JSON.parse(attempt.question_ids);
  const answers = Object.fromEntries(
    db
      .prepare("SELECT question_id, chosen_index FROM answers WHERE attempt_id = ?")
      .all(attempt.id)
      .map((row) => [row.question_id, row.chosen_index])
  );
  const byTopic = new Map();
  const review = ids.map((id) => {
    const q = db.prepare("SELECT * FROM questions WHERE id = ?").get(id);
    const chosen = answers[id] ?? -1;
    const topic = q.topic_id
      ? db.prepare("SELECT title FROM topics WHERE id = ?").get(q.topic_id)
      : null;
    const key = q.topic_id || 0;
    const bucket = byTopic.get(key) || {
      topicId: q.topic_id,
      topic: topic?.title || "Unassigned",
      answered: 0,
      correct: 0,
    };
    bucket.answered += 1;
    if (chosen === q.correct_index) bucket.correct += 1;
    byTopic.set(key, bucket);
    return {
      id: q.id,
      topic: topic?.title || "",
      prompt: q.prompt,
      options: JSON.parse(q.options),
      correctIndex: q.correct_index,
      chosenIndex: chosen,
      isCorrect: chosen === q.correct_index,
      explanation: q.explanation,
    };
  });

  const assessment = db
    .prepare("SELECT title, kind FROM assessments WHERE id = ?")
    .get(attempt.assessment_id);
  const percent = attempt.total ? Math.round((attempt.score / attempt.total) * 100) : 0;

  res.json({
    attemptId: attempt.id,
    title: assessment.title,
    kind: assessment.kind,
    score: attempt.score,
    total: attempt.total,
    percent,
    passed: percent >= 50,
    timeSpentSeconds: attempt.time_spent_seconds,
    submittedAt: attempt.submitted_at,
    breakdown: [...byTopic.values()].map((row) => ({
      ...row,
      percent: Math.round((row.correct / row.answered) * 100),
    })),
    review,
  });
});

/* -------------------------------- flashcards ------------------------------ */

api.get("/flashcards", requireUser, (req, res) => {
  const subject = req.query.subject ? String(req.query.subject) : null;
  const rows = db
    .prepare(
      `SELECT f.id, f.front, f.back, t.id AS topicId, t.title AS topic,
              s.code AS subjectCode, s.title AS subject, r.reviews
       FROM flashcards f
       JOIN topics t ON t.id = f.topic_id
       JOIN subjects s ON s.code = t.subject_code
       LEFT JOIN flashcard_reviews r ON r.flashcard_id = f.id AND r.user_id = ?
       ${subject ? "WHERE s.code = ?" : ""}
       ORDER BY s.rowid, t.position, f.id`
    )
    .all(...(subject ? [req.user.id, subject] : [req.user.id]));

  res.json({
    cards: rows.map((row) => ({
      id: row.id,
      front: row.front,
      back: row.back,
      topicId: row.topicId,
      topic: row.topic,
      subjectCode: row.subjectCode,
      subject: row.subject,
      reviews: Number(row.reviews || 0),
    })),
  });
});

api.post("/flashcards/:id/review", requireUser, (req, res) => {
  const card = db.prepare("SELECT id FROM flashcards WHERE id = ?").get(Number(req.params.id));
  if (!card) return fail(res, 404, "That card does not exist.");
  const known = Boolean(req.body?.known);
  const dueAt = new Date(Date.now() + (known ? 7 : 1) * 864e5).toISOString();

  db.prepare(
    `INSERT INTO flashcard_reviews (user_id, flashcard_id, due_at, reviews, last_result)
     VALUES (?, ?, ?, 1, ?)
     ON CONFLICT(user_id, flashcard_id) DO UPDATE SET
       due_at = excluded.due_at,
       reviews = flashcard_reviews.reviews + 1,
       last_result = excluded.last_result`
  ).run(req.user.id, card.id, dueAt, known ? "known" : "again");

  res.json({ ok: true, dueAt });
});

/* ------------------------------ error reports ----------------------------- */

api.post("/questions/:id/report", requireUser, (req, res) => {
  const question = db.prepare("SELECT id FROM questions WHERE id = ?").get(Number(req.params.id));
  if (!question) return fail(res, 404, "That question does not exist.");
  const reason = String(req.body?.reason || "").trim();
  if (reason.length < 5) return fail(res, 400, "Say briefly what is wrong with the question.");

  db.prepare(
    "INSERT INTO reported_issues (user_id, question_id, reason, created_at) VALUES (?, ?, ?, ?)"
  ).run(req.user.id, question.id, reason.slice(0, 800), today());
  res.status(201).json({ ok: true });
});

/* -------------------------------- materials ------------------------------- */

api.get("/materials", requireUser, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT m.*, s.title AS subject FROM materials m
       LEFT JOIN subjects s ON s.code = m.subject_code ORDER BY m.id`
    )
    .all();
  res.json({ materials: rows });
});

/* ------------------------------ notifications ----------------------------- */

api.get("/notifications", requireUser, (req, res) => {
  const rows = db
    .prepare(
      `SELECT n.*, CASE WHEN r.notification_id IS NULL THEN 0 ELSE 1 END AS is_read
       FROM notifications n
       LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
       ORDER BY n.created_at DESC`
    )
    .all(req.user.id);
  res.json({
    notifications: rows.map((row) => ({ ...row, is_read: Boolean(row.is_read) })),
    unread: rows.filter((row) => !row.is_read).length,
  });
});

api.post("/notifications/read", requireUser, (req, res) => {
  const id = Number(req.body?.id);
  if (id) {
    db.prepare(
      "INSERT OR IGNORE INTO notification_reads (user_id, notification_id) VALUES (?, ?)"
    ).run(req.user.id, id);
  } else {
    db.prepare(
      "INSERT OR IGNORE INTO notification_reads (user_id, notification_id) SELECT ?, id FROM notifications"
    ).run(req.user.id);
  }
  res.json({ ok: true });
});
