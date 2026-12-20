import { useState, useEffect } from 'react';
import Sticker from '../shared/Sticker';

// The little window that floats above other apps (desktop only).
// It shows the time and sends button presses to the main Swan window.
export default function MiniTimer() {
  const api = window.electronAPI?.mini;
  const [state, setState] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => api?.onState(s => setState({ ...s, receivedAt: Date.now() })), [api]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  if (!api || !state || state.status === 'idle') return null;

  const running = state.status === 'running';
  const secs = (state.elapsed || 0) + (running ? Math.max(0, Math.floor((now - state.receivedAt) / 1000)) : 0);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const clock = h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  const c = state.colors || {};
  const send = (cmd) => api.command(cmd);

  return (
    <div
      className={`mini-timer${running ? '' : ' paused'}`}
      style={{
        '--mt-accent': c.accent || '#b84a6b',
        '--mt-on-accent': c.onAccent || '#fff',
        '--mt-surface': c.surface || '#fffafb',
        '--mt-text': c.text || '#3d2831',
        '--mt-text2': c.text2 || '#664955',
        '--mt-border': c.border || 'rgba(0,0,0,.12)',
      }}
    >
      <span className="mini-timer-icon"><Sticker name={running ? 'swan' : 'coffee'} size="26px" /></span>
      <span className="mini-timer-main">
        <span className="mini-timer-time">{clock}</span>
        <span className="mini-timer-sub">{running ? (state.label || 'Focusing') : 'On a break'}</span>
      </span>
      <button type="button" className="mini-timer-btn primary" onClick={() => send('toggle')} title={running ? 'Pause' : 'Resume'} aria-label={running ? 'Pause' : 'Resume'}>
        {running ? (
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /><rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
        )}
      </button>
      <button type="button" className="mini-timer-btn" onClick={() => send('stop')} title="Stop and save" aria-label="Stop and save">
        <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="2" fill="currentColor" /></svg>
      </button>
      <button type="button" className="mini-timer-btn" onClick={() => send('open')} title="Open Swan" aria-label="Open Swan">
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M6 3h7v7M13 3 4 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </div>
  );
}
