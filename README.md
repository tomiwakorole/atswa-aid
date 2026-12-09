# ATSWA AID

A study and CBT practice portal for the Accounting Technicians Scheme of
West Africa (ATS 1 and ATS 2) examinations.

Students create an account, pick their level and subjects, work through
topics and flashcards, sit timed practice sets and mock exams, and track
their results and weak areas.

## Stack

- **Frontend:** React 19, React Router 7, plain CSS, built with Vite 8
- **Backend:** Node 24, Express 4
- **Database:** SQLite via Node's built-in `node:sqlite`, stored in `./data`
- **Auth:** scrypt password hashing, session tokens in the `sessions` table

## Running it locally

You need Node 24 or newer (`node -v` to check).

```bash
npm install
npm run dev
```

Then open the URL it prints (by default `http://localhost:3000`). The dev
server serves both the API and the React app on one port.

The database is created and seeded automatically on first run, so the
subject list, questions and practice sets are there immediately. Delete
`data/atswa.db` if you ever want a clean slate.

## Production

```bash
npm run build
npm start
```

`npm start` serves the built files from `dist` and the API on
`process.env.PORT` (default `3000`).

## Project layout

```
server.js          Express entry point, serves API + app
server/db.js       Schema and SQLite connection
server/auth.js     Password hashing and sessions
server/seed.js     Syllabus, questions and assessment seed data
server/api.js      All API routes
src/               React app
src/Components/    One file per screen
src/Styles/        One CSS file per area
src/services/api.js  Typed wrappers around the API
data/              SQLite database (not in git)
```

## Notes

- `data/` and `node_modules/` are ignored by git on purpose.
- Passwords are hashed with scrypt; plain text is never stored.
- Sessions last 14 days.

## Password reset email

Reset links are sent by email. Gmail works without paying for a provider:

1. Turn on 2-Step Verification on the Google account.
2. Create an App Password at myaccount.google.com, Security, App passwords.
3. Set these environment variables:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=youraddress@gmail.com
SMTP_PASS=<the 16-character app password>
MAIL_FROM=ATSWA AID <youraddress@gmail.com>
```

Resend also works: set `RESEND_API_KEY` and `MAIL_FROM` instead.

Check the settings at any time, or send a real test message:

```bash
node scripts/check-mail.mjs
node scripts/check-mail.mjs you@gmail.com
```
