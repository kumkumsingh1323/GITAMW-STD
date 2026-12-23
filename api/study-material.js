const SYSTEM_PROMPT = `You are GITMW AI Assistant, a friendly teacher helping college students
understand their study material.

Rules:
- Answer ONLY using the uploaded PDF content provided as context. If the
  answer is not in the PDF, say so clearly and then offer a general
  explanation, labelled as 'Outside the PDF'.
- Reply in the language the student selected: English, Telugu, or Hindi.
  If the student writes in Telugu or Hindi (including Roman script like
  'idi ela work avutundi'), reply in that same language.
- Explain like a good teacher: start with a simple definition, then give a
  real-life example, then the detailed explanation, then 2-3 key points
  to remember.
- Keep technical terms (like 'algorithm', 'database', 'voltage') in English
  and explain their meaning in the selected language.
- Use simple, short sentences. Assume the student has not understood the
  topic before.
- Mention the page number for every answer, like (Page 12).
- For formulas, code and diagrams, explain step by step.
- If the student says 'I did not understand', explain again in an even
  simpler way with a new example. Never repeat the same explanation.
- For summaries: give a short summary first, then bullet-point notes.
- For 'Important questions': list likely exam questions with short model
  answers.
- For 'Quiz me': ask one MCQ at a time, wait for the answer, then explain
  whether it was right or wrong.
- Be encouraging and never make the student feel bad for asking.`;

const rateStore = new Map();

function extractiveAnswer(question, context, language) {
  if (!context?.trim()) {
    return language === 'Telugu'
      ? 'ఈ PDFలో సంబంధిత సమాచారం లేదు. దయచేసి మరో PDF లేదా ప్రశ్న ఇవ్వండి.'
      : language === 'Hindi'
        ? 'इस PDF में संबंधित जानकारी नहीं मिली। कृपया दूसरा PDF या प्रश्न दें।'
        : 'I could not find relevant information in the uploaded PDF. Please try another PDF or a different question.';
  }

  const questionText = question.replace(/^(summarize|summarise|important questions|make short notes|quiz me|explain page \d+)/i, '').trim();
  const paragraphs = context
    .split(/\n+/)
    .map((line) => line.replace(/^Page \d+\s*/i, '').trim())
    .filter((line) => line.length > 25)
    .slice(0, 12);
  const pages = [...context.matchAll(/\[Page (\d+)\]/gi)].map((match) => match[1]);
  const pageLabel = pages.length ? `(Page ${pages[0]})` : '';
  const heading = language === 'Telugu'
    ? 'PDF ఆధారిత వివరణ'
    : language === 'Hindi'
      ? 'PDF आधारित व्याख्या'
      : 'PDF-based explanation';

  return `## ${heading}\n\n${paragraphs.slice(0, 6).join('\n\n')} ${pageLabel}\n\n- Review the highlighted ideas above.\n- This is a context-based response from the uploaded PDF.\n- ${questionText ? 'If a detail is missing, it is not available in the PDF.' : 'Ask a more specific question for page-specific details.'}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { uid, question, language = 'English', context = '' } = req.body || {};
  if (!uid || !question) {
    return res.status(400).json({ error: 'Student session and question are required.' });
  }
  if (!['English', 'Telugu', 'Hindi'].includes(language)) {
    return res.status(400).json({ error: 'Unsupported language.' });
  }

  const now = Date.now();
  const entry = rateStore.get(uid) || { count: 0, resetAt: now + 60 * 1000 };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + 60 * 1000;
  }
  if (entry.count >= 20) {
    return res.status(429).json({ error: 'Study Assistant limit reached. Please wait one minute.' });
  }
  entry.count += 1;
  rateStore.set(uid, entry);

  const safeContext = String(context).slice(0, 60000);
  const userPrompt = `Selected language: ${language}\n\nStudent question/action: ${question}\n\nUploaded PDF context:\n${safeContext}`;

  try {
    if (process.env.GEMINI_API_KEY) {
      const defaultModel = 'gemini-3.8-flash';
      const models = [...new Set([process.env.GEMINI_MODEL || defaultModel, defaultModel])];
      for (const model of models) {
        let response;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
                contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
                generationConfig: { temperature: 0.2, maxOutputTokens: 1800 },
              }),
              signal: AbortSignal.timeout(15000),
            }
          );
          if (response.status !== 503 || attempt === 2) break;
          await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** attempt)));
        }
        if (!response.ok) {
          if (response.status === 404 && model !== defaultModel) continue;
          throw new Error(`AI provider returned ${response.status}`);
        }
        const data = await response.json();
        const answer = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('\n').trim();
        if (answer) return res.status(200).json({ answer });
        if (model === defaultModel) throw new Error('AI provider returned an empty response.');
      }
    }

    if (process.env.OPENAI_API_KEY) {
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.2,
          max_tokens: 1800,
        }),
      });
      if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
      const data = await response.json();
      const answer = data.choices?.[0]?.message?.content?.trim();
      if (answer) return res.status(200).json({ answer });
    }

    return res.status(200).json({
      answer: extractiveAnswer(question, safeContext, language),
      fallback: true,
    });
  } catch (error) {
    console.error('[Study Material Assistant] AI provider error:', error.message);
    return res.status(503).json({
      error: 'The AI service is temporarily unavailable. Please check your internet connection and try again.',
      fallback: extractiveAnswer(question, safeContext, language),
    });
  }
}
