import { isValidRoleSecret } from './_otp.js';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('[/api/validate-secret] Error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}
