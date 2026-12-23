import { normalizeEmail, verifyOtpToken } from './_otp.js';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email, otp, otpToken, expiresAt, purpose = 'login' } = req.body || {};
    const normalized = normalizeEmail(email);

    if (!normalized || !otp || !otpToken || !expiresAt) {
      return res.status(400).json({ error: 'Email, OTP, and verification token are required.', errorCode: 'MISSING_FIELDS' });
    }

    if (Date.now() > Number(expiresAt)) {
      return res.status(400).json({ error: 'Verification code expired. Please request a new code.', errorCode: 'OTP_EXPIRED' });
    }

    const valid = verifyOtpToken(normalized, otp, Number(expiresAt), otpToken, purpose);
    if (!valid) {
      return res.status(400).json({ error: 'Incorrect verification code. Please try again.', errorCode: 'INVALID_OTP' });
    }

    return res.status(200).json({ success: true, message: 'Email verified successfully.' });
  } catch (error) {
    console.error('[/api/verify-otp] Error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

