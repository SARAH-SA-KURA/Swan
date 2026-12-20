import { useApp } from '../../context/AppContext';
import { useToast } from '../shared/Toast';
import { todayStr, timeAgo, dateKey } from '../../utils/helpers';
import ProgressRing from '../shared/ProgressRing';
import { useState, useRef, useEffect } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import FocusBuddy from './FocusBuddy';

export default function Focus() {
  const {
    focusData, focusSessions,
    focusRunning, focusPaused, focusElapsed, focusLabel, setFocusLabel,
    startFocus, togglePauseFocus, stopFocus, resetFocus,
    focusAwayNotice, dismissFocusAwayNotice,
  } = useApp();
  const showToast = useToast();
  const today = todayStr();
  // The little swan beside the timer (can be hidden); it celebrates for a moment after a saved session
  const [showSwan, setShowSwan] = useLocalStorage('focusSwanMascot', true);
  const [miniOn, setMiniOn] = useLocalStorage('miniTimerEnabled', true);
  const isDesktop = !!window.electronAPI?.mini;
  const [celebrate, setCelebrate] = useState(false);
  const celebrateTimer = useRef(null);
  useEffect(() => () => clearTimeout(celebrateTimer.current), []);
  const mood = celebrate ? 'done' : !focusRunning ? 'idle' : focusPaused ? 'break' : 'focus';

  const stop = () => {
    const secs = stopFocus();
    if (secs) {
      setCelebrate(true);
      clearTimeout(celebrateTimer.current);
      celebrateTimer.current = setTimeout(() => setCelebrate(false), 12000);
      const m = Math.floor(secs / 60);
      const h = Math.floor(m / 60);
      showToast(`Saved ${h > 0 ? h + 'h ' : ''}${m % 60}m focus session`, 'success');
    } else {
      showToast('Sessions under 30 seconds are not saved');
    }
  };

  // Format elapsed time as HH:MM:SS
  const hours = Math.floor(focusElapsed / 3600);
  const mins = Math.floor((focusElapsed % 3600) / 60);
  const secs = focusElapsed % 60;
  const timeStr = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // Progress ring (max 2 hours = 7200s)
  const progress = Math.min((focusElapsed / 7200) * 100, 100);

  // Stats
  const todayTotal = focusData[today] || 0;
  const todayHrs = Math.floor(todayTotal / 3600);
  const todayMins = Math.floor((todayTotal % 3600) / 60);

  const weekStats = [];
  let weekTotal = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = dateKey(d);
    const val = focusData[key] || 0;
    weekTotal += val;
    weekStats.push({ day: d.toLocaleDateString('en-US', { weekday: 'short' }), secs: val });
  }

  // Active days this week
  const activeDays = weekStats.filter(d => d.secs > 0).length;

  // Session log (last 15)
  const recentSessions = [...focusSessions].reverse().slice(0, 15);

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Focus Timer</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {focusRunning && (
            <span className="badge badge-accent" style={{ fontSize: 11, padding: '4px 10px' }}>
              {focusPaused ? 'PAUSED' : 'FOCUSING'}
            </span>
          )}
          <button className="dash-open-link" onClick={() => setShowSwan(v => !v)} aria-pressed={showSwan}>
            {showSwan ? 'Hide buddy' : 'Show buddy'}
          </button>
        </div>
      </div>

      <div className="focus-container">
        {/* Label input */}
        <div style={{ marginBottom: 16 }}>
          <input
            type="text"
            placeholder="Session label (optional)..."
            value={focusLabel}
            onChange={e => setFocusLabel(e.target.value)}
            style={{ width: 280, textAlign: 'center', background: 'transparent', border: '1px solid var(--border)', padding: '6px 12px' }}
            disabled={focusRunning}
          />
        </div>

        {focusAwayNotice != null && (
          <div role="status" className="focus-away-notice">
            Paused while you were away ({focusAwayNotice} min not counted). Press Resume to continue.
            <button className="btn btn-ghost" onClick={dismissFocusAwayNotice} aria-label="Dismiss">&times;</button>
          </div>
        )}

        {/* Timer Ring, with the little swan beside it */}
        <div className={`focus-ring-row${showSwan ? ' with-swan' : ''}`}>
        <div className="focus-ring-wrapper">
          <ProgressRing radius={110} stroke={8} progress={progress} />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span className="focus-time">{timeStr}</span>
            {focusRunning && (
              <span style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>
                {focusPaused ? 'paused' : 'focusing...'}
              </span>
            )}
          </div>
        </div>
        {showSwan && <FocusBuddy mood={mood} />}
        </div>

        {/* Controls */}
        <div className="focus-controls">
          {!focusRunning ? (
            <button className="focus-btn" onClick={() => { setCelebrate(false); startFocus(); }}>Start Focus</button>
          ) : (
            <>
              <button className="focus-btn secondary" onClick={togglePauseFocus}>
                {focusPaused ? 'Resume' : 'Pause'}
              </button>
              <button className="focus-btn" onClick={stop}>Stop & Save</button>
              <button className="focus-btn secondary" onClick={resetFocus} style={{ background: 'transparent', color: 'var(--red)', borderColor: 'var(--red)' }}>
                Restart
              </button>
            </>
          )}
        </div>
      </div>

      {isDesktop && (
        <label className="room-check" style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
          <input type="checkbox" checked={miniOn} onChange={e => setMiniOn(e.target.checked)} />
          Show a mini timer on top of other apps while I focus
        </label>
      )}

      {/* Stats */}
      <div className="dash-stats" style={{ marginTop: 32 }}>
        <div className="stat-card">
          <div className="stat-value">{todayHrs > 0 ? `${todayHrs}h ${todayMins}m` : `${todayMins}m`}</div>
          <div className="stat-label">Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{Math.floor(weekTotal / 3600)}h {Math.floor((weekTotal % 3600) / 60)}m</div>
          <div className="stat-label">This Week</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{activeDays}</div>
          <div className="stat-label">Active Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{focusSessions.length}</div>
          <div className="stat-label">Total Sessions</div>
        </div>
      </div>

      {/* Weekly bar chart */}
      <div className="dash-card" style={{ marginTop: 16 }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', marginBottom: 12 }}>This Week</h3>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120 }}>
          {weekStats.map((d, i) => {
            const maxSecs = Math.max(...weekStats.map(s => s.secs), 1);
            const m = Math.floor(d.secs / 60);
            return (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 10, color: 'var(--text3)' }}>{m > 0 ? `${m}m` : ''}</span>
                <div style={{
                  width: '100%', borderRadius: 4,
                  background: d.secs > 0 ? 'var(--accent)' : 'var(--bg3)',
                  height: `${Math.max((d.secs / maxSecs) * 80, 4)}px`,
                  transition: 'height 0.5s ease',
                }} />
                <span style={{ fontSize: 10, color: 'var(--text3)' }}>{d.day}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Session Log */}
      {recentSessions.length > 0 && (
        <div className="dash-card" style={{ marginTop: 16 }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', marginBottom: 12 }}>Session Log</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 300, overflowY: 'auto' }}>
            {recentSessions.map((s, i) => {
              const dur = s.duration || 0;
              const h = Math.floor(dur / 3600);
              const m = Math.floor((dur % 3600) / 60);
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: 'var(--bg3)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 12, color: 'var(--text3)', minWidth: 60 }}>{s.date}</span>
                  <span style={{ flex: 1, fontSize: 13, color: 'var(--text2)' }}>{s.label || 'Focus session'}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>
                    {h > 0 ? `${h}h ${m}m` : `${m}m`}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text3)' }}>{s.completedAt ? timeAgo(s.completedAt) : ''}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
