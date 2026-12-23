import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  OTP_TTL_MS,
  generateOtp,
  getMailTransporter,
  isValidRoleSecret,
  normalizeEmail,
  sendOtpEmail,
  signOtpToken,
  verifyOtpToken,
} from '../api/_otp.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5001;

// ─── IN-MEMORY OTP STORE (extra attempt limiting & single-use in local server) ─
// { [email]: { otp, expiresAt, attempts, purpose } }
const otpStore = {};

// Cleanup expired OTPs every 2 minutes
setInterval(() => {
  const now = Date.now();
  for (const key of Object.keys(otpStore)) {
    if (otpStore[key].expiresAt < now) delete otpStore[key];
  }
}, 120000);

// Warm up mail transporter on startup
getMailTransporter().catch((err) => {
  console.error('[Mail] Failed to initialize transporter:', err.message);
});

// ─── ROUTES ───────────────────────────────────────────────────────────────────

// POST /api/request-otp
// Generates a 6-digit OTP and sends it to the user's email.
// For purpose === 'signup', also validates the role secret.
app.post('/api/request-otp', async (req, res) => {
  try {
    const { email, role, secretCode, purpose = 'login' } = req.body || {};
    const normalized = normalizeEmail(email);

    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return res.status(400).json({ error: 'Valid email is required.', errorCode: 'INVALID_EMAIL' });
    }

    if (purpose === 'signup') {
      if (!role || !secretCode) {
        return res.status(400).json({ error: 'Missing required fields.', errorCode: 'MISSING_FIELDS' });
      }
      const { validRole, validSecret } = isValidRoleSecret(role, secretCode);
      if (!validRole) {
        return res.status(400).json({ error: 'Invalid role.', errorCode: 'INVALID_ROLE' });
      }
      if (!validSecret) {
        return res.status(403).json({ error: 'Invalid secret password for this role.', errorCode: 'INVALID_SECRET' });
      }
    }

    const otp = generateOtp();
    const expiresAt = Date.now() + OTP_TTL_MS;
    const otpToken = signOtpToken(normalized, otp, expiresAt, purpose);

    otpStore[normalized] = { otp, expiresAt, attempts: 0, purpose };
    console.log(`[OTP] Generated (${purpose}) for ${normalized}: ${otp} (expires in 5m)`);

    try {
      const { previewUrl, isTestMail } = await sendOtpEmail(normalized, otp, purpose);
      return res.json({
        success: true,
        message: 'OTP sent to email.',
        otpToken,
        expiresAt,
        expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
        isTestMail,
        ...(previewUrl ? { previewUrl } : {}),
        ...(isTestMail ? { devOtp: otp } : {}),
      });
    } catch (mailErr) {
      console.error('[Mail] Send failed:', mailErr.message);
      // In local dev without internet/SMTP, still return devOtp so testing isn't blocked
      if (process.env.NODE_ENV !== 'production') {
        return res.json({
          success: true,
          message: 'OTP generated (email delivery unavailable in offline/dev mode).',
          otpToken,
          expiresAt,
          expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
          isTestMail: true,
          devOtp: otp,
        });
      }
      return res.status(500).json({
        error: 'Failed to send OTP email. Please verify SMTP settings.',
        errorCode: 'EMAIL_SEND_FAILED',
      });
    }
  } catch (error) {
    console.error('[/api/request-otp] Error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /api/verify-otp
app.post('/api/verify-otp', (req, res) => {
  try {
    const { email, otp, otpToken, expiresAt, purpose = 'login' } = req.body || {};
    const normalized = normalizeEmail(email);

    if (!normalized || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required.', errorCode: 'MISSING_FIELDS' });
    }

    const record = otpStore[normalized];

    if (record) {
      if (Date.now() > record.expiresAt) {
        delete otpStore[normalized];
        return res.status(400).json({ error: 'Verification code expired. Please request a new code.', errorCode: 'OTP_EXPIRED' });
      }

      record.attempts += 1;
      if (record.attempts > 5) {
        delete otpStore[normalized];
        return res.status(400).json({ error: 'Too many failed attempts. Please request a new code.', errorCode: 'TOO_MANY_ATTEMPTS' });
      }

      if (record.otp !== String(otp).trim()) {
        const remaining = 5 - record.attempts;
        return res.status(400).json({
          error: `Incorrect verification code. ${remaining} attempt(s) remaining.`,
          errorCode: 'INVALID_OTP',
        });
      }

      delete otpStore[normalized];
      return res.json({ success: true, message: 'Email verified successfully.' });
    }

    // Fallback to stateless HMAC verification if server restarted
    if (!otpToken || !expiresAt) {
      return res.status(400).json({ error: 'No verification code found. Please request a new code.', errorCode: 'NO_OTP' });
    }

    if (Date.now() > Number(expiresAt)) {
      return res.status(400).json({ error: 'Verification code expired. Please request a new code.', errorCode: 'OTP_EXPIRED' });
    }

    if (!verifyOtpToken(normalized, otp, Number(expiresAt), otpToken, purpose)) {
      return res.status(400).json({ error: 'Incorrect verification code. Please try again.', errorCode: 'INVALID_OTP' });
    }

    return res.json({ success: true, message: 'Email verified successfully.' });
  } catch (error) {
    console.error('[/api/verify-otp] Error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /api/validate-secret
app.post('/api/validate-secret', (req, res) => {
  try {
    const { role, secretCode } = req.body || {};
    if (!role || !secretCode) {
      return res.status(400).json({ error: 'Missing required fields.', errorCode: 'MISSING_FIELDS' });
    }
    const { validRole, validSecret } = isValidRoleSecret(role, secretCode);
    if (!validRole) {
      return res.status(400).json({ error: 'Invalid role.', errorCode: 'INVALID_ROLE' });
    }
    if (!validSecret) {
      return res.status(403).json({ error: 'Invalid secret password for this role.', errorCode: 'INVALID_SECRET' });
    }
    return res.json({ success: true });
  } catch (error) {
    console.error('[/api/validate-secret] Error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`[Server] Running on http://localhost:${PORT}`);
});
