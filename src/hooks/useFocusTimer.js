import { useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { todayStr } from '../utils/helpers';

// Focus stopwatch that keeps exact time and survives page switches, other apps,
// reloads and restarts. Time is computed from timestamps, never from counting ticks.
//
// Saved state (localStorage "focusTimer"):
//   status: 'idle' | 'running' | 'paused'
//   startedAt: ms when the current running stretch began
//   accumulatedMs: time from earlier stretches (before pauses)
//   label: optional session name
// "focusTimerLastSeen" is a heartbeat: if Swan wasn't running for a while
// (laptop asleep, app quit, computer off), that gap is NOT counted as focus.

const IDLE = { status: 'idle', startedAt: null, accumulatedMs: 0, label: '' };
const HEARTBEAT_KEY = 'focusTimerLastSeen';
const AWAY_LIMIT_MS = 3 * 60 * 1000; // a gap longer than this = you were away
const MIN_SESSION_S = 30;

const readHeartbeat = () => Number(localStorage.getItem(HEARTBEAT_KEY)) || 0;
const beat = (t = Date.now()) => localStorage.setItem(HEARTBEAT_KEY, String(t));

export function useFocusTimer(addFocusSession) {
  const [timer, setTimer] = useLocalStorage('focusTimer', IDLE);
  const [now, setNow] = useState(() => Date.now());
  const [awayNotice, setAwayNotice] = useState(null); // minutes not counted

  const running = timer.status === 'running';

  // Pause at the last moment Swan was known to be running, if there was a long gap
  const checkAway = useCallback((t) => {
    const last = readHeartbeat();
    if (last && t - last > AWAY_LIMIT_MS) {
      setTimer(prev => (prev.status !== 'running' ? prev : {
        ...prev,
        status: 'paused',
        accumulatedMs: prev.accumulatedMs + Math.max(0, last - prev.startedAt),
        startedAt: null,
      }));
      setAwayNotice(Math.round((t - last) / 60000));
      return true;
    }
    return false;
  }, [setTimer]);

  // On load: a session left running while Swan was closed resumes as paused
  useEffect(() => {
    if (running) checkAway(Date.now());
    // only on first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tick once a second while running (display + heartbeat + sleep detection)
  useEffect(() => {
    if (!running) return;
    beat();
    const id = setInterval(() => {
      const t = Date.now();
      if (!checkAway(t)) beat(t);
      setNow(t);
    }, 1000);
    return () => clearInterval(id);
  }, [running, checkAway]);

  const elapsedMs = (t) => timer.accumulatedMs + (timer.status === 'running' && timer.startedAt ? t - timer.startedAt : 0);
  const focusElapsed = Math.max(0, Math.floor(elapsedMs(running ? Math.max(now, timer.startedAt || 0) : now) / 1000));

  const startFocus = useCallback(() => {
    const t = Date.now();
    beat(t);
    setNow(t);
    setAwayNotice(null);
    setTimer(prev => ({ ...IDLE, label: prev.label, status: 'running', startedAt: t }));
  }, [setTimer]);

  const togglePauseFocus = useCallback(() => {
    const t = Date.now();
    setNow(t);
    setAwayNotice(null);
    setTimer(prev => {
      if (prev.status === 'running') {
        return { ...prev, status: 'paused', accumulatedMs: prev.accumulatedMs + (t - prev.startedAt), startedAt: null };
      }
      if (prev.status === 'paused') {
        beat(t);
        return { ...prev, status: 'running', startedAt: t };
      }
      return prev;
    });
  }, [setTimer]);

  // Saves the session (if longer than 30s) and returns its length in seconds
  const stopFocus = useCallback(() => {
    const t = Date.now();
    const secs = Math.floor((timer.accumulatedMs + (timer.status === 'running' ? t - timer.startedAt : 0)) / 1000);
    if (secs > MIN_SESSION_S) {
      addFocusSession({
        date: todayStr(),
        duration: secs,
        label: timer.label || 'Focus session',
        completedAt: new Date(t).toISOString(),
      });
    }
    setAwayNotice(null);
    setTimer(prev => ({ ...IDLE, label: prev.label }));
    return secs > MIN_SESSION_S ? secs : 0;
  }, [timer, addFocusSession, setTimer]);

  const resetFocus = useCallback(() => {
    setAwayNotice(null);
    setTimer(prev => ({ ...IDLE, label: prev.label }));
  }, [setTimer]);

  const setFocusLabel = useCallback((label) => setTimer(prev => ({ ...prev, label })), [setTimer]);

  // Show the running time in the window title (visible on the taskbar)
  useEffect(() => {
    if (timer.status === 'idle') { document.title = 'Swan'; return; }
    const h = Math.floor(focusElapsed / 3600), m = Math.floor((focusElapsed % 3600) / 60), s = focusElapsed % 60;
    const clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    document.title = `${timer.status === 'paused' ? '⏸' : '▶'} ${clock} · Swan`;
  }, [timer.status, focusElapsed]);

  return {
    focusRunning: timer.status !== 'idle',
    focusPaused: timer.status === 'paused',
    focusElapsed,
    focusLabel: timer.label,
    setFocusLabel,
    startFocus, togglePauseFocus, stopFocus, resetFocus,
    focusAwayNotice: awayNotice,
    dismissFocusAwayNotice: () => setAwayNotice(null),
  };
}
