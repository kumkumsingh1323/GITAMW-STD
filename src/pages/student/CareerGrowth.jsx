import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart2,
  CheckCircle,
  ChevronRight,
  Mic,
  Play,
  RefreshCw,
  Target,
  Trophy,
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  addDoc,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../auth/AuthContext';
import './CareerGrowth.css';

const GOALS = ['Data Scientist', 'Web Developer', 'AI/ML Engineer', 'Cybersecurity', 'Government Exams'];

function useExamGuard(onViolation) {
  const [warning, setWarning] = useState(0);
  const [active, setActive] = useState(false);
  const violationsRef = useMemo(() => ({ count: 0, times: [] }), []);
  useEffect(() => {
    if (!active) return undefined;
    // Browsers cannot fully block Alt+Tab or OS-level actions, so tab visibility,
    // window blur, and full-screen exit are detected and used for auto-submit.
    const record = (reason) => {
      if (violationsRef.count >= 3) return;
      violationsRef.count += 1;
      violationsRef.times.push({ reason, at: new Date().toISOString() });
      setWarning(violationsRef.count);
      onViolation(violationsRef.count, violationsRef.times);
    };
    const onVisibility = () => { if (document.hidden) record('tab-switch'); };
    const onBlur = () => record('window-blur');
    const onFullscreen = () => {
      if (!document.fullscreenElement) record('exit-fullscreen');
    };
    const onKeyDown = (event) => {
      if (event.key === 'F12' || event.ctrlKey || event.metaKey) {
        if (event.key === 'F12' || event.ctrlKey && ['u', 'U', 'i', 'I', 'c', 'C', 'v', 'V', 'p', 'P'].includes(event.key) || event.metaKey && ['u', 'U', 'i', 'I', 'c', 'C', 'v', 'V', 'p', 'P'].includes(event.key)) {
          event.preventDefault();
        }
      }
    };
    const onContext = (event) => event.preventDefault();
    const onBeforeUnload = (event) => { event.preventDefault(); event.returnValue = ''; };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreen);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('contextmenu', onContext);
    window.addEventListener('beforeunload', onBeforeUnload);
    document.body.classList.add('career-exam-mode');
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('contextmenu', onContext);
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.body.classList.remove('career-exam-mode');
    };
  }, [active, onViolation, violationsRef]);

  const start = async () => {
    if (!document.documentElement.requestFullscreen) {
      return { error: 'Full screen is not supported in this browser.' };
    }
    try {
      await document.documentElement.requestFullscreen();
      violationsRef.count = 0;
      violationsRef.times = [];
      setWarning(0);
      setActive(true);
      return { ok: true };
    } catch {
      return { error: 'Full screen was denied. Please allow full screen and try again.' };
    }
  };
  const stop = async () => {
    setActive(false);
    setWarning(0);
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  };
  return { start, stop, warning, setWarning, violations: violationsRef };
}

