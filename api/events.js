const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'gitamw-ac0e3';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

async function verifyUser(idToken) {
  const apiKey = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY;
  if (!apiKey || !idToken) return null;
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) return null;
  const data = await response.json();
  const uid = data.users?.[0]?.localId;
  if (!uid) return null;
  return uid;
}

async function getUserRole(uid, idToken) {
  const response = await fetch(`${FIRESTORE_BASE}/users/${encodeURIComponent(uid)}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!response.ok) return null;
  const data = await response.json();
  return data.fields?.role?.stringValue || null;
}

function firestoreValue(value) {
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(firestoreValue) } };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'number') return { integerValue: String(value) };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (value && typeof value === 'object') {
    return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, firestoreValue(item)])) } };
  }
  return { nullValue: null };
}

export default async function handler(req, res) {
  if (!['POST', 'PUT', 'DELETE'].includes(req.method)) {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const uid = await verifyUser(idToken);
  if (!uid) return res.status(401).json({ error: 'Please sign in again.' });

  const role = await getUserRole(uid, idToken);
  if (!['admin', 'faculty'].includes(role)) {
    return res.status(403).json({ error: 'Only admin and faculty users can manage events.' });
  }

  const body = req.body || {};
  if (req.method === 'DELETE') {
    const eventId = body.id;
    if (!eventId) return res.status(400).json({ error: 'Event id is required.' });
    const response = await fetch(`${FIRESTORE_BASE}/events/${encodeURIComponent(eventId)}?currentDocument.exists=true`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!response.ok) return res.status(response.status).json({ error: 'Could not delete event.' });
    return res.status(200).json({ success: true });
  }

  const required = ['title', 'description', 'date', 'startTime', 'venue', 'category', 'audience'];
  for (const field of required) {
    if (!body[field] || (typeof body[field] === 'string' && !body[field].trim())) {
      return res.status(400).json({ error: `Missing event field: ${field}` });
    }
  }

  if (body.endTime && body.endTime < body.startTime) {
    return res.status(400).json({ error: 'End time cannot be before start time.' });
  }
  if (body.date < new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).replace(/\//g, '-')) {
    return res.status(400).json({ error: 'Event date cannot be in the past.' });
  }

  if (req.method === 'PUT' && !body.id) {
    return res.status(400).json({ error: 'Event id is required.' });
  }

  const eventId = req.method === 'PUT' ? body.id : `event_${Date.now()}_${uid}`;
  const createdAt = new Date().toISOString();
  const data = {
    title: body.title,
    description: body.description,
    date: body.date,
    startTime: body.startTime,
    endTime: body.endTime || '',
    venue: body.venue,
    category: body.category,
    audience: body.audience,
    posterUrl: body.posterUrl || '',
    createdBy: uid,
  };
  const fields = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, firestoreValue(value)]));
  fields.createdAt = { timestampValue: createdAt };

  let response;
  if (req.method === 'PUT') {
    const url = `${FIRESTORE_BASE}/events/${encodeURIComponent(eventId)}?updateMask.fieldPaths=title&updateMask.fieldPaths=description&updateMask.fieldPaths=date&updateMask.fieldPaths=startTime&updateMask.fieldPaths=endTime&updateMask.fieldPaths=venue&updateMask.fieldPaths=category&updateMask.fieldPaths=audience&updateMask.fieldPaths=posterUrl`;
    response = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    });
  } else {
    const audience = body.audience && typeof body.audience === 'object' ? body.audience : {};
    const notification = {
      title: `New event: ${body.title}`,
      message: `${body.category} · ${body.date} · ${body.venue}`,
      type: 'event',
      targetRole: 'student',
      targetYear: String(audience.year || 'All'),
      targetBranch: audience.branch || 'All',
      targetSemester: 'All',
      targetSection: audience.section || 'All',
      link: '/student/events',
      relatedEventId: eventId,
      readBy: [],
    };
    const notificationFields = Object.fromEntries(
      Object.entries(notification).map(([key, value]) => [key, firestoreValue(value)])
    );
    notificationFields.createdAt = { timestampValue: createdAt };
    const notificationId = `event_notification_${eventId}`;

    response = await fetch(`${FIRESTORE_BASE}:commit`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        writes: [
          { update: { name: `${FIRESTORE_BASE}/events/${encodeURIComponent(eventId)}`, fields } },
          { update: { name: `${FIRESTORE_BASE}/notifications/${encodeURIComponent(notificationId)}`, fields: notificationFields } },
        ],
      }),
    });
  }

  if (!response.ok) {
    const text = await response.text();
    console.error('[Events API] Firestore write failed:', text);
    return res.status(response.status).json({ error: 'Could not save event.' });
  }
  return res.status(req.method === 'PUT' ? 200 : 201).json({ success: true, id: eventId });
}
