import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useLocalStorage } from './useLocalStorage';
import * as engine from '../services/focusSounds';

// Your sound mix (which sounds, how loud) is remembered; what is playing right now is not,
// so Swan never starts making noise by itself when it opens.
const DEFAULTS = { mix: { rain: 0.6 }, withFocus: true };

export function useFocusSounds() {
  const [settings, setSettings] = useLocalStorage('focusSounds', DEFAULTS);
  const mix = useMemo(() => settings.mix || {}, [settings.mix]);
  // re-render whenever a sound starts or stops anywhere in the app
  const playingKey = useSyncExternalStore(engine.subscribe, () => engine.SOUNDS.map(s => (engine.isPlaying(s.id) ? 1 : 0)).join(''));
  const playing = Object.fromEntries(engine.SOUNDS.map((s, i) => [s.id, playingKey[i] === '1']));
  const anyPlaying = playingKey.includes('1');

  const toggle = useCallback((id) => {
    if (engine.isPlaying(id)) {
      engine.stop(id);
      setSettings(p => { const m = { ...(p.mix || {}) }; delete m[id]; return { ...p, mix: m }; });
    } else {
      const vol = mix[id] ?? 0.6;
      engine.start(id, vol);
      setSettings(p => ({ ...p, mix: { ...(p.mix || {}), [id]: vol } }));
    }
  }, [mix, setSettings]);

  const setVolume = useCallback((id, v) => {
    engine.setVolume(id, v);
    setSettings(p => ({ ...p, mix: { ...(p.mix || {}), [id]: v } }));
  }, [setSettings]);

  const playMix = useCallback(() => {
    const ids = Object.keys(mix);
    (ids.length ? ids : ['rain']).forEach(id => engine.start(id, mix[id] ?? 0.6));
  }, [mix]);

  const stopAll = useCallback(() => engine.stopAll(), []);
  const setWithFocus = useCallback((v) => setSettings(p => ({ ...p, withFocus: v })), [setSettings]);

  return { sounds: engine.SOUNDS, mix, playing, anyPlaying, withFocus: settings.withFocus !== false, toggle, setVolume, playMix, stopAll, setWithFocus };
}
