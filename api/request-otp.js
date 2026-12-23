import {
  OTP_TTL_MS,
  generateOtp,
  isValidRoleSecret,
  normalizeEmail,
  sendOtpEmail,
  signOtpToken,
} from './_otp.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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

    const { previewUrl, isTestMail } = await sendOtpEmail(normalized, otp, purpose);

    return res.status(200).json({
      success: true,
      message: 'OTP sent to email.',
      otpToken,
      expiresAt,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      isTestMail,
      ...(previewUrl ? { previewUrl } : {}),
      ...(isTestMail ? { devOtp: otp } : {}),
    });
  } catch (error) {
    console.error('[/api/request-otp] Error:', error);
    return res.status(500).json({
      error: `Failed to send OTP email: ${error.message || 'Check SMTP settings in .env.'}`,
      errorCode: 'EMAIL_SEND_FAILED',
    });
  }
}

