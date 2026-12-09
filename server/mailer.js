import nodemailer from "nodemailer";

/*
 * Sends mail through whichever service the project has configured.
 * SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS) or Resend (RESEND_API_KEY).
 * Nothing is faked: if neither is set, mailConfigured() is false and the caller
 * says so plainly instead of pretending a message went out.
 */

export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY);
}

const fromAddress = () =>
  process.env.MAIL_FROM || "ATSWA AID <no-reply@atswa-aid.cencori.app>";

let transport = null;
function smtpTransport() {
  if (transport) return transport;
  const port = Number(process.env.SMTP_PORT || 587);
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  return transport;
}

async function sendWithResend({ to, subject, text, html }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: fromAddress(), to: [to], subject, text, html }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend refused the message (${response.status}). ${detail}`.trim());
  }
}

export async function sendMail({ to, subject, text, html }) {
  if (process.env.RESEND_API_KEY) {
    await sendWithResend({ to, subject, text, html });
    return;
  }
  if (process.env.SMTP_HOST) {
    await smtpTransport().sendMail({ from: fromAddress(), to, subject, text, html });
    return;
  }
  throw new Error("No email service is configured for this portal.");
}

export function resetEmail({ name, url, minutes }) {
  const greeting = name ? `Hello ${name},` : "Hello,";
  const text = [
    greeting,
    "",
    "Someone asked to reset the password on your ATSWA AID account.",
    `Open this link to choose a new one. It works once and expires in ${minutes} minutes.`,
    "",
    url,
    "",
    "If this was not you, you can ignore this email. Your password will not change.",
    "",
    "ATSWA AID",
  ].join("\n");

  const html = `<!doctype html>
<html><body style="margin:0;padding:32px 16px;background:#f7f3ec;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;color:#17140f;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#fffdf9;border:1px solid #e3dbcd;">
    <tr><td style="padding:36px 36px 0;">
      <p style="margin:0 0 28px;font-size:10.5px;letter-spacing:0.22em;text-transform:uppercase;color:#8b8375;">ATSWA AID Portal</p>
      <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:26px;line-height:1.25;color:#17140f;">Reset your password</h1>
      <p style="margin:0 0 12px;font-size:15px;line-height:1.65;color:#5f584d;">${greeting}</p>
      <p style="margin:0 0 26px;font-size:15px;line-height:1.65;color:#5f584d;">
        Someone asked to reset the password on your account. Choose a new one with the button below.
        The link works once and expires in ${minutes} minutes.
      </p>
    </td></tr>
    <tr><td style="padding:0 36px;">
      <a href="${url}" style="display:inline-block;padding:15px 26px;background:#17140f;color:#fbf7ee;font-size:11px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;text-decoration:none;">Choose a new password</a>
    </td></tr>
    <tr><td style="padding:26px 36px 0;">
      <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#8b8375;">If the button does not work, paste this address into your browser:</p>
      <p style="margin:0 0 26px;font-size:13px;line-height:1.6;color:#6f5229;word-break:break-all;">${url}</p>
    </td></tr>
    <tr><td style="padding:18px 36px 36px;border-top:1px solid #e3dbcd;">
      <p style="margin:0;font-size:13px;line-height:1.6;color:#8b8375;">If this was not you, ignore this email. Your password will not change.</p>
    </td></tr>
  </table>
</body></html>`;

  return { text, html };
}
