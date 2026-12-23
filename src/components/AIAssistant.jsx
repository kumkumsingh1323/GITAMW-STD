import { useEffect, useRef, useState } from 'react';
import { Bot, Copy, Languages, Paperclip, Send, User, Volume2, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createWorker } from 'tesseract.js';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  getDoc,
  serverTimestamp,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../auth/AuthContext';
import './AIAssistant.css';

function average(records, field) {
  if (!records.length) return null;
  return Math.round(records.reduce((sum, record) => sum + Number(record[field] || 0), 0) / records.length);
}

function getLocalGreeting(question) {
  const text = String(question || '').trim().toLowerCase();
  if (/^(hi|hello|hey|namaste|namaskaram)[!.\s]*$/.test(text)) {
    return 'Hey! 👋 How can I help you with your campus work today?';
  }
  if (/^(thanks|thank you|thankyou)[!.\s]*$/.test(text)) {
    return 'You’re welcome! 😊';
  }
  return '';
}

async function parseApiResponse(response, fallbackMessage) {
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`${fallbackMessage} The server returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok && !data.fallback) {
    throw new Error(data.error || `${fallbackMessage} (HTTP ${response.status}).`);
  }
  return data;
}

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export default function AIAssistant() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState([]);
  const [pdfFiles, setPdfFiles] = useState([]);
  const [pdfChunks, setPdfChunks] = useState([]);
  const [pdfProcessing, setPdfProcessing] = useState(false);
  const [language, setLanguage] = useState('English');
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [offlineNotice, setOfflineNotice] = useState('');
  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!user?.uid) return;
    setMessages([{
      from: 'ai',
      text: `Hey ${user.name || 'there'}! 👋 How can I help you today?`,
    }]);

    getDocs(query(collection(db, 'ai_chat_history'), where('uid', '==', user.uid)))
      .then((snapshot) => {
        const history = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }))
          .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0))
          .slice(-20)
          .flatMap((item) => [
            { from: 'user', text: item.question },
            { from: 'ai', text: item.answer },
          ]);
        if (history.length) setMessages(history);
      })
      .catch((err) => console.error('Could not load AI chat history:', err));
  }, [user?.uid, user?.name]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const chunkText = (text, pageNumber, fileName) => {
    const chunks = [];
    const words = text.split(/\s+/).filter(Boolean);
    let current = [];
    let count = 0;
    for (const word of words) {
      current.push(word);
      count += word.length + 1;
      if (count >= 850) {
        chunks.push({
          text: current.join(' '),
          page: pageNumber,
          fileName,
        });
        current = [];
        count = 0;
      }
    }
    if (current.length) {
      chunks.push({ text: current.join(' '), page: pageNumber, fileName });
    }
    return chunks;
  };

  const retrievePdfContext = (question) => {
    if (!pdfChunks.length) return '';
    const terms = question
      .toLowerCase()
      .split(/\s+/)
      .map((term) => term.replace(/[^\p{L}\p{N}]/gu, ''))
      .filter((term) => term.length > 2);
    const ranked = pdfChunks.map((chunk) => {
      const lower = chunk.text.toLowerCase();
      const score = terms.reduce((sum, term) => sum + (lower.includes(term) ? 1 : 0), 0);
      return { ...chunk, score };
    });
    ranked.sort((a, b) => b.score - a.score);
    return ranked
      .slice(0, 8)
      .map((chunk) => `[Page ${chunk.page}] (${chunk.fileName})\n${chunk.text}`)
      .join('\n\n');
  };

  const handlePdfUpload = async (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selectedFiles.length) return;

    setOfflineNotice('');
    setPdfProcessing(true);
    const nextFiles = [];
    const nextChunks = [];

    for (const file of selectedFiles) {
      if (file.size > 20 * 1024 * 1024) {
        setOfflineNotice(`${file.name}: file is larger than 20 MB.`);
        continue;
      }
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setOfflineNotice(`${file.name}: please upload a PDF file.`);
        continue;
      }

      try {
        const data = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data }).promise;
        let hasExtractableText = false;

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          const content = await page.getTextContent();
          let pageText = content.items.map((item) => item.str).join(' ').trim();

          if (pageText.length > 20) {
            hasExtractableText = true;
          } else {
            try {
              const viewport = page.getViewport({ scale: 1.5 });
              const canvas = document.createElement('canvas');
              canvas.width = Math.ceil(viewport.width);
              canvas.height = Math.ceil(viewport.height);
              const context = canvas.getContext('2d', { willReadFrequently: true });
              await page.render({ canvasContext: context, viewport }).promise;
              const worker = await createWorker('eng+tel+hin');
              const result = await worker.recognize(canvas);
              await worker.terminate();
              pageText = result.data.text.trim();
            } catch (ocrError) {
              console.warn(`OCR skipped for ${file.name}, page ${pageNumber}:`, ocrError);
            }
          }

          if (pageText) nextChunks.push(...chunkText(pageText, pageNumber, file.name));
        }

        if (!nextChunks.some((chunk) => chunk.fileName === file.name)) {
          setOfflineNotice(`${file.name}: no readable text was found. If it is scanned or password-protected, try a clearer PDF.`);
        }

        nextFiles.push({
          name: file.name,
          size: file.size,
          pages: pdf.numPages,
          hasExtractableText,
        });
      } catch (error) {
        if (error?.name === 'PasswordException') {
          setOfflineNotice(`${file.name}: this PDF is password-protected. Unlock it and upload again.`);
        } else if (!navigator.onLine) {
          setOfflineNotice('No internet connection. Reconnect and try again.');
        } else {
          setOfflineNotice(`${file.name}: this PDF could not be read.`);
        }
      }
    }

    setPdfFiles((current) => {
      const unique = [...current];
      for (const nextFile of nextFiles) {
        if (!unique.some((item) => item.name === nextFile.name)) unique.push(nextFile);
      }
      return unique;
    });
    setPdfChunks((current) => [...current, ...nextChunks]);
    setPdfProcessing(false);

    if (nextFiles.length) {
      setMessages((current) => [
        ...current,
        { from: 'ai', text: `Reading complete. I am ready to explain ${nextFiles.map((item) => item.name).join(', ')}. Choose a quick action or ask a question. ${offlineNotice ? '' : ''}` },
      ]);
    }
  };

  const removePdf = (fileName) => {
    setPdfFiles((current) => current.filter((file) => file.name !== fileName));
    setPdfChunks((current) => current.filter((chunk) => chunk.fileName !== fileName));
  };

  const copyAnswer = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      setOfflineNotice('Copy is unavailable in this browser.');
    }
  };

  const listenAnswer = (text) => {
    if (!('speechSynthesis' in window)) {
      setOfflineNotice('Text-to-speech is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'Telugu' ? 'te-IN' : language === 'Hindi' ? 'hi-IN' : 'en-IN';
    const voice = window.speechSynthesis
      .getVoices()
      .find((item) => item.lang?.toLowerCase().startsWith(utterance.lang.slice(0, 2)));
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  };

  const translateAnswer = async (answerText) => {
    const translations = { English: 'English', Telugu: 'Telugu', Hindi: 'Hindi' };
    const nextLanguage = language === 'English' ? 'Telugu' : language === 'Telugu' ? 'Hindi' : 'English';
    setLanguage(nextLanguage);
    await sendPdfQuestion(`Translate this answer to ${translations[nextLanguage]}:\n\n${answerText}`, nextLanguage);
  };

  const sendPdfQuestion = async (question, languageOverride = null) => {
    if (!pdfChunks.length) {
      setMessages((current) => [
        ...current,
        { from: 'ai', text: 'Please upload a PDF first. I can answer only from your uploaded study material.' },
      ]);
      return;
    }

    setTyping(true);
    try {
      const context = retrievePdfContext(question);
      const response = await fetch('/api/study-material', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: user.uid,
          question,
          language: languageOverride || language,
          context,
        }),
      });
      const data = await parseApiResponse(response, 'Study Assistant request failed.');
      setMessages((current) => [
        ...current,
        { from: 'ai', text: data.fallback || data.answer, studyAnswer: true },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        { from: 'ai', text: error.message || 'The Study Assistant is temporarily unavailable. Please try again.', studyAnswer: true },
      ]);
    } finally {
      setTyping(false);
    }
  };

  const buildCampusContext = async (question) => {
    const text = question.toLowerCase();
    const wantsAttendance = /attendance|present|absent|low attendance/.test(text);
    const wantsAssignment = /assignment|deadline|submission|task|due/.test(text);
    const wantsMarks = /mark|score|exam|percentage|performance/.test(text);
    const wantsCareer = /goal|progress|study today|test on|python|certificate|roadmap|career|how many left/.test(text);

    if (user?.role === 'student') {
      if (wantsCareer) {
        const goalSnapshot = await getDoc(doc(db, 'career_goals', user.uid));
        const goalData = goalSnapshot.exists() ? goalSnapshot.data() : null;
        const roadmap = goalData?.roadmap;
        const allTopics = roadmap?.phases?.flatMap((phase) => phase.topics || []) || [];
        const completed = allTopics.filter((topic) => topic.completed).length;
        const roadmapPercent = allTopics.length ? Math.round(completed / allTopics.length * 100) : 0;
        const certSnapshot = await getDocs(query(collection(db, 'certificates'), where('studentId', '==', user.uid)));
        const certificates = certSnapshot.docs.map((item) => item.data());
        const testSnapshot = await getDocs(query(collection(db, 'career_test_history'), where('studentId', '==', user.uid)));
        const tests = testSnapshot.docs.map((item) => item.data());
        const best = tests.length ? Math.max(...tests.map((item) => Number(item.score || 0))) : null;
        const incomplete = allTopics.filter((topic) => !topic.completed).slice(0, 5).map((topic) => topic.title);
        return `Verified career data: goal ${goalData?.name || 'not set'}; level ${goalData?.level || 'not set'}; roadmap ${roadmapPercent}% complete; incomplete topics ${incomplete.join(', ') || 'none'}; certificates ${certificates.length}; target ${goalData?.certificateTarget || 10}; best test ${best === null ? 'N/A' : `${best}%`}.`;
      }
      if (wantsAttendance) {
        if (!user.rollNo) return 'Attendance lookup: the student has not set a roll number.';
        const snapshot = await getDocs(query(collection(db, 'attendance_records'), where('rollNo', '==', String(user.rollNo).trim().toUpperCase())));
        const records = snapshot.docs.map((item) => item.data());
        if (!records.length) return 'Attendance lookup: no published attendance records exist for this roll number.';
        const avg = average(records, 'percentage');
        const low = records.filter((record) => Number(record.percentage) < 75);
        return `Verified attendance: average ${avg}%; ${low.length} published records below 75%; latest record ${records[records.length - 1].monthName || 'Attendance record'}.`;
      }

      if (wantsMarks) {
        const snapshot = await getDocs(query(collection(db, 'marks_records'), where('rollNo', '==', String(user.rollNo || '').trim().toUpperCase())));
        const records = snapshot.docs.map((item) => item.data());
        if (!records.length) return 'Marks lookup: no published marks exist for this roll number.';
        const avg = average(records, 'percentage');
        return `Verified marks: average ${avg}% across ${records.length} exam records; most recent ${records[0].examName || 'exam'} is ${records[0].marks ?? '—'} out of ${records[0].totalMarks ?? '—'}, percentage ${records[0].percentage ?? '—'}%.`;
      }

      if (wantsAssignment) {
        const snapshot = await getDocs(collection(db, 'uploads'));
        const now = Date.now();
        const assignments = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }))
          .filter((item) => item.category === 'assignments')
          .filter((item) => item.targetYear === 'All' || !item.targetYear || item.targetYear === String(user.year))
          .filter((item) => item.targetBranch === 'All' || !item.targetBranch || item.targetBranch === user.department)
          .sort((a, b) => (a.deadline ? new Date(a.deadline).getTime() : Infinity) - (b.deadline ? new Date(b.deadline).getTime() : Infinity));
        if (!assignments.length) return 'Assignments lookup: no assignments are published for this class.';
        const upcoming = assignments.filter((item) => !item.deadline || new Date(item.deadline).getTime() >= now).slice(0, 5);
        const list = (upcoming.length ? upcoming : assignments.slice(0, 5))
          .map((item) => item.deadline ? `${item.title} (due ${new Date(item.deadline).toLocaleDateString()})` : item.title)
          .join('; ');
        return `Verified assignments: ${list}.`;
      }
    }

    if (user?.role === 'faculty') {
      if (wantsAttendance) {
        const snapshot = await getDocs(query(collection(db, 'attendance_records'), where('uploaderId', '==', user.uid)));
        const records = snapshot.docs.map((item) => item.data());
        if (!records.length) return 'Attendance lookup: no attendance records have been published.';
        const low = records.filter((record) => Number(record.percentage) < 75);
        const avg = average(records, 'percentage');
        const students = new Set(records.map((record) => record.rollNo)).size;
        return `Verified attendance: ${students} students across ${records.length} records; average ${avg}%; ${low.length} records below 75%.`;
      }

      if (wantsMarks) {
        const snapshot = await getDocs(query(collection(db, 'marks_records'), where('uploaderId', '==', user.uid)));
        const records = snapshot.docs.map((item) => item.data());
        if (!records.length) return 'Marks lookup: no marks records have been published.';
        const avg = average(records, 'percentage');
        const low = records.filter((record) => Number(record.percentage) < 40).length;
        return `Verified marks: average ${avg}% across ${records.length} records; ${low} records below 40%.`;
      }

      if (wantsAssignment) {
        const snapshot = await getDocs(query(collection(db, 'uploads'), where('uploaderId', '==', user.uid)));
        const assignments = snapshot.docs.map((item) => item.data()).filter((item) => item.category === 'assignments');
        return assignments.length
          ? `Verified assignments: ${assignments.length} published; ${assignments.slice(0, 5).map((item) => item.title).join(', ')}.`
          : 'Assignments lookup: no assignments have been published.';
      }
    }
    return '';
  };

  const sendMessage = async () => {
    const question = input.trim();
    if (!question || typing) return;
    setMessages((previous) => [...previous, { from: 'user', text: question }]);
    setInput('');
    const localGreeting = getLocalGreeting(question);
    if (localGreeting) {
      setMessages((previous) => [...previous, { from: 'ai', text: localGreeting }]);
      return;
    }
    if (pdfChunks.length) {
      if (/generate test from this pdf/i.test(question)) {
        setTyping(true);
        try {
          const response = await fetch('/api/career', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'mcq',
              uid: user.uid,
              topic: 'Uploaded study PDF',
              level: 'Beginner',
              language,
              pdfContext: retrievePdfContext(question),
              questionsSeen: [],
            }),
          });
          const data = await parseApiResponse(response, 'Could not generate test.');
          const formatted = data.questions.map((item, index) =>
            `### ${index + 1}. ${item.question}\n\n${item.options.map((option, optionIndex) => `${String.fromCharCode(65 + optionIndex)}. ${option}`).join('\n')}\n\n**Answer:** ${item.options[item.answerIndex]}\n\n${item.explanation}`
          ).join('\n\n');
          setMessages((previous) => [...previous, { from: 'ai', text: `## 10-question PDF quiz\n\n${formatted}`, studyAnswer: true }]);
        } catch (error) {
          setMessages((previous) => [...previous, { from: 'ai', text: error.message || 'AI is offline right now, please try again', studyAnswer: true }]);
        } finally {
          setTyping(false);
        }
        return;
      }
      await sendPdfQuestion(question);
      return;
    }
    setTyping(true);
    try {
      const campusContext = await buildCampusContext(question);
      const conversationHistory = messages
        .slice(-10)
        .map((message) => ({
          role: message.from === 'user' ? 'user' : 'assistant',
          content: String(message.text || ''),
        }));
      const response = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: user.uid,
          question,
          language,
          campusContext,
          history: conversationHistory,
        }),
      });
      const data = await parseApiResponse(response, 'AI request failed.');
      const answer = data.answer;
      setMessages((previous) => [...previous, { from: 'ai', text: answer }]);
      if (!data.fallback) {
        await addDoc(collection(db, 'ai_chat_history'), {
          uid: user.uid,
          role: user.role,
          question,
          answer,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      setMessages((previous) => [
        ...previous,
        { from: 'ai', text: err.message || 'AI is offline right now, please try again' },
      ]);
      console.error('AI assistant error:', err);
    } finally {
      setTyping(false);
    }
  };

  return (
    <>
      <button className="ai-fab-btn" onClick={() => setOpen(true)} aria-label="Open AI Assistant">
        <Bot size={24} />
        <span className="ai-fab-tooltip">Ask AI</span>
      </button>
      {open && (
        <div className="ai-chat-overlay">
          <div className="ai-chat-window animate-fade-in">
            <div className="ai-chat-header">
              <div className="ai-header-info">
                <div className="ai-avatar"><Bot size={20} /></div>
                <div><h4>GITMW AI Assistant</h4><span className="online-dot"><span className="online-status-dot" />Using live campus data</span></div>
              </div>
              <button className="close-btn" onClick={() => setOpen(false)} aria-label="Close AI Assistant"><X size={20} /></button>
            </div>
            <div className="ai-messages">
              {messages.map((message, index) => (
                <div key={index} className={`message ${message.from}`}>
                  {message.from === 'ai' && <div className="msg-avatar ai-icon"><Bot size={14} /></div>}
                  <div className="msg-bubble">
                    {message.from === 'ai' ? (
                      <>
                        <ReactMarkdown>{message.text}</ReactMarkdown>
                        {message.studyAnswer && (
                          <div className="study-answer-actions">
                            <button type="button" onClick={() => copyAnswer(message.text, index)}>
                              <Copy size={13} /> {copiedIndex === index ? 'Copied' : 'Copy'}
                            </button>
                            <button type="button" onClick={() => listenAnswer(message.text)}>
                              <Volume2 size={13} /> Listen
                            </button>
                            <button type="button" onClick={() => translateAnswer(message.text)}>
                              <Languages size={13} /> Translate
                            </button>
                          </div>
                        )}
                      </>
                    ) : message.text}
                  </div>
                  {message.from === 'user' && <div className="msg-avatar user-icon"><User size={14} /></div>}
                </div>
              ))}
              {typing && (
                <div className="message ai">
                  <div className="msg-avatar ai-icon"><Bot size={14} /></div>
                  <div className="typing-indicator"><span /><span /><span /></div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
            {offlineNotice && (
              <div className="study-status error-status" role="alert">
                {offlineNotice}
              </div>
            )}
            {pdfProcessing && (
              <div className="study-status" role="status">
                Reading your PDF...
              </div>
            )}
            {pdfFiles.length > 0 && (
              <div className="pdf-file-list">
                {pdfFiles.map((file) => (
                  <div className="pdf-file-chip" key={file.name}>
                    <Paperclip size={14} />
                    <span>{file.name} · {file.pages} page{file.pages === 1 ? '' : 's'}</span>
                    <button type="button" onClick={() => removePdf(file.name)} aria-label={`Remove ${file.name}`}>
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="ai-suggestions">
              {pdfChunks.length > 0
                ? ['Summarize this PDF', 'Explain in simple words', 'Important questions', 'Make short notes', 'Quiz me', 'Explain page ___', 'Generate test from this PDF'].map((question) => (
                    <button
                      key={question}
                      className="suggestion-chip"
                      onClick={() => {
                        if (question === 'Explain page ___') {
                          setInput('Explain page ');
                          return;
                        }
                        setInput(question);
                      }}
                    >
                      {question}
                    </button>
                  ))
                : (user?.role === 'faculty'
                    ? ['Attendance summary', 'Marks summary', 'My assignments']
                    : ['My attendance', 'My marks', 'My assignments']
                  ).map((question) => (
                    <button key={question} className="suggestion-chip" onClick={() => setInput(question)}>{question}</button>
                  ))}
            </div>
            <div className="ai-input-row">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                hidden
                onChange={handlePdfUpload}
              />
              <button
                type="button"
                className="attach-btn"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach PDF study material"
                disabled={pdfProcessing}
              >
                <Paperclip size={18} />
              </button>
              <select
                className="study-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="Answer language"
              >
                <option value="English">English</option>
                <option value="Telugu">తెలుగు</option>
                <option value="Hindi">हिंदी</option>
              </select>
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && !event.nativeEvent.isComposing && sendMessage()}
                placeholder="Ask about your academic data..."
              />
              <button
                type="button"
                className="send-btn"
                onClick={sendMessage}
                aria-label="Send message"
                disabled={!input.trim() || typing || pdfProcessing}
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