function InterviewPanel({ goal, roadmap, user, onClose }) {
  const [type, setType] = useState('Mixed');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [language, setLanguage] = useState('English');
  const [count, setCount] = useState(5);
  const [phase, setPhase] = useState('setup');
  const [questions, setQuestions] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [answers, setAnswers] = useState([]);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');
  const recognitionRef = useMemo(() => ({ current: null }), []);

  const interviewGuard = useExamGuard((violationCount) => {
    if (violationCount >= 3) endInterview(true);
  });

  const speak = (text) => {
    if (!('speechSynthesis' in window)) {
      setError('Speech playback is not supported in this browser. Chrome or Edge is recommended.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'Telugu' ? 'te-IN' : language === 'Hindi' ? 'hi-IN' : 'en-IN';
    setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const startAnswer = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice input is not supported here. You can type your answer instead.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'Telugu' ? 'te-IN' : language === 'Hindi' ? 'hi-IN' : 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onstart = () => { setListening(true); setError(''); };
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      setLiveTranscript(transcript);
      setAnswer(transcript);
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed') setError('Microphone permission was denied. Type your answer or allow microphone access.');
      else setError('Voice input stopped. You can continue by typing.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopAnswer = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const startInterview = async () => {
    setError('');
    const started = await interviewGuard.start();
    if (started.error) { setError(started.error); return; }
    setThinking(true);
    setPhase('interview');
    try {
      const response = await fetch('/api/career', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'interview-start',
          uid: user.uid,
          goal: { name: goal?.name || 'Career growth', level: goal?.level || difficulty },
          language,
          interview: { type, difficulty, count, roadmapProgress: roadmap?.phases?.length || 0 },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start the interview.');
      const opening = data.questions?.length ? data.questions : ['Tell me about yourself.', 'Why do you want to pursue this career?', 'What is one strength you would bring?'];
      setQuestions(opening.slice(0, count));
      setQuestionIndex(0);
      setThinking(false);
      speak(opening[0]);
    } catch (requestError) {
      setThinking(false);
      setError(requestError.message);
    }
  };

  const submitAnswer = async (skip = false) => {
    const finalAnswer = skip ? '[Skipped]' : (answer.trim() || liveTranscript.trim());
    if (!skip && !finalAnswer) { setError('Type or speak an answer, or choose Skip.'); return; }
    stopAnswer();
    const currentQuestion = questions[questionIndex];
    const nextAnswers = [...answers, { question: currentQuestion, answer: finalAnswer }];
    setAnswers(nextAnswers);
    setAnswer('');
    setLiveTranscript('');
    if (questionIndex >= questions.length - 1) {
      await endInterview(false, nextAnswers);
      return;
    }
    setThinking(true);
    try {
      const response = await fetch('/api/career', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'interview-followup',
          uid: user.uid,
          goal: { name: goal?.name || 'Career growth' },
          language,
          interview: { previousQuestion: currentQuestion, answer: finalAnswer },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not get the next question.');
      const nextQuestion = data.question || 'Please describe a challenge you solved recently.';
      setQuestions((current) => [...current.slice(0, questionIndex + 1), nextQuestion, ...current.slice(questionIndex + 1)].slice(0, count));
      setQuestionIndex((value) => value + 1);
      setThinking(false);
      speak(nextQuestion);
    } catch (requestError) {
      setThinking(false);
      setError(requestError.message);
    }
  };

  const endInterview = async (auto = false, suppliedAnswers = null) => {
    stopAnswer();
    const finalAnswers = suppliedAnswers || answers;
    setThinking(true);
    setPhase('feedback');
    await interviewGuard.stop();
    try {
      const response = await fetch('/api/career', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'interview-feedback',
          uid: user.uid,
          goal: { name: goal?.name || 'Career growth', level: goal?.level || difficulty },
          language,
          interview: { answers: finalAnswers, auto, violations: interviewGuard.violations.times },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not generate feedback.');
      setFeedback({ ...data, auto, violationCount: interviewGuard.violations.count, violations: interviewGuard.violations.times });
      await addDoc(collection(db, 'career_interview_history'), {
        studentId: user.uid,
        goal: goal?.name || 'Career growth',
        score: data.overall,
        communication: data.communication,
        confidence: data.confidence,
        technical: data.technical,
        structure: data.structure,
        autoSubmitted: auto,
        violationCount: interviewGuard.violations.count,
        violations: interviewGuard.violations.times,
        createdAt: serverTimestamp(),
      });
    } catch (requestError) {
      setError(requestError.message);
    }
    setThinking(false);
  };

  const repeatQuestion = () => speak(questions[questionIndex]);

  return (
    <div className="interview-panel">
      {phase === 'setup' && (
        <div className="career-empty interview-setup">
          <h2>AI Voice Interview</h2>
          <p>Goal: <strong>{goal?.name || 'Career growth'}</strong></p>
          <div className="career-form-grid">
            <label>Type<select value={type} onChange={(event) => setType(event.target.value)}><option>HR</option><option>Technical</option><option>Mixed</option></select></label>
            <label>Difficulty<select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
            <label>Language<select value={language} onChange={(event) => setLanguage(event.target.value)}><option>English</option><option>Telugu</option><option>Hindi</option></select></label>
            <label>Questions<select value={count} onChange={(event) => setCount(Number(event.target.value))}><option>5</option><option>8</option><option>10</option></select></label>
          </div>
          {error && <div className="career-error">{error}</div>}
          <button className="career-primary" onClick={startInterview}>I Agree & Start</button>
        </div>
      )}

      {phase === 'interview' && (
        <div className="interview-live">
          {interviewGuard.warning > 0 && (
            <div className="exam-warning">Warning {interviewGuard.warning}/3<button onClick={() => document.documentElement.requestFullscreen().catch(() => {})}>Return to full screen</button></div>
          )}
          <div className={`interview-avatar ${speaking ? 'speaking' : ''} ${listening ? 'listening' : ''}`}><Mic size={28} /></div>
          <p className="interview-status">{thinking ? 'Interviewer is thinking...' : listening ? 'Listening...' : speaking ? 'Interviewer is speaking...' : 'Your turn to answer'}</p>
          {!thinking && <h2>{questions[questionIndex]}</h2>}
          {thinking ? null : (
            <>
              <textarea value={answer || liveTranscript} onChange={(event) => { setAnswer(event.target.value); setLiveTranscript(event.target.value); }} placeholder="Speak or type your answer..." />
              <div className="interview-actions">
                <button onClick={listening ? stopAnswer : startAnswer}>{listening ? 'Stop answering' : 'Start answering'}</button>
                <button onClick={repeatQuestion}>Repeat</button>
                <button onClick={() => submitAnswer(true)}>Skip</button>
                <button onClick={() => endInterview(false)}>End</button>
                <button className="career-primary" onClick={() => submitAnswer(false)}>Submit Answer</button>
              </div>
            </>
          )}
          {error && <div className="career-error">{error}</div>}
        </div>
      )}

      {phase === 'feedback' && (
        <div className="interview-feedback">
          {thinking ? <p>Preparing your final feedback...</p> : feedback ? (
            <>
              <h2>Interview Feedback</h2>
              {feedback.auto && <div className="career-error">Auto-ended due to violations · {feedback.violationCount} violations</div>}
              <div className="feedback-scores">
                {[['Overall', feedback.overall], ['Communication', feedback.communication], ['Confidence', feedback.confidence], ['Technical', feedback.technical], ['Structure', feedback.structure]].map(([label, value]) => (
                  <div key={label}><span>{label}</span><strong>{value}/10</strong></div>
                ))}
              </div>
              {feedback.perQuestion?.map((item, index) => (
                <div className="feedback-item" key={index}><strong>{item.question}</strong><p>{item.feedback}</p><p><b>Better answer:</b> {item.betterAnswer}</p></div>
              ))}
              {feedback.topTips?.length > 0 && <div className="career-card"><h3>Top 3 tips</h3>{feedback.topTips.map((tip) => <p key={tip}>• {tip}</p>)}</div>}
              <button className="career-primary" onClick={() => { setFeedback(null); setPhase('setup'); setAnswers([]); }}>Retry</button>
              <button onClick={onClose}>Close</button>
            </>
          ) : error ? <div className="career-error">{error}</div> : null}
        </div>
      )}
    </div>
  );
}

export default function CareerGrowth() {
  const { user } = useAuth();
  const [tab, setTab] = useState('roadmap');
  const [goal, setGoal] = useState(null);
  const [goalName, setGoalName] = useState('');
  const [level, setLevel] = useState('Beginner');
  const [targetDate, setTargetDate] = useState('');
  const [studyHours, setStudyHours] = useState(6);
  const [roadmap, setRoadmap] = useState(null);
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [testStarted, setTestStarted] = useState(false);
  const [rulesAccepted, setRulesAccepted] = useState(false);
  const [seconds, setSeconds] = useState(1200);
  const [testResult, setTestResult] = useState(null);
  const [testTopic, setTestTopic] = useState('Career foundations');
  const [testFallback, setTestFallback] = useState(false);
  const [history, setHistory] = useState([]);
  const [goalError, setGoalError] = useState('');
  const [interviewMode, setInterviewMode] = useState(false);
  const submitTestRef = useRef(null);

  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsubGoal = onSnapshot(doc(db, 'career_goals', user.uid), (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      setGoal(data);
      setGoalName(data.name || '');
      setLevel(data.level || 'Beginner');
      setTargetDate(data.targetDate || '');
      setStudyHours(data.studyHours || 6);
      setRoadmap(data.roadmap || null);
    });
    const historyQuery = query(collection(db, 'career_test_history'), where('studentId', '==', user.uid));
    const unsubHistory = onSnapshot(historyQuery, (snapshot) => {
      const data = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      data.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setHistory(data);
    });
    return () => { unsubGoal(); unsubHistory(); };
  }, [user?.uid]);

  useEffect(() => {
    if (!testStarted || testResult) return undefined;
    const timer = window.setInterval(() => setSeconds((value) => {
      if (value <= 1) {
        window.clearInterval(timer);
        submitTestRef.current?.(true);
        return 0;
      }
      return value - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [testStarted, testResult]);

  const examGuard = useExamGuard((count) => {
    if (count >= 3) submitTest(true, 'Auto-submitted due to 3 violations');
  });

  const goalNeedsRoadmap = !roadmap
    || goal?.name !== goalName.trim()
    || goal?.level !== level
    || (goal?.targetDate || '') !== targetDate
    || Number(goal?.studyHours) !== Number(studyHours);

  const saveGoal = async () => {
    const name = goalName.trim();
    if (!name) { setGoalError('Choose or type a career goal.'); return null; }
    setGoalError('');
    const needsRoadmap = !roadmap
      || goal?.name !== name
      || goal?.level !== level
      || (goal?.targetDate || '') !== targetDate
      || Number(goal?.studyHours) !== Number(studyHours);
    const data = {
      name,
      level,
      targetDate,
      studyHours: Number(studyHours),
      roadmap: needsRoadmap ? null : roadmap,
      certificateTarget: goal?.certificateTarget || 10,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'career_goals', user.uid), data, { merge: true });
      setGoal(data);
      if (needsRoadmap) setRoadmap(null);
      return needsRoadmap;
    } catch (error) {
      setGoalError(error.message || 'Could not save your career goal.');
      return null;
    }
  };

  const generateRoadmap = async () => {
    if (!goalName.trim()) { setGoalError('Set a career goal first.'); return; }
    setRoadmapLoading(true);
    setGoalError('');
    try {
      const response = await fetch('/api/career', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'roadmap',
          uid: user.uid,
          goal: { name: goalName.trim(), level, targetDate, studyHours: Number(studyHours) },
          language: 'English',
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not generate roadmap.');
      setRoadmap(data.roadmap);
      await setDoc(doc(db, 'career_goals', user.uid), {
        name: goalName.trim(),
        level,
        targetDate,
        studyHours: Number(studyHours),
        roadmap: data.roadmap,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    } catch (error) {
      setGoalError(error.message || 'Could not generate roadmap.');
    } finally {
      setRoadmapLoading(false);
    }
  };

  const handleGoalNameChange = (name) => {
    setGoalName(name);
    setRoadmap(name.trim() === goal?.name ? goal?.roadmap || null : null);
  };

  const toggleTopic = async (phaseIndex, topicIndex) => {
    if (!roadmap) return;
    const next = structuredClone(roadmap);
    next.phases[phaseIndex].topics[topicIndex].completed = !next.phases[phaseIndex].topics[topicIndex].completed;
    setRoadmap(next);
    await setDoc(doc(db, 'career_goals', user.uid), { roadmap: next, updatedAt: serverTimestamp() }, { merge: true });
  };

  const roadmapProgress = useMemo(() => {
    if (!roadmap?.phases) return 0;
    const topics = roadmap.phases.flatMap((phase) => phase.topics || []);
    if (!topics.length) return 0;
    return Math.round(topics.filter((topic) => topic.completed).length / topics.length * 100);
  }, [roadmap]);

  const startTest = async (topic = testTopic) => {
    setGoalError('');
    setTestFallback(false);
    setTestLoading(true);
    try {
      const seenSnapshot = await getDocs(query(collection(db, 'career_test_history'), where('studentId', '==', user.uid)));
      const seenQuestions = seenSnapshot.docs.flatMap((item) => item.data().questions || []).map((item) => item.question).filter(Boolean);
      const response = await fetch('/api/career', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mcq',
          uid: user.uid,
          topic,
          goal: goalName.trim() || 'Career growth',
          level,
          language: 'English',
          questionsSeen: seenQuestions,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not generate test.');
      setTestTopic(topic);
      setTestFallback(Boolean(data.fallback));
      setQuestions(data.questions || []);
      setAnswers({});
      setCurrentQuestion(0);
      setSeconds(1200);
      setTestResult(null);
      setTab('test');
      setTestStarted(false);
      setRulesAccepted(false);
    } catch (error) {
      setGoalError(error.message);
    }
    setTestLoading(false);
  };

  const beginFullscreenTest = async () => {
    const started = await examGuard.start();
    if (started.error) { setGoalError(started.error); return; }
    setTestStarted(true);
  };

  const submitTest = async (auto = false, reason = '') => {
    if (!questions.length || testResult) return;
    let correct = 0;
    const weakTopics = new Set();
    const reviewed = questions.map((question, index) => {
      const isCorrect = answers[index] === question.answerIndex;
      if (isCorrect) correct += 1;
      else if (question.topic) weakTopics.add(question.topic);
      return { ...question, selectedIndex: answers[index] ?? null, isCorrect };
    });
    const score = Math.round(correct / questions.length * 100);
    const result = {
      score,
      correct,
      total: questions.length,
      weakTopics: [...weakTopics],
      reviewed,
      violationCount: examGuard.violations.count,
      violations: examGuard.violations.times,
      autoSubmitted: auto,
      reason,
      topic: testTopic,
    };
    setTestResult(result);
    setTestStarted(false);
    await examGuard.stop();
    await addDoc(collection(db, 'career_test_history'), {
      studentId: user.uid,
      topic: testTopic,
      score,
      weakTopics: result.weakTopics,
      questions: reviewed.map((item) => ({ question: item.question })),
      violationCount: result.violationCount,
      violations: result.violations,
      autoSubmitted: auto,
      reason,
      createdAt: serverTimestamp(),
    });
  };
  submitTestRef.current = submitTest;

  const startInterview = () => setInterviewMode(true);

  const totalCertificateTarget = goal?.certificateTarget || 10;

  return (
    <div className="career-page animate-fade-in">
      <div className="career-header">
        <div>
          <h1>Career Growth Suite</h1>
          <p>Plan your skills, practice interviews, and track progress.</p>
        </div>
        <button className="career-primary" onClick={() => setTab('test')}><Play size={16} /> Mock Exam</button>
      </div>

      {goalError && <div className="career-error">{goalError}</div>}

      <div className="career-tabs">
        {[
          ['goal', 'My Goal'],
          ['roadmap', 'AI Roadmap'],
          ['test', 'MCQ Test'],
          ['interview', 'Mock Interview'],
          ['progress', 'Progress'],
        ].map(([key, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'goal' && (
        <div className="career-card">
          <div className="career-section-title"><Target size={20} /> Set my career goal</div>
          <div className="goal-chips">
            {GOALS.map((name) => (
              <button key={name} className={goalName === name ? 'active' : ''} onClick={() => handleGoalNameChange(name)}>{name}</button>
            ))}
          </div>
          <label>Or type your own goal
            <input value={goalName} onChange={(event) => handleGoalNameChange(event.target.value)} placeholder="e.g. DevOps Engineer" />
          </label>
          <div className="career-form-grid">
            <label>Current level
              <select value={level} onChange={(event) => setLevel(event.target.value)}>
                <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
              </select>
            </label>
            <label>Target date
              <input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
            </label>
            <label>Study hours per week
              <input type="number" min="1" max="80" value={studyHours} onChange={(event) => setStudyHours(event.target.value)} />
            </label>
            <label>Certificate target
              <input
                type="number"
                min="1"
                max="100"
                value={goal?.certificateTarget || 10}
                onChange={(event) => setGoal((current) => ({ ...(current || {}), certificateTarget: Number(event.target.value) }))}
              />
            </label>
          </div>
          <button className="career-primary" disabled={roadmapLoading} onClick={async () => {
            const shouldGenerateRoadmap = await saveGoal();
            if (shouldGenerateRoadmap === null) return;
            try {
              await setDoc(doc(db, 'career_goals', user.uid), { certificateTarget: goal?.certificateTarget || 10 }, { merge: true });
            } catch (error) {
              setGoalError(error.message || 'Could not save your certificate target.');
              return;
            }
            if (shouldGenerateRoadmap) {
              setTab('roadmap');
              await generateRoadmap();
            }
          }}>{goalNeedsRoadmap ? 'Save Goal & Generate Roadmap' : 'Save Goal'}</button>
        </div>
      )}

      {tab === 'roadmap' && (
        <div className="career-card">
          <div className="career-section-title">
            <Trophy size={20} /> AI Roadmap
            <button className="career-link" onClick={generateRoadmap} disabled={roadmapLoading}>
              <RefreshCw size={15} /> {roadmapLoading ? 'Generating...' : 'Regenerate roadmap'}
            </button>
          </div>
          {!roadmap ? (
            <div className="career-empty">
              <p>{goalName ? `Build a roadmap for ${goalName}.` : 'Set your goal first.'}</p>
              <button className="career-primary" onClick={generateRoadmap} disabled={roadmapLoading || !goalName}>
                {roadmapLoading ? 'Generating...' : 'Generate Roadmap'}
              </button>
            </div>
          ) : (
            <>
              <div className="roadmap-progress"><span style={{ width: `${roadmapProgress}%` }} /></div>
              <p className="roadmap-progress-label">{roadmapProgress}% complete</p>
              <p className="career-disclaimer">{roadmap.disclaimer || 'AI suggestion, verify before following.'}</p>
              <div className="roadmap-timeline">
                {roadmap.phases.map((phase, phaseIndex) => (
                  <div className="roadmap-phase" key={phase.title}>
                    <div className="phase-dot">{phaseIndex + 1}</div>
                    <div className="phase-content">
                      <h3>{phase.title} <span>{phase.estimatedWeeks || 0} weeks</span></h3>
                      {phase.topics?.map((topic, topicIndex) => (
                        <label className="roadmap-topic" key={topic.title}>
                          <input type="checkbox" checked={!!topic.completed} onChange={() => toggleTopic(phaseIndex, topicIndex)} />
                          <span>{topic.title}</span>
                          <button type="button" onClick={() => startTest(topic.title)}>Take a Test <ChevronRight size={13} /></button>
                        </label>
                      ))}
                      {phase.freeResources?.length > 0 && <p className="phase-resource">Free resources: {phase.freeResources.join(' • ')}</p>}
                      {phase.certificate && <p className="phase-certificate"><Award size={14} /> {phase.certificate}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'test' && (
        <div className="career-card test-card">
          {!testStarted && !testResult && questions.length === 0 && (
            <div className="career-empty">
              <h2>Mock Exam</h2>
              <p>Choose a topic or generate a test for a roadmap topic.</p>
              <input value={testTopic} onChange={(event) => setTestTopic(event.target.value)} placeholder="Topic" />
              <button className="career-primary" onClick={() => startTest(testTopic)} disabled={testLoading}>
                {testLoading ? 'Generating...' : 'Start 10-Question Test'}
              </button>
            </div>
          )}
          {!testStarted && !testResult && questions.length > 0 && (
            <div className="exam-rules">
              <h2>Exam Rules</h2>
              <p>AI generated a fresh set of questions for <strong>{testTopic}</strong>.</p>
              {testFallback && <p className="career-error">Gemini is temporarily unavailable. A built-in question set is active for this test.</p>}
              <div className="exam-topic-refresh">
                <label htmlFor="test-topic">Change test topic</label>
                <input id="test-topic" value={testTopic} onChange={(event) => setTestTopic(event.target.value)} />
                <button className="career-primary" onClick={() => startTest(testTopic)} disabled={testLoading || !testTopic.trim()}>
                  <RefreshCw size={15} /> {testLoading ? 'Generating...' : 'Change Questions'}
                </button>
              </div>
              <ul>
                <li>This runs in full screen.</li>
                <li>Switching tabs, exiting full screen, or window blur is recorded.</li>
                <li>Three violations auto-submit the test.</li>
              </ul>
              <label><input type="checkbox" checked={rulesAccepted} onChange={(event) => setRulesAccepted(event.target.checked)} /> I Agree & Start</label>
              <button className="career-primary" disabled={!rulesAccepted || testLoading} onClick={beginFullscreenTest}>Enter Full Screen & Start</button>
            </div>
          )}
          {testStarted && !testResult && questions[currentQuestion] && (
            <div className="exam-screen">
              {examGuard.warning > 0 && (
                <div className="exam-warning">
                  Warning {examGuard.warning}/3
                  <button onClick={() => document.documentElement.requestFullscreen().catch(() => {})}>Return to full screen</button>
                </div>
              )}
              <div className="exam-top">
                <strong>Question {currentQuestion + 1} / {questions.length}</strong>
                <strong>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</strong>
              </div>
              <div className="exam-progress"><span style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }} /></div>
              <div className="exam-layout">
                <div>
                  <h2>{questions[currentQuestion].question}</h2>
                  <div className="exam-options">
                    {questions[currentQuestion].options.map((option, index) => (
                      <button key={option} className={answers[currentQuestion] === index ? 'active' : ''} onClick={() => setAnswers((current) => ({ ...current, [currentQuestion]: index }))}>
                        <span>{String.fromCharCode(65 + index)}</span>{option}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="question-palette">
                  {questions.map((_, index) => (
                    <button key={index} className={answers[index] != null ? 'answered' : ''} onClick={() => setCurrentQuestion(index)}>{index + 1}</button>
                  ))}
                </div>
              </div>
              <div className="exam-actions">
                <button disabled={currentQuestion === 0} onClick={() => setCurrentQuestion((value) => value - 1)}>Previous</button>
                {currentQuestion < questions.length - 1
                  ? <button className="career-primary" onClick={() => setCurrentQuestion((value) => value + 1)}>Next</button>
                  : <button className="career-primary" onClick={() => submitTest(false)}>Submit</button>}
              </div>
            </div>
          )}
          {testResult && (
            <div className="test-result">
              <h2>{testResult.score}% — {testResult.correct}/{testResult.total}</h2>
              {testResult.autoSubmitted && <p className="career-error">{testResult.reason || 'Auto-submitted due to violations'} · Violations: {testResult.violationCount}</p>}
              {testResult.weakTopics.length > 0 && <p>Weak topics: {testResult.weakTopics.join(', ')}</p>}
              {testResult.score < 60 && (
                <button className="career-primary" onClick={() => startTest(testResult.topic)} disabled={testLoading}>
                  <RefreshCw size={15} /> {testLoading ? 'Generating...' : 'Retest with new questions'}
                </button>
              )}
              <div className="answer-review">
                {testResult.reviewed.map((item, index) => (
                  <div key={index} className={item.isCorrect ? 'correct' : 'incorrect'}>
                    <strong>{index + 1}. {item.question}</strong>
                    <p>Correct answer: {item.options[item.answerIndex]}</p>
                    <p>{item.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'interview' && (
        <div className="career-card">
          {!interviewMode ? (
            <div className="career-empty">
              <Mic size={32} color="#E91E63" />
              <h2>AI Voice Interview</h2>
              <p>Practice in English, Telugu or Hindi using your goal and progress.</p>
              <button className="career-primary" onClick={startInterview}>Start Interview</button>
            </div>
          ) : (
            <InterviewPanel goal={goal || { name: goalName || 'Career growth', level }} roadmap={roadmap} user={user} onClose={() => setInterviewMode(false)} />
          )}
        </div>
      )}

      {tab === 'progress' && (
        <div className="progress-grid">
          <div className="career-card stat-card"><Target size={20} /><span>Goal</span><strong>{goalName || 'Not set'}</strong></div>
          <div className="career-card stat-card"><CheckCircle size={20} /><span>Roadmap</span><strong>{roadmapProgress}%</strong></div>
          <div className="career-card stat-card"><Award size={20} /><span>Certificates</span><strong>{goal?.certificateCount || 0}/{totalCertificateTarget}</strong></div>
          <div className="career-card stat-card"><Trophy size={20} /><span>Best Test</span><strong>{history.length ? `${Math.max(...history.map((item) => item.score))}%` : 'N/A'}</strong></div>
          <div className="career-card stat-card"><BarChart2 size={20} /><span>Average Test</span><strong>{history.length ? `${Math.round(history.reduce((sum, item) => sum + Number(item.score || 0), 0) / history.length)}%` : 'N/A'}</strong></div>
          {history.length > 0 && (
            <div className="career-card" style={{ gridColumn: '1/-1' }}>
              <h3 style={{ marginBottom: '0.75rem' }}>Test Progress</h3>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120 }}>
                {history.slice(0, 10).reverse().map((item, index) => (
                  <div key={item.id || index} title={`${item.topic}: ${item.score}%`} style={{ flex: 1, minWidth: 18, height: `${Math.max(8, Number(item.score || 0))}%`, maxWidth: 44, background: 'linear-gradient(180deg,#E91E63,#FF5C8D)', borderRadius: '8px 8px 3px 3px' }} />
                ))}
              </div>
            </div>
          )}
          <div className="career-card progress-motivational"><h3>Keep going!</h3><p>{roadmapProgress >= 50 ? 'You are halfway through your plan. Consistent practice wins.' : 'Complete one small roadmap topic today.'}</p></div>
        </div>
      )}
    </div>
  );
}
