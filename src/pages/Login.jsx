import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { applyActionCode } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useAuth } from '../auth/AuthContext';
import { auth, db } from '../firebase';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faBookOpen,
  faChartLine,
  faCheck,
  faGraduationCap,
  faHouse,
  faLocationDot,
  faStar,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import {
  GraduationCap,
  UserRound,
  UsersRound,
  ShieldCheck,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ChevronRight,
  LoaderCircle,
} from 'lucide-react';
import './Login.css';

// Uses same-origin /api routes (served by Vite middleware in dev/preview and Vercel Functions in production).
const BACKEND = '';

export default function Login() {
  const navigate = useNavigate();
  const { login, completeFirstLoginOtp, signup, resetPassword, logRegistrationAttempt } = useAuth();

  const [isLoginMode, setIsLoginMode] = useState(true);
  const [role, setRole] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Signup fields
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('CSE');
  const [rollNo, setRollNo] = useState('');
  const [year, setYear] = useState('1');
  const [secretCode, setSecretCode] = useState('');

  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Account created screen (guides user to first-time login OTP)
  const [signupDoneEmail, setSignupDoneEmail] = useState('');

  // First-time login OTP verification state
  const [otpPending, setOtpPending] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [otpPassword, setOtpPassword] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [otpExpiresAt, setOtpExpiresAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);
  const [otpStatusMsg, setOtpStatusMsg] = useState('');
  const [previewInfo, setPreviewInfo] = useState(null);

  // Post-verification success screen (legacy Firebase link fallback)
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);

  // Successfully logged in screen (after OTP verified or normal login)
  const [loginSuccessRole, setLoginSuccessRole] = useState('');

  // OTP verified screen: requires an explicit login action before dashboard access
  const [otpVerifiedLogin, setOtpVerifiedLogin] = useState(null);

  const handleRoleChange = (r) => {
    setRole(r);
    setError('');
    setInfoMsg('');
  };

  const toggleMode = () => {
    setIsLoginMode((v) => !v);
    setError('');
    setInfoMsg('');
    setPassword('');
  };

  // ── FIREBASE OOB CODE HANDLING (if an old verification link is opened) ─────
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const oobCode = params.get('oobCode');

    if (mode === 'verifyEmail' && oobCode) {
      setLoading(true);
      applyActionCode(auth, oobCode)
        .then(() => {
          setVerifiedSuccess(true);
        })
        .catch(() => {
          setError('Verification link is invalid or has expired.');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, []);

  // ── OTP COUNTDOWN TIMERS ──────────────────────────────────────────────────
  useEffect(() => {
    if (!otpPending) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((otpExpiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      setResendCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpPending, otpExpiresAt]);

  // ── REQUEST LOGIN OTP ─────────────────────────────────────────────────────
  const requestFirstLoginOtp = async (targetEmail) => {
    const res = await fetch(`${BACKEND}/api/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: targetEmail, purpose: 'login' }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to generate OTP email.');
    }
    setOtpToken(data.otpToken);
    setOtpExpiresAt(data.expiresAt);
    setSecondsLeft(data.expiresInSeconds || 300);
    setResendCooldown(30);
    setPreviewInfo(
      data.isTestMail
        ? { previewUrl: data.previewUrl || null, devOtp: data.devOtp || null }
        : null
    );
    return data;
  };

  // ── SUBMIT LOGIN OR SIGNUP ────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return setError('Please enter a valid email address.');
    }

    setLoading(true);

    // LOGIN
    if (isLoginMode) {
      const result = await login(role, trimmedEmail, password);

      if (result.success) {
        setLoading(false);
        setLoginSuccessRole(result.role);
        setTimeout(() => navigate(`/${result.role}`), 1500);
        return;
      }

      if (result.requireFirstLoginOtp) {
        try {
          const otpData = await requestFirstLoginOtp(result.email);
          setOtpEmail(result.email);
          setOtpPassword(password);
          setOtpInput('');
          setOtpStatusMsg(
            otpData.isTestMail
              ? 'success:OTP generated in Test Mode (add SMTP_USER & SMTP_PASS in .env to send to real Gmail).'
              : `success:A 6-digit OTP has been sent to ${result.email}. Check your Inbox or Spam folder.`
          );
          setOtpPending(true);
        } catch (err) {
          setError(
            err.message ||
              'First-time login requires email OTP, but the mail service failed to respond.'
          );
        }
        setLoading(false);
        return;
      }

      setLoading(false);
      setError(result.error || 'Login failed.');
      return;
    }

    // SIGNUP validations
    if (!name.trim()) {
      setLoading(false);
      return setError('Full name is required.');
    }
    if (!secretCode.trim()) {
      setLoading(false);
      return setError('Access key is required.');
    }
    // Duplicate email check
    try {
      const snap = await getDocs(query(collection(db, 'users'), where('email', '==', trimmedEmail)));
      if (!snap.empty) {
        setLoading(false);
        return setError('This email is already registered.');
      }
    } catch (err) {
      console.warn('Email uniqueness check skipped:', err.message);
    }

    // Duplicate roll number check (students)
    if (role === 'student' && rollNo.trim()) {
      try {
        const snap = await getDocs(query(collection(db, 'users'), where('rollNo', '==', rollNo.trim())));
        if (!snap.empty) {
          setLoading(false);
          return setError('This Roll Number is already registered.');
        }
      } catch (err) {
        console.warn('Roll number uniqueness check skipped:', err.message);
      }
    }

    // Validate secret code on backend
    try {
      const res = await fetch(`${BACKEND}/api/validate-secret`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, secretCode }),
      });
      await res.json();

      if (!res.ok) {
        logRegistrationAttempt?.({
          name,
          email: trimmedEmail,
          role,
          branch: department,
          year,
          rollNo,
          status: 'Invalid Access Key',
        });
        setLoading(false);
        return setError('Invalid access key.');
      }
    } catch {
      setLoading(false);
      return setError('Cannot reach API server. Please try again or restart the dev server.');
    }

    // Create Firebase account
    const profileData = {
      name: name.trim(),
      department,
      rollNo: rollNo.trim(),
      year,
      semester: '1',
      designation: '',
    };
    const signupPassword = password || `${crypto.randomUUID().replaceAll('-', '')}!Aa1`;
    setPassword(signupPassword);
    const result = await signup(role, trimmedEmail, signupPassword, profileData);
    setLoading(false);

    if (result.success) {
      logRegistrationAttempt?.({
        name: name.trim(),
        email: trimmedEmail,
        role,
        branch: department,
        year,
        rollNo: rollNo.trim(),
        status: 'Registered - Pending First Login OTP',
      });
      setSignupDoneEmail(trimmedEmail);
    } else {
      logRegistrationAttempt?.({
        name: name.trim(),
        email: trimmedEmail,
        role,
        branch: department,
        year,
        rollNo: rollNo.trim(),
        status: 'Signup Failed',
      });
      setError(result.error || 'Signup failed.');
    }
  };

  // ── VERIFY FIRST-TIME LOGIN OTP ───────────────────────────────────────────
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setOtpStatusMsg('');

    const code = otpInput.trim();
    if (!/^\d{6}$/.test(code)) {
      return setOtpStatusMsg('error:Please enter the 6-digit OTP sent to your email.');
    }

    setLoading(true);
    try {
      const res = await fetch(`${BACKEND}/api/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: otpEmail,
          otp: code,
          otpToken,
          expiresAt: otpExpiresAt,
          purpose: 'login',
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setLoading(false);
        return setOtpStatusMsg(`error:${data.error || 'Invalid OTP. Please try again.'}`);
      }

      const completeRes = await completeFirstLoginOtp(otpEmail, otpPassword);
      setLoading(false);

      if (completeRes.success) {
        setOtpPending(false);
        setOtpVerifiedLogin({
          email: otpEmail,
          password: otpPassword,
          role: completeRes.role,
        });
      } else {
        setOtpStatusMsg(`error:${completeRes.error || 'Could not complete login.'}`);
      }
    } catch {
      setLoading(false);
      setOtpStatusMsg('error:Cannot reach server to verify OTP.');
    }
  };

  // ── RESEND LOGIN OTP ──────────────────────────────────────────────────────
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resendLoading) return;
    setResendLoading(true);
    setOtpStatusMsg('');
    try {
      const otpData = await requestFirstLoginOtp(otpEmail);
      setOtpInput('');
      setOtpStatusMsg(
        otpData.isTestMail
          ? 'success:New OTP generated in Test Mode (add SMTP_USER & SMTP_PASS in .env for real Gmail).'
          : `success:A new 6-digit OTP has been sent to ${otpEmail}.`
      );
    } catch (err) {
      setOtpStatusMsg(`error:${err.message || 'Failed to resend OTP.'}`);
    }
    setResendLoading(false);
  };

  const handleSendOtpAfterSignup = async () => {
    setLoading(true);
    setError('');
    try {
      const otpData = await requestFirstLoginOtp(signupDoneEmail);
      setOtpEmail(signupDoneEmail);
      setOtpPassword(password);
      setOtpInput('');
      setOtpStatusMsg(
        otpData.isTestMail
          ? 'success:OTP generated in Test Mode.'
          : `success:A 6-digit OTP has been sent to ${signupDoneEmail}.`
      );
      setSignupDoneEmail('');
      setOtpPending(true);
    } catch (err) {
      setError(err.message || 'Failed to send the first-time login OTP.');
    }
    setLoading(false);
  };

  const handleLoginAfterOtp = async () => {
    if (!otpVerifiedLogin) return;

    setLoading(true);
    setError('');
    const result = await login(
      otpVerifiedLogin.role,
      otpVerifiedLogin.email,
      otpVerifiedLogin.password
    );
    setLoading(false);

    if (result.success) {
      setOtpVerifiedLogin(null);
      setLoginSuccessRole(result.role);
      setTimeout(() => navigate(`/${result.role}`), 1500);
    } else {
      setError(result.error || 'Login failed. Please try again.');
    }
  };

  // ── FORGOT PASSWORD ───────────────────────────────────────────────────────
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return setError('Enter your email address above first to reset your password.');
    }
    setLoading(true);
    const res = await resetPassword(trimmedEmail);
    setLoading(false);
    if (res.success) {
      setInfoMsg(`Password reset email sent to ${trimmedEmail}. Check your inbox.`);
    } else {
      setError(res.error || 'Could not send reset email.');
    }
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  // ─────────────────────────────────────────────────────────────────────────
  // SUCCESSFULLY LOGGED IN SCREEN
  // ─────────────────────────────────────────────────────────────────────────
  if (loginSuccessRole) {
    return (
        <div className="login-success-page">
          <svg className="success-wave success-wave-top" viewBox="0 0 560 260" aria-hidden="true">
            <path d="M0 0h560C455 38 430 89 340 105S199 94 124 162 47 222 0 260Z" fill="#ff80ab" opacity=".23" />
            <path d="M0 0h390C323 44 311 86 230 104S109 121 0 221Z" fill="#ff0a85" opacity=".22" />
            <path d="M0 0h283C238 33 225 66 158 85S58 100 0 143Z" fill="#fff" opacity=".52" />
          </svg>
          <svg className="success-wave success-wave-bottom" viewBox="0 0 600 280" aria-hidden="true">
            <path d="M600 280H0c122-25 145-86 237-101s145 18 232-38 76-95 131-141Z" fill="#ff80ab" opacity=".2" />
            <path d="M600 280H205c88-29 129-73 205-78s127 14 190-35Z" fill="#ff0a85" opacity=".2" />
            <path d="M600 280H365c72-32 119-52 235-52Z" fill="#fff" opacity=".55" />
          </svg>
          <div className="success-dot-grid success-dot-grid-top" aria-hidden="true" />
          <div className="success-dot-grid success-dot-grid-bottom" aria-hidden="true" />
          <svg className="success-leaves success-leaves-left" viewBox="0 0 120 190" aria-hidden="true">
            <path d="M8 184C48 145 33 83 92 20" fill="none" stroke="#f72585" strokeWidth="3" strokeLinecap="round" />
            <path d="M35 145C8 143 7 125 10 112c19 3 28 13 25 33ZM47 122c-4-23 11-31 25-35 5 18-3 31-25 35ZM57 92C34 87 31 69 34 56c18 4 28 17 23 36ZM72 67c-2-22 12-29 27-32 4 18-5 29-27 32ZM83 40C64 32 65 16 70 5c16 8 21 20 13 35Z" fill="#f72585" opacity=".5" />
          </svg>
          <svg className="success-leaves success-leaves-right" viewBox="0 0 120 190" aria-hidden="true">
            <path d="M112 184C72 145 87 83 28 20" fill="none" stroke="#f72585" strokeWidth="3" strokeLinecap="round" />
            <path d="M85 145c27-2 28-20 25-33-19 3-28 13-25 33ZM73 122c4-23-11-31-25-35-5 18 3 31 25 35ZM63 92c23-5 26-23 23-36-18 4-28 17-23 36ZM48 67c2-22-12-29-27-32-4 18 5 29 27 32ZM37 40c19-8 18-24 13-35-16 8-21 20-13 35Z" fill="#f72585" opacity=".46" />
          </svg>

          <div className="success-photo-column">
            <div className="success-photo-wrap">
              <div className="success-photo-back" aria-hidden="true" />
              <img className="success-campus-photo" src="/gitamw-campus.jpg" alt="GITAMW college campus" />
              <div className="success-campus-label"><FontAwesomeIcon icon={faLocationDot} /> GITAMW</div>
              <div className="success-float-icon success-float-cap" aria-hidden="true"><FontAwesomeIcon icon={faGraduationCap} /></div>
            </div>
          </div>

          <div className="success-content-column">
            <div className="success-float-icon success-float-book" aria-hidden="true"><FontAwesomeIcon icon={faBookOpen} /></div>
            <div className="success-float-icon success-float-users" aria-hidden="true"><FontAwesomeIcon icon={faUsers} /></div>
            <div className="success-float-icon success-float-chart" aria-hidden="true"><FontAwesomeIcon icon={faChartLine} /></div>
            <section className="success-glass-card" aria-labelledby="login-success-title">
              <div className="success-check-badge" aria-hidden="true">
                <FontAwesomeIcon className="success-sparkle success-sparkle-left" icon={faStar} />
                <FontAwesomeIcon className="success-sparkle success-sparkle-right" icon={faStar} />
                <span className="success-check-inner"><FontAwesomeIcon icon={faCheck} /></span>
              </div>
              <div className="success-card-content">
                <h1 id="login-success-title">Successfully Logged In!</h1>
                <div className="success-divider" aria-hidden="true"><span /><FontAwesomeIcon icon={faStar} /><span /></div>
                <p>
                  OTP verified and login successful. Redirecting to your{' '}
                  <strong>{loginSuccessRole}</strong> dashboard...
                </p>
                <button
                  type="button"
                  className="success-dashboard-button"
                  onClick={() => navigate(`/${loginSuccessRole}`)}
                >
                  <FontAwesomeIcon icon={faHouse} />
                  <span>Go to Dashboard</span>
                  <FontAwesomeIcon icon={faArrowRight} />
                </button>
              </div>
            </section>
          </div>
      </div>
    );
  }

  // OTP VERIFIED: the user chooses when to enter the dashboard
  if (otpVerifiedLogin) {
    return (
      <div className="login-page">
        <div className="login-left" style={{ padding: 0, backgroundColor: '#fff' }}>
          <img
            src="/login-banner.jpg.png"
            alt="GITMW Campus"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
        <div className="login-right">
          <div className="login-card animate-fade-in" style={{ textAlign: 'center' }}>
            <div
              className="verify-icon-wrap"
              style={{
                margin: '0 auto 1.5rem',
                width: 80,
                height: 80,
                background: '#e8f5e9',
                color: '#2e7d32',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.5rem',
                fontWeight: 800,
              }}
            >
              ✓
            </div>
            <h2 style={{ color: '#2e7d32', marginBottom: '0.75rem' }}>OTP Verified!</h2>
            <p style={{ fontSize: '1rem', color: '#555', marginBottom: '1.75rem' }}>
              Your first-time login verification is complete.
              <br />
              Click below to login to your <strong>{otpVerifiedLogin.role}</strong> dashboard.
            </p>

            {error && <div className="error-msg">{error}</div>}

            <button
              type="button"
              className="btn-primary w-full login-submit"
              onClick={handleLoginAfterOtp}
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login to Dashboard →'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // FIRST-TIME LOGIN OTP SCREEN
  // ─────────────────────────────────────────────────────────────────────────
  if (otpPending) {
    const expired = secondsLeft <= 0;
    const urgent = secondsLeft > 0 && secondsLeft <= 30;

    return (
      <div className="login-page">
        <div className="login-left" style={{ padding: 0, backgroundColor: '#fff' }}>
          <img
            src="/login-banner.jpg.png"
            alt="GITMW Campus"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
        <div className="login-right">
          <div className="login-card animate-fade-in verify-card" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="verify-icon-wrap">
              <div className="verify-icon">🔐</div>
            </div>

            <h2 className="verify-title">First-Time Login OTP</h2>
            <p className="verify-subtitle">Enter the 6-digit code sent to:</p>
            <div className="verify-email-badge">{otpEmail}</div>

            {/* Countdown */}
            <div className="countdown-wrap">
              <div className={`countdown-circle ${expired ? 'expired' : urgent ? 'urgent' : ''}`}>
                <span className="countdown-num">{formatTimer(secondsLeft)}</span>
                <span className="countdown-label">{expired ? 'Expired' : 'Valid'}</span>
              </div>
              <p className={`countdown-msg ${expired ? 'expired-msg' : ''}`}>
                {expired
                  ? 'OTP expired. Click "Resend OTP" to get a fresh code.'
                  : 'Verify this one-time code to activate your first login.'}
              </p>
            </div>

            {/* Ethereal / Dev Preview notice when real SMTP isn't configured */}
            {previewInfo && (
              <div className="verify-warning">
                <strong>Real Gmail SMTP is not configured in <code>.env</code> yet.</strong>
                <br />
                Add <code>SMTP_USER</code> and a Gmail App Password as <code>SMTP_PASS</code> in{' '}
                <code>.env</code> to deliver OTPs to real email inboxes.
                <br />
                {previewInfo.devOtp && (
                  <span>
                    Test OTP: <code>{previewInfo.devOtp}</code>
                    <br />
                  </span>
                )}
                {previewInfo.previewUrl && (
                  <a href={previewInfo.previewUrl} target="_blank" rel="noreferrer" style={{ color: '#92400e', textDecoration: 'underline' }}>
                    Open Ethereal test email preview
                  </a>
                )}
              </div>
            )}

            {otpStatusMsg.startsWith('success:') && (
              <div className="verify-resend-msg success">✅ {otpStatusMsg.replace('success:', '')}</div>
            )}
            {otpStatusMsg.startsWith('error:') && (
              <div className="verify-resend-msg error">❌ {otpStatusMsg.replace('error:', '')}</div>
            )}

            <form onSubmit={handleVerifyOtp} className="auth-form">
              <div className="form-group">
                <input
                  className="clean-input otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="••••••"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  autoFocus
                  required
                />
              </div>

              <button type="submit" className="btn-primary w-full login-submit" disabled={loading || expired}>
                {loading ? 'Verifying...' : 'Verify & Login →'}
              </button>
            </form>

            <button
              type="button"
              className="btn-resend"
              onClick={handleResendOtp}
              disabled={resendLoading || resendCooldown > 0}
              style={{ marginTop: '0.75rem' }}
            >
              {resendLoading
                ? 'Sending...'
                : resendCooldown > 0
                  ? `Resend OTP in ${resendCooldown}s`
                  : '🔁 Resend OTP'}
            </button>

            <button
              type="button"
              className="btn-goto-login"
              onClick={() => {
                setOtpPending(false);
                setOtpInput('');
                setOtpStatusMsg('');
                setPreviewInfo(null);
              }}
            >
              ← Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SIGNUP COMPLETE SCREEN (Directs user to first-time login for OTP)
  // ─────────────────────────────────────────────────────────────────────────
  if (signupDoneEmail) {
    return (
      <div className="login-page">
        <div className="login-left" style={{ padding: 0, backgroundColor: '#fff' }}>
          <img
            src="/login-banner.jpg.png"
            alt="GITMW Campus"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
        <div className="login-right">
          <div className="login-card animate-fade-in verify-card">
            <div className="verify-icon-wrap">
              <div className="verify-icon">🎉</div>
            </div>
            <h2 className="verify-title">Account Created!</h2>
            <p className="verify-subtitle">Your account is ready for:</p>
            <div className="verify-email-badge">{signupDoneEmail}</div>

            <div className="verify-steps" style={{ marginTop: '1rem' }}>
              <div className="verify-step">
                <span className="step-num">1</span>
                <span>Click <strong>Send OTP & Continue</strong> below.</span>
              </div>
              <div className="verify-step">
                <span className="step-num">2</span>
                <span>Enter the <strong>6-digit OTP</strong> sent to your email.</span>
              </div>
              <div className="verify-step">
                <span className="step-num">3</span>
                <span>Enter the OTP once to verify and access your dashboard.</span>
              </div>
            </div>

            {error && <div className="error-msg">{error}</div>}

            <button
              type="button"
              className="btn-primary w-full login-submit"
              onClick={handleSendOtpAfterSignup}
              disabled={loading}
            >
              {loading ? 'Sending OTP...' : 'Send OTP & Continue →'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SUCCESSFUL VERIFICATION (Legacy Firebase Link Clicked)
  // ─────────────────────────────────────────────────────────────────────────
  if (verifiedSuccess) {
    return (
      <div className="login-page">
        <div className="login-left" style={{ padding: 0, backgroundColor: '#fff' }}>
          <img
            src="/login-banner.jpg.png"
            alt="GITMW Campus"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
        <div className="login-right">
          <div className="login-card animate-fade-in" style={{ textAlign: 'center' }}>
            <div
              className="verify-icon-wrap"
              style={{
                margin: '0 auto 1.5rem',
                width: 80,
                height: 80,
                background: '#e8f5e9',
                color: '#4caf50',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.5rem',
              }}
            >
              ✓
            </div>
            <h2 style={{ color: '#2e7d32', marginBottom: '1rem' }}>Email Verified!</h2>
            <p style={{ fontSize: '1.1rem', color: '#555', marginBottom: '2rem' }}>
              Email verified successfully. You can now log in.
            </p>
            <button
              className="btn-primary w-full"
              onClick={() => {
                setVerifiedSuccess(false);
                window.history.replaceState({}, '', '/login');
              }}
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MAIN LOGIN / SIGNUP FORM
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="login-page login-redesign">
      <div className="login-decoration login-decoration-top" aria-hidden="true" />
      <div className="login-decoration login-decoration-bottom" aria-hidden="true" />
      <div className="login-petal petal-one" aria-hidden="true" />
      <div className="login-petal petal-two" aria-hidden="true" />

      <div className="login-left">
        <div className="login-brand">
          <GraduationCap size={48} strokeWidth={2.3} />
          <span>GITMW</span>
        </div>
        <div className="login-heading">
          <span>Welcome to</span>
          <strong>GITMW</strong>
          <span>Digital Campus</span>
          <i />
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="login-card-blobs" aria-hidden="true" />
          <div className="login-card-header">
            <div className="login-wreath" aria-hidden="true">
              <svg viewBox="0 0 118 68">
                <path d="M31 56C16 48 10 34 15 18M87 56C102 48 108 34 103 18" />
                <path d="M17 23c8 0 12-5 13-12M21 36c9 0 14-5 17-13M27 47c8 1 13-3 17-10M101 23c-8 0-12-5-13-12M97 36c-9 0-14-5-17-13M91 47c-8 1-13-3-17-10" />
              </svg>
              <GraduationCap size={42} strokeWidth={2.2} />
            </div>
            <h2>{isLoginMode ? 'Welcome Back!' : 'Join GITMW'}</h2>
            <p>{isLoginMode ? 'Login to your Digital Campus' : 'Create your Digital Campus account'}</p>
          </div>

          {/* Role Selector */}
          <div className="role-selector">
            {['student', 'faculty', 'admin'].map((r) => (
              <button
                key={r}
                type="button"
                className={`role-btn ${role === r ? 'active' : ''}`}
                onClick={() => handleRoleChange(r)}
              >
                {r === 'student' && <UserRound size={19} />}
                {r === 'faculty' && <UsersRound size={19} />}
                {r === 'admin' && <ShieldCheck size={19} />}
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {/* Full Name */}
            {!isLoginMode && (
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  className="clean-input"
                  type="text"
                  placeholder="Enter your full name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            {/* Email */}
            <div className="form-group">
              <div className="input-pill">
                <Mail className="input-icon" size={20} />
                <input
                  className="clean-input"
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Email Address"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Login access key */}
            {isLoginMode && (
              <div className="form-group">
                <div className="input-pill password-wrapper">
                  <LockKeyhole className="input-icon" size={20} />
                  <input
                    className="clean-input"
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
            )}

            {/* Branch — student & faculty signup */}
            {!isLoginMode && (role === 'student' || role === 'faculty') && (
              <div className="form-group">
                <label>Branch *</label>
                <select className="clean-input" value={department} onChange={(e) => setDepartment(e.target.value)} required>
                  <option value="CSE">CSE</option>
                  <option value="ECE">ECE</option>
                  <option value="EEE">EEE</option>
                  <option value="AI&ML">CSE (AI&ML)</option>
                  <option value="H&S">H&S</option>
                </select>
              </div>
            )}

            {/* Roll No + Year — student signup */}
            {!isLoginMode && role === 'student' && (
              <div className="form-row-2">
                <div className="form-group">
                  <label>Roll Number *</label>
                  <input
                    className="clean-input"
                    type="text"
                    placeholder="e.g. 21CSE045"
                    required
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Year *</label>
                  <select className="clean-input" value={year} onChange={(e) => setYear(e.target.value)} required>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                </div>
              </div>
            )}

            {/* Access Key */}
            {!isLoginMode && (
              <div className="form-group">
                <label>🔐 {role.charAt(0).toUpperCase() + role.slice(1)} access key *</label>
                <input
                  className="clean-input"
                  type="password"
                  placeholder={`Enter ${role} access key`}
                  value={secretCode}
                  onChange={(e) => setSecretCode(e.target.value)}
                  required
                />
              </div>
            )}

            {/* Error / Info */}
            {error && <div className="error-msg">{error}</div>}
            {infoMsg && <div className="verify-resend-msg success">{infoMsg}</div>}

            {/* Login options */}
            {isLoginMode && (
              <div className="form-options">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="remember"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="forgot-link"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button type="submit" className="btn-primary w-full login-submit" disabled={loading}>
              {loading ? (
                <>
                  <LoaderCircle className="login-spinner" size={20} />
                  {isLoginMode ? 'Signing in...' : 'Creating Account...'}
                </>
              ) : (
                <>
                  {isLoginMode ? 'Login' : 'Sign Up'}
                  <ChevronRight size={20} />
                </>
              )}
            </button>

            <div className="auth-toggle">
              {isLoginMode ? (
                <p>
                  Don&apos;t have an account?{' '}
                  <span onClick={toggleMode} className="toggle-link">
                    Sign Up
                  </span>
                </p>
              ) : (
                <p>
                  Already have an account?{' '}
                  <span onClick={toggleMode} className="toggle-link">
                    Login
                  </span>
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
