#!/usr/bin/env node
/*
 * Checks the mail settings and, with an address, sends a real test message.
 *
 *   node scripts/check-mail.mjs                 # settings only
 *   node scripts/check-mail.mjs you@gmail.com   # settings plus a test email
 */
import { explainMailError, mailConfigured, sendMail } from "../server/mailer.js";

const target = process.argv[2];

const missing = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"].filter(
  (name) => !process.env[name]
);

if (!mailConfigured()) {
  console.log("No mail service is configured.");
  console.log("Set these, then run this check again:");
  console.log("  SMTP_HOST=smtp.gmail.com");
  console.log("  SMTP_PORT=587");
  console.log("  SMTP_USER=youraddress@gmail.com");
  console.log("  SMTP_PASS=<16-character Gmail app password>");
  console.log("  MAIL_FROM=ATSWA AID <youraddress@gmail.com>");
  process.exit(1);
}

console.log(`Service:  ${process.env.RESEND_API_KEY ? "Resend" : "SMTP"}`);
if (process.env.SMTP_HOST) {
  console.log(`Host:     ${process.env.SMTP_HOST}:${process.env.SMTP_PORT || 587}`);
  console.log(`User:     ${process.env.SMTP_USER || "(none)"}`);
  console.log(`Password: ${process.env.SMTP_PASS ? `set, ${process.env.SMTP_PASS.replace(/\s/g, "").length} characters` : "missing"}`);
}
if (missing.length) console.log(`Missing:  ${missing.join(", ")}`);
if (!process.env.MAIL_FROM) {
  console.log("MAIL_FROM is not set; Gmail usually needs it to match SMTP_USER.");
}

if (!target) {
  console.log("\nSettings present. Add an address to send a real test: node scripts/check-mail.mjs you@gmail.com");
  process.exit(0);
}

try {
  await sendMail({
    to: target,
    subject: "ATSWA AID mail test",
    text: "If you can read this, password reset emails will send correctly.",
    html: "<p>If you can read this, password reset emails will send correctly.</p>",
  });
  console.log(`\nSent to ${target}. Check the inbox, and the spam folder.`);
} catch (error) {
  console.error(`\nFailed: ${explainMailError(error)}`);
  process.exit(1);
}
