import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

const OTP_SECRET = process.env.OTP_SECRET || 'gitamw-digital-campus-otp-secret-2026';
export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes

export function isValidRoleSecret(role, secretCode) {
  const envMap = {
    student: process.env.STUDENT_SECRET,
    faculty: process.env.FACULTY_SECRET,
    admin: process.env.ADMIN_SECRET,
  };
  const fallbackMap = {
    student: ['CSE@123', 'student123'],
    faculty: ['CSE@1323', 'faculty123'],
    admin: ['CSE1323@', 'admin123'],
  };

  if (!Object.prototype.hasOwnProperty.call(fallbackMap, role)) {
    return { validRole: false, validSecret: false };
  }

  const configured = envMap[role];
  const validSecret = configured
    ? secretCode === configured
    : fallbackMap[role].includes(secretCode);

  return { validRole: true, validSecret };
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function generateOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

export function signOtpToken(email, otp, expiresAt, purpose = 'login') {
  const payload = `${normalizeEmail(email)}:${String(otp).trim()}:${expiresAt}:${purpose}`;
  return crypto.createHmac('sha256', OTP_SECRET).update(payload).digest('hex');
}

export function verifyOtpToken(email, otp, expiresAt, token, purpose = 'login') {
  if (!email || !otp || !expiresAt || !token) return false;
  const expected = signOtpToken(email, otp, expiresAt, purpose);
  const a = Buffer.from(String(expected));
  const b = Buffer.from(String(token));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

let cachedTestTransporterPromise = null;

function getSmtpCredentials() {
  // Re-read .env / .env.local if present so credential updates take effect cleanly
  const envPath = path.resolve(process.cwd(), '.env');
  const envLocalPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) dotenv.config({ path: envPath, override: true });
  if (fs.existsSync(envLocalPath)) dotenv.config({ path: envLocalPath, override: true });

  const user = (process.env.SMTP_USER || '').trim();
  const rawPass = (process.env.SMTP_PASS || '').trim();
  const host = (process.env.SMTP_HOST || '').trim();
  const service = (process.env.SMTP_SERVICE || '').trim() || (user.toLowerCase().endsWith('@gmail.com') && !host ? 'gmail' : '');
  const port = parseInt(process.env.SMTP_PORT, 10) || 587;
  // Gmail App Passwords are 16 chars often copied with spaces like "abcd efgh ijkl mnop"
  const pass = service.toLowerCase() === 'gmail' || host.includes('gmail')
    ? rawPass.replace(/\s+/g, '')
    : rawPass;

  return { user, pass, host, service, port };
}

export async function getMailTransporter() {
  const { user, pass, host, service, port } = getSmtpCredentials();

  if (user && pass && (host || service)) {
    const transportConfig = service
      ? { service, auth: { user, pass } }
      : { host, port, secure: port === 465, auth: { user, pass } };

    const transporter = nodemailer.createTransport(transportConfig);
    return { transporter, isTestMail: false, smtpUser: user };
  }

  if (!cachedTestTransporterPromise) {
    cachedTestTransporterPromise = (async () => {
      const account = await nodemailer.createTestAccount();
      const transporter = nodemailer.createTransport({
        host: account.smtp.host,
        port: account.smtp.port,
        secure: account.smtp.secure,
        auth: { user: account.user, pass: account.pass },
      });
      console.log('[Mail] Using Ethereal test account (no SMTP_USER/SMTP_PASS set):', account.user);
      return { transporter, isTestMail: true, smtpUser: account.user };
    })().catch((err) => {
      cachedTestTransporterPromise = null;
      throw err;
    });
  }

  return cachedTestTransporterPromise;
}

export async function sendOtpEmail(email, otp, purpose = 'login') {
  const { transporter, isTestMail, smtpUser } = await getMailTransporter();
  const fromAddress = process.env.SMTP_FROM || (smtpUser
    ? `"GITAMW Digital Campus" <${smtpUser}>`
    : '"GITAMW Digital Campus" <noreply@gitamw.edu>');

  const isLogin = purpose === 'login';
  const subject = isLogin
    ? 'Your GITAMW First-Time Login OTP'
    : 'Your GITAMW Registration Verification Code';
  const heading = isLogin
    ? 'Verify your first-time login:'
    : 'Your registration verification code:';

  const info = await transporter.sendMail({
    from: fromAddress,
    to: email,
    subject,
    text: `${heading} ${otp}\n\nThis code is valid for 5 minutes.\n\nIf you did not request this, please ignore this email.`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px;border-radius:12px;border:1px solid #eee;">
        <h2 style="color:#F72568;margin-bottom:8px;">GITAMW Digital Campus</h2>
        <p style="color:#555;margin-bottom:24px;">${heading}</p>
        <div style="background:#f5f5f5;border-radius:10px;padding:24px;text-align:center;margin-bottom:24px;">
          <span style="font-size:38px;font-weight:900;letter-spacing:10px;color:#111;">${otp}</span>
        </div>
        <p style="color:#888;font-size:13px;">This code expires in <strong>5 minutes</strong>.</p>
        <p style="color:#aaa;font-size:12px;margin-top:16px;">If you did not request this, please ignore this email.</p>
      </div>
    `,
  });

  const previewUrl = isTestMail ? nodemailer.getTestMessageUrl(info) : null;
  if (previewUrl) {
    console.log(`[Mail] Preview URL for ${email}: ${previewUrl}`);
  } else {
    console.log(`[Mail] OTP email sent to ${email} via ${smtpUser}`);
  }

  return { info, previewUrl, isTestMail };
}
