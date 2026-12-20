import { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import * as engine from '../../services/focusSounds';

// Starts your sound mix when you start focusing, and stops it when you pause or stop
// (only if it was started this way, so it never cuts sounds you turned on yourself).
export default function FocusSoundsBridge() {
  const { focusRunning, focusPaused } = useApp();
  const [settings] = useLocalStorage('focusSounds', { mix: { rain: 0.6 }, withFocus: true });
  const startedByFocus = useRef(false);
  const active = focusRunning && !focusPaused;
  const prevActive = useRef(active);

  useEffect(() => {
    const was = prevActive.current;
    prevActive.current = active;
    if (active && !was) {
      if (settings.withFocus !== false && !engine.anyPlaying()) {
        const mix = settings.mix || {};
        const ids = Object.keys(mix);
        if (ids.length) {
          ids.forEach(id => engine.start(id, mix[id]));
          startedByFocus.current = true;
        }
      }
    } else if (!active && was && startedByFocus.current) {
      engine.stopAll();
      startedByFocus.current = false;
    }
  }, [active, settings]);

  return null;
}
