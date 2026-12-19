import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, confirm, resend, isConfigured } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', code: '' });
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const from = location.state?.from || '/dashboard';

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(''); setMessage('');
    if (!isConfigured) return setError('AWS is not configured yet. Please add your Cognito details to .env.local (see README).');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    setLoading(true);
    try {
      const res = await register({ name: form.name, email: form.email, password: form.password });
      if (res.nextStep?.signUpStep === 'CONFIRM_SIGN_UP') {
        setNeedsConfirm(true);
        setMessage('We sent a confirmation code to your email. Enter it below to finish setting up your account.');
      } else {
        setMessage('Account created. You can now log in.');
        navigate('/login');
      }
    } catch (err) {
      setError(err.message || 'Could not create your account.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError(''); setMessage('');
    setLoading(true);
    try {
      await confirm({ email: form.email, code: form.code });
      setMessage('Email confirmed! Signing you in...');
      await login({ email: form.email, password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Could not confirm your email.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setMessage('');
    if (!isConfigured) return setError('AWS is not configured yet. Please add your Cognito details to .env.local (see README).');
    setLoading(true);
    try {
      const res = await login({ email: form.email, password: form.password });
      if (res.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
        setNeedsConfirm(true);
        setMessage('Please confirm your email first. Enter the code we sent you.');
        return;
      }
      navigate(from, { replace: true });
    } catch (err) {
      if (err.name === 'UserNotConfirmedException') {
        setNeedsConfirm(true);
        setMessage('Your email is not confirmed yet. Enter the code we sent you.');
      } else {
        setError(err.message || 'Could not log you in. Please check your details.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(''); setMessage('');
    try {
      await resend(form.email);
      setMessage('A new code was sent to your email.');
    } catch (err) {
      setError(err.message || 'Could not resend the code.');
    }
  };

  return (
    <div className="auth-page">
      <div className="container">
        <div className="auth-shell">
          <div className="auth-aside">
            <p className="eyebrow">Welcome</p>
            <h2 className="section-title">The easiest way to plan a <span className="accent">Secret Santa</span></h2>
            <p className="section-lead">Bring your favourite people together, no matter which city they're in.</p>
            <div className="auth-perks">
              <div className="auth-perk">
                <div className="auth-perk-icon">🎁</div>
                <div>
                  <h4>Private by design</h4>
                  <p>Wishlists and assignments stay between the right people.</p>
                </div>
              </div>
              <div className="auth-perk">
                <div className="auth-perk-icon">✨</div>
                <div>
                  <h4>Fair matching</h4>
                  <p>Set your rules and let the draw handle the rest.</p>
                </div>
              </div>
              <div className="auth-perk">
                <div className="auth-perk-icon">🌍</div>
                <div>
                  <h4>Made for distance</h4>
                  <p>Perfect for families and friends across different cities.</p>
                </div>
              </div>
            </div>
            <svg className="auth-aside-illo" viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <ellipse cx="160" cy="160" rx="130" ry="14" fill="#F0E6DD" />
              <g>
                <rect x="110" y="80" width="100" height="75" rx="8" fill="#D85A5A" />
                <rect x="152" y="80" width="16" height="75" fill="#E8C06A" />
                <rect x="110" y="108" width="100" height="14" fill="#E8C06A" />
                <path d="M160 80 C148 58 122 54 114 68 C108 78 116 90 134 90 C148 90 156 86 160 80Z" fill="#E8C06A" />
                <path d="M160 80 C172 58 198 54 206 68 C212 78 204 90 186 90 C172 90 164 86 160 80Z" fill="#F0D080" />
                <circle cx="160" cy="82" r="5" fill="#C8912E" />
              </g>
              <g opacity="0.9">
                <rect x="48" y="110" width="70" height="48" rx="6" fill="#2E6B4A" />
                <rect x="78" y="110" width="10" height="48" fill="#E8C06A" />
                <rect x="48" y="128" width="70" height="9" fill="#E8C06A" />
                <path d="M83 110 C76 96 62 94 58 102 C55 108 60 114 70 114 C78 114 81 112 83 110Z" fill="#D4A24A" />
                <path d="M83 110 C90 96 104 94 108 102 C111 108 106 114 96 114 C88 114 85 112 83 110Z" fill="#E8C06A" />
              </g>
              <g opacity="0.9">
                <rect x="202" y="118" width="62" height="42" rx="6" fill="#EBC96A" />
                <rect x="228" y="118" width="9" height="42" fill="#C44B4B" />
                <rect x="202" y="134" width="62" height="8" fill="#C44B4B" />
              </g>
              <g fill="#D4A24A">
                <path d="M260 45 L263 52 L270 52 L264 57 L266 64 L260 59 L254 64 L256 57 L250 52 L257 52 Z" />
                <circle cx="60" cy="55" r="3" />
                <circle cx="280" cy="90" r="2.5" fill="#D85A5A" />
                <circle cx="40" cy="95" r="2" fill="#2E6B4A" />
              </g>
            </svg>
          </div>

          <div className="auth-card">
            {needsConfirm ? (
              <>
                <h1>Confirm your email</h1>
                <p className="auth-sub">Enter the 6-digit code we sent to <strong>{form.email || 'your email'}</strong>.</p>
                {error && <div className="form-error">{error}</div>}
                {message && <div className="form-success">{message}</div>}
                <form onSubmit={handleConfirm}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="code">Confirmation code</label>
                    <input className="input" id="code" name="code" value={form.code} onChange={onChange} placeholder="Enter code" required />
                  </div>
                  <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
                    {loading ? 'Confirming...' : 'Confirm and continue'}
                  </button>
                </form>
                <p className="auth-alt">
                  Didn't get a code? <button type="button" className="link-btn" onClick={handleResend}>Resend it</button>
                </p>
                <p className="auth-alt" style={{ marginTop: 10 }}>
                  <button type="button" className="link-btn" onClick={() => { setNeedsConfirm(false); setError(''); setMessage(''); }}>Back</button>
                </p>
              </>
            ) : isLogin ? (
              <>
                <h1>Welcome back</h1>
                <p className="auth-sub">Log in to manage your groups, wishlists, and Secret Santa draw.</p>
                {error && <div className="form-error">{error}</div>}
                {message && <div className="form-success">{message}</div>}
                <form onSubmit={handleLogin}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="email">Email address</label>
                    <input className="input" id="email" name="email" type="email" value={form.email} onChange={onChange} placeholder="you@example.com" required autoComplete="email" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="password">Password</label>
                    <input className="input" id="password" name="password" type="password" value={form.password} onChange={onChange} placeholder="Your password" required autoComplete="current-password" />
                  </div>
                  <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
                    {loading ? 'Logging in...' : 'Log in'}
                  </button>
                </form>
                <p className="auth-alt">
                  New here? <Link to="/register">Create an account</Link>
                </p>
              </>
            ) : (
              <>
                <h1>Create your account</h1>
                <p className="auth-sub">It only takes a moment. Then you can create a group and invite your people.</p>
                {error && <div className="form-error">{error}</div>}
                {message && <div className="form-success">{message}</div>}
                <form onSubmit={handleRegister}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="name">Your name</label>
                    <input className="input" id="name" name="name" value={form.name} onChange={onChange} placeholder="How should we call you?" required autoComplete="name" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="email">Email address</label>
                    <input className="input" id="email" name="email" type="email" value={form.email} onChange={onChange} placeholder="you@example.com" required autoComplete="email" />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="password">Password</label>
                      <input className="input" id="password" name="password" type="password" value={form.password} onChange={onChange} placeholder="At least 8 characters" required minLength={8} autoComplete="new-password" />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="confirmPassword">Confirm password</label>
                      <input className="input" id="confirmPassword" name="confirmPassword" type="password" value={form.confirmPassword} onChange={onChange} placeholder="Type it again" required minLength={8} autoComplete="new-password" />
                    </div>
                  </div>
                  <p className="form-hint" style={{ marginTop: -8, marginBottom: 18 }}>Use at least 8 characters, including a number and a symbol for a strong password.</p>
                  <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
                    {loading ? 'Creating account...' : 'Create account'}
                  </button>
                </form>
                <p className="auth-alt">
                  Already have an account? <Link to="/login">Log in</Link>
                </p>
              </>
            )}

            {!isConfigured && (
              <div className="setup-block">
                <h4>AWS setup needed</h4>
                <ol>
                  <li>Create a Cognito User Pool and App Client (see README).</li>
                  <li>Copy <code>.env.example</code> to <code>.env.local</code>.</li>
                  <li>Fill in your Cognito and API values, then restart the app.</li>
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
