import { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';

// The little timer pill inside Swan. Drag it anywhere (the spot is remembered);
// a click without dragging opens the Focus page; the round button pauses / resumes.
const EDGE = 12;

export default function FloatingTimer({ onNavigate }) {
  const { focusRunning, focusPaused, focusElapsed, focusLabel, togglePauseFocus } = useApp();
  // distance from the bottom-right corner, so it stays in place when the window is resized
  const [pos, setPos] = useLocalStorage('floatingTimerPos', { right: 24, bottom: 24 });
  const [drag, setDrag] = useState(null); // live position while dragging
  const start = useRef(null);
  const ref = useRef(null);

  // its size and the window size, so it always stays on screen
  const [size, setSize] = useState({ w: 220, h: 48 });
  const [, force] = useState(0);
  useEffect(() => {
    const onResize = () => force(n => n + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [focusRunning]);

  if (!focusRunning) return null;

  const hours = Math.floor(focusElapsed / 3600);
  const mins = Math.floor((focusElapsed % 3600) / 60);
  const secs = focusElapsed % 60;
  const timeStr = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const clamp = (p) => ({
    right: Math.min(Math.max(EDGE, p.right), window.innerWidth - size.w - EDGE),
    bottom: Math.min(Math.max(EDGE, p.bottom), window.innerHeight - size.h - EDGE),
  });
  const shown = clamp(drag || pos);

  const onPointerDown = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    start.current = { x: e.clientX, y: e.clientY, from: shown, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.moved && Math.hypot(dx, dy) < 4) return;
    s.moved = true;
    setDrag(clamp({ right: s.from.right - dx, bottom: s.from.bottom - dy }));
  };
  const onPointerUp = () => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (s.moved && drag) { setPos(drag); setDrag(null); return; }
    setDrag(null);
    onNavigate?.('focus');
  };
  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNavigate?.('focus'); }
  };

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      aria-label={`Focus timer ${timeStr}, ${focusPaused ? 'paused' : 'focusing'}. Drag to move, press to open.`}
      title="Drag to move · click to open"
      className={`floating-timer${focusPaused ? ' paused' : ''}${drag ? ' dragging' : ''}`}
      style={{ right: shown.right, bottom: shown.bottom }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { start.current = null; setDrag(null); }}
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        className="floating-timer-btn"
        onClick={togglePauseFocus}
        aria-label={focusPaused ? 'Resume' : 'Pause'}
        title={focusPaused ? 'Resume' : 'Pause'}
      >
        {focusPaused ? (
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /><rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /></svg>
        )}
      </button>
      <span className="floating-timer-time">{timeStr}</span>
      {focusLabel && <span className="floating-timer-label">{focusLabel}</span>}
      <span className="floating-timer-state">{focusPaused ? 'PAUSED' : 'FOCUSING'}</span>
    </div>
  );
}
