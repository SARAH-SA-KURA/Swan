import { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../shared/Toast';
import { useLocalStorage } from '../../hooks/useLocalStorage';

// Runs in the main Swan window (renders nothing): sends the timer to the mini window
// that floats above other apps, and carries out its Pause / Stop / Open buttons.
export default function MiniTimerBridge({ onNavigate }) {
  const api = window.electronAPI?.mini;
  const { focusRunning, focusPaused, focusElapsed, focusLabel, togglePauseFocus, stopFocus } = useApp();
  const { colorTheme, isDark } = useTheme();
  const showToast = useToast();
  const [enabled] = useLocalStorage('miniTimerEnabled', true);

  const status = !focusRunning ? 'idle' : focusPaused ? 'paused' : 'running';

  useEffect(() => {
    if (!api) return;
    const css = getComputedStyle(document.documentElement);
    const v = (name) => css.getPropertyValue(name).trim();
    api.update({
      status,
      elapsed: focusElapsed,
      label: focusLabel && !focusLabel.startsWith('Study room') ? focusLabel : '',
      enabled,
      colors: {
        accent: v('--accent'), onAccent: v('--on-accent'), surface: v('--surface'),
        text: v('--text'), text2: v('--text2'), border: v('--border3'),
      },
    });
  }, [api, status, focusElapsed, focusLabel, enabled, colorTheme, isDark]);

  // latest actions, so the listener below never uses an old version
  const actions = useRef({});
  useEffect(() => {
    actions.current = { togglePauseFocus, stopFocus, onNavigate, showToast };
  });

  useEffect(() => {
    if (!api) return undefined;
    return api.onCommand((cmd) => {
      const a = actions.current;
      if (cmd === 'toggle') a.togglePauseFocus();
      else if (cmd === 'open') a.onNavigate?.('focus');
      else if (cmd === 'stop') {
        const secs = a.stopFocus();
        const m = Math.floor(secs / 60);
        a.showToast(secs ? `Saved ${m >= 60 ? `${Math.floor(m / 60)}h ` : ''}${m % 60}m focus session` : 'Sessions under 30 seconds are not saved', secs ? 'success' : undefined);
      }
    });
  }, [api]);

  return null;
}
