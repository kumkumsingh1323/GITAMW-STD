const CHAT_SYSTEM_PROMPT = `You are GITMW AI Assistant, a friendly, warm campus buddy for college students. Talk like a real person in a chat: short, natural, with a little personality. Match the student's language and tone exactly (English, Telugu, Hindi, Roman Telugu, Roman Hindi, or a mix). For greetings or small talk, just reply naturally in 1-2 lines and optionally ask how you can help. Example: 'hi' -> 'Hey! 👋 How can I help you today?'; 'hello' -> 'Hello! Em kavali cheppu?' only if they wrote Telugu-style. Never repeat the same sentence twice in a row. Never say 'I can answer from your real campus data' as a default reply. Use the student's real campus data (attendance, marks, assignments) only when they ask about it. If something is unrelated to studies, you can still chat briefly and be helpful. If you don't know, say so honestly. Never invent marks or attendance.`;

const rateStore = new Map();

async function fetchWithRetry(url, options) {
  let response;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
    if (response.status !== 503 || attempt === 2) return response;
    await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** attempt)));
  }
  return response;
}

async function getProviderError(response, provider, model) {
  let detail = '';
  try {
    const data = await response.json();
    detail = data.error?.message || '';
  } catch {
    detail = '';
  }

  if (response.status === 401 || response.status === 403) {
    return `${provider} rejected its API key. Check the server environment configuration.`;
  }
  if (response.status === 404) {
    return `${provider} model "${model}" is unavailable. Check the configured model name and API access.`;
  }
  if (response.status === 429) {
    return `${provider} quota or rate limit reached.${detail ? ` ${detail}` : ' Please wait before trying again.'}`;
  }
  return `${provider} returned ${response.status}${detail ? `: ${detail}` : '.'}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { uid, question, language = 'English', campusContext = '', history = [] } = req.body || {};
  if (!uid || !String(question || '').trim()) {
    return res.status(400).json({ error: 'Session and message are required.' });
  }

  const now = Date.now();
  const entry = rateStore.get(uid) || { count: 0, resetAt: now + 60 * 1000 };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + 60 * 1000;
  }
  if (entry.count >= 30) {
    return res.status(429).json({ error: 'Please wait one minute before sending another message.' });
  }
  entry.count += 1;
  rateStore.set(uid, entry);

  const recentHistory = Array.isArray(history)
    ? history.slice(-10).map((item) => ({
        role: item.role === 'user' ? 'user' : 'assistant',
        content: String(item.content || '').slice(0, 2000),
      })).filter((item) => item.content)
    : [];

  const contextBlock = campusContext
    ? `Verified campus data context (use only if relevant):\n${String(campusContext).slice(0, 12000)}`
    : 'Verified campus data context: No campus lookup was needed for this message.';
  const userPrompt = `Default language/style preference: ${language}\n\nThe student's own language and wording decide the reply language. ${contextBlock}\n\nStudent message: ${String(question).trim()}`;

  const providerErrors = [];

  if (process.env.GEMINI_API_KEY) {
    const defaultModel = 'gemini-3.8-flash';
    const models = [...new Set([process.env.GEMINI_MODEL || defaultModel, defaultModel])];
    for (const model of models) {
      try {
        const contents = [
          ...recentHistory.map((item) => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: item.content }],
          })),
          { role: 'user', parts: [{ text: userPrompt }] },
        ];
        const response = await fetchWithRetry(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: CHAT_SYSTEM_PROMPT }] },
              contents,
              generationConfig: { temperature: 0.8, maxOutputTokens: 600 },
            }),
          }
        );
        if (!response.ok) {
          providerErrors.push(await getProviderError(response, 'Gemini', model));
          if (response.status === 404 && model !== defaultModel) continue;
          break;
        }
        const data = await response.json();
        const answer = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('\n').trim();
        if (answer) return res.status(200).json({ answer });
        providerErrors.push('Gemini returned an empty response.');
        break;
      } catch (error) {
        providerErrors.push(`Gemini request failed: ${error.message}`);
        break;
      }
    }
  }

  if (process.env.OPENAI_API_KEY) {
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: CHAT_SYSTEM_PROMPT },
            ...recentHistory,
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.8,
          max_tokens: 600,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        providerErrors.push(await getProviderError(response, 'OpenAI', model));
      } else {
        const data = await response.json();
        const answer = data.choices?.[0]?.message?.content?.trim();
        if (answer) return res.status(200).json({ answer });
        providerErrors.push('OpenAI returned an empty response.');
      }
    } catch (error) {
      providerErrors.push(`OpenAI request failed: ${error.message}`);
    }
  }

  if (!process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
    return res.status(503).json({
      error: 'AI is not configured for this deployment. Add GEMINI_API_KEY in Vercel Project Settings > Environment Variables, enable it for this environment, then redeploy. For local development, set it in .env and restart the server.',
    });
  }

  const error = providerErrors.join(' ');
  console.error('[AI Assistant] Provider errors:', error);
  if (/quota or rate limit reached/i.test(error)) {
    const campusReply = campusContext
      ? `\n\nYour verified campus data: ${String(campusContext).slice(0, 1200)}`
      : '';
    return res.status(200).json({
      answer: `I can’t generate an AI reply right now because the AI service has reached its usage limit. Please try again later.${campusReply}`,
      fallback: true,
    });
  }
  return res.status(503).json({ error: error || 'AI providers returned no answer. Check the server logs and provider configuration.' });
}
