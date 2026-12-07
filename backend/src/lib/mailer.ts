import nodemailer from "nodemailer";

/**
 * SMTP settings come only from backend/.env:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
 * If they are missing, emails are skipped (logged) and the site keeps working.
 */
// Created lazily: server.ts loads .env after its imports run.
let transporter: ReturnType<typeof nodemailer.createTransport> | null | undefined;

const getTransporter = () => {
    if (transporter !== undefined) return transporter;
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    transporter = host
        ? nodemailer.createTransport({
              host,
              port,
              secure: port === 465,
              auth: process.env.SMTP_USER
                  ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
                  : undefined,
          })
        : null;
    return transporter;
};

export const mailEnabled = () => !!getTransporter();

export const sendMail = async (to: string, subject: string, html: string, text: string) => {
    const transporter = getTransporter();
    if (!transporter) {
        console.warn(`[mail] SMTP not configured, skipped "${subject}"`);
        return false;
    }
    await transporter.sendMail({
        from: process.env.MAIL_FROM || `AlanBin <${process.env.SMTP_USER}>`,
        to,
        subject,
        html,
        text,
    });
    return true;
};

const escapeHtml = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const resetPasswordEmail = (name: string, link: string) => {
    const safeName = escapeHtml(name || "");
    const html = `<!doctype html>
<html lang="fa" dir="rtl"><body style="margin:0;background:#0B0F14;font-family:Tahoma,Arial,sans-serif;color:#e5e7eb">
<div style="max-width:520px;margin:0 auto;padding:32px 24px">
  <div style="font-size:22px;font-weight:bold;color:#14c78b;margin-bottom:24px">الان‌بین</div>
  <div style="background:#11151c;border:1px solid #1f2937;border-radius:12px;padding:28px">
    <p style="margin:0 0 12px;font-size:16px">${safeName ? `${safeName} عزیز،` : "سلام،"}</p>
    <p style="margin:0 0 20px;line-height:1.9;color:#9ca3af">برای حساب شما در الان‌بین درخواست تغییر رمز عبور ثبت شده است. برای انتخاب رمز جدید روی دکمه‌ی زیر بزنید. این لینک تا ۱ ساعت معتبر است.</p>
    <p style="text-align:center;margin:28px 0">
      <a href="${link}" style="display:inline-block;background:#14c78b;color:#0B0F14;text-decoration:none;font-weight:bold;padding:14px 28px;border-radius:8px">انتخاب رمز جدید</a>
    </p>
    <p style="margin:0;line-height:1.9;color:#6b7280;font-size:13px">اگر شما این درخواست را نداده‌اید، این ایمیل را نادیده بگیرید؛ رمز فعلی شما تغییری نمی‌کند.</p>
  </div>
  <p style="margin-top:20px;font-size:12px;color:#4b5563;direction:ltr;text-align:center;word-break:break-all">${link}</p>
</div></body></html>`;
    const text = `برای انتخاب رمز جدید الان‌بین این لینک را باز کنید (تا ۱ ساعت معتبر است):\n${link}\n\nاگر شما این درخواست را نداده‌اید، این ایمیل را نادیده بگیرید.`;
    return { subject: "تغییر رمز عبور الان‌بین", html, text };
};
