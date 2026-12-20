import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

// First screen of Swan: "Continue with Google / GitHub", then "What should we call you?"
export default function AuthPage() {
  const { configured, session, needsName } = useAuth();
  return (
    <div className="auth-screen">
      <div className="swan-backdrop swan-backdrop--auth" aria-hidden="true" />
      <div className="auth-card">
        <h1 className="auth-logo">
          <span className="brand-logo" role="img" aria-label="Swan" style={{ height: 72 }} />
        </h1>
        {!configured ? <NotSetUp /> : session && needsName ? <ChooseName /> : <Welcome />}
      </div>
    </div>
  );
}

function Welcome() {
  const { signInWith, cancelSignIn, signUpWithEmail, signInWithEmail } = useAuth();
  const [mode, setMode] = useState('signup'); // 'signup' | 'signin'
  const [form, setForm] = useState({ email: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(''); // 'email' or the provider being used
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const field = (key) => (e) => { setForm(p => ({ ...p, [key]: e.target.value })); setError(''); };
  const switchMode = (m) => { setMode(m); setError(''); setInfo(''); setForm(p => ({ ...p, password: '', confirm: '' })); };

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) { setError('Enter your email address.'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (mode === 'signup' && form.password !== form.confirm) { setError('The two passwords are not the same.'); return; }
    setBusy('email');
    try {
      if (mode === 'signup') {
        const { needsConfirm } = await signUpWithEmail(form.email, form.password);
        if (needsConfirm) {
          setMode('signin');
          setForm(p => ({ ...p, password: '', confirm: '' }));
          setInfo('Almost done! We sent a link to your email. Click it, then sign in here.');
        }
      } else {
        await signInWithEmail(form.email, form.password);
      }
    } catch (err) {
      setError(err.message);
    }
    setBusy('');
  };

  const go = async (provider) => {
    setError(''); setInfo('');
    setBusy(provider);
    try {
      await signInWith(provider);
    } catch (err) {
      setError(err.message);
    }
    setBusy('');
  };
  const cancel = () => { cancelSignIn(); setBusy(''); };
  const signup = mode === 'signup';

  return (
    <>
      <p className="auth-lead">{signup ? 'Create your account to get started.' : 'Welcome back! Sign in to continue.'}</p>
      {busy === 'google' || busy === 'github' ? (
        <div className="auth-waiting" role="status">
          <p>Finish signing in in your browser.</p>
          <p className="auth-muted">Swan continues by itself when you're done.</p>
          <button type="button" className="auth-link" onClick={cancel}>Cancel</button>
        </div>
      ) : (
        <>
        <form className="auth-form" onSubmit={submit} noValidate>
          <label className="auth-label">Email
            <input type="email" className="auth-input" value={form.email} onChange={field('email')} placeholder="you@example.com" autoComplete="email" />
          </label>
          <label className="auth-label">Password
            <input type="password" className="auth-input" value={form.password} onChange={field('password')} placeholder={signup ? 'At least 6 characters' : 'Your password'} autoComplete={signup ? 'new-password' : 'current-password'} />
          </label>
          {signup && (
            <label className="auth-label">Confirm password
              <input type="password" className="auth-input" value={form.confirm} onChange={field('confirm')} placeholder="Type it again" autoComplete="new-password" />
            </label>
          )}
          {error && <div className="auth-error" role="alert">{error}</div>}
          {info && <div className="auth-info" role="status">{info}</div>}
          <button type="submit" className="auth-submit" disabled={!!busy}>
            {busy === 'email' ? 'Please wait...' : signup ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <div className="auth-or"><span>or</span></div>
        <div className="auth-buttons">
          <button type="button" className="auth-provider" onClick={() => go('google')}>
            <GoogleIcon /> Continue with Google
          </button>
          <button type="button" className="auth-provider" onClick={() => go('github')}>
            <GitHubIcon /> Continue with GitHub
          </button>
        </div>
        <p className="auth-switch">
          {signup ? 'Already have an account?' : 'New to Swan?'}{' '}
          <button type="button" className="auth-link" onClick={() => switchMode(signup ? 'signin' : 'signup')}>
            {signup ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        </>
      )}
      <p className="auth-muted auth-foot">You stay signed in. Your tasks, notes and habits stay saved on this computer.</p>
    </>
  );
}

function ChooseName() {
  const { suggestedName, setName, logout } = useAuth();
  const [name, setNameInput] = useState(suggestedName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (e) => {
    e.preventDefault();
    if (!name.trim()) { setError('Write a name or a nickname.'); return; }
    setBusy(true);
    setError('');
    try { await setName(name); } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <form onSubmit={save} className="auth-name">
      <h2 className="auth-title">What should we call you?</h2>
      <p className="auth-muted">Your real name or a nickname. Friends see it in study rooms, and you can change it later.</p>
      <input
        type="text" value={name} autoFocus maxLength={40}
        onChange={e => { setNameInput(e.target.value); setError(''); }}
        placeholder="Your name or nickname" aria-label="Your name or nickname"
        className="auth-input"
      />
      {error && <div className="auth-error" role="alert">{error}</div>}
      <button type="submit" className="auth-submit" disabled={busy}>{busy ? 'Saving...' : 'Open Swan'}</button>
      <button type="button" className="auth-link" onClick={logout}>Use another account</button>
    </form>
  );
}

function NotSetUp() {
  return (
    <div className="auth-waiting">
      <p>Swan's online service isn't connected in this copy of the app.</p>
      <p className="auth-muted">Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the .env file, then restart Swan.</p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
