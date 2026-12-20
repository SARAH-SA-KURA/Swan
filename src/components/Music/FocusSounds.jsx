import { useFocusSounds } from '../../hooks/useFocusSounds';

// Little drawings for each sound, in Swan's soft sticker style
const ICONS = {
  rain: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M14 26a8 8 0 0 1 1-15.9A11 11 0 0 1 36 12a7 7 0 0 1-1 14z" fill="#e8eef6" stroke="#9fb8d8" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M17 32l-2 5M25 31l-2 6M33 32l-2 5" stroke="#7fa3d4" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ),
  ocean: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M5 28c4 0 4-4 8-4s4 4 8 4 4-4 8-4 4 4 8 4 4-4 6-4" stroke="#7fb8c8" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M5 36c4 0 4-4 8-4s4 4 8 4 4-4 8-4 4 4 8 4 4-4 6-4" stroke="#a9d3dc" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="34" cy="14" r="5" fill="#ffd98a" />
    </svg>
  ),
  brown: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M6 24h4l3-8 4 16 4-12 3 8 4-14 4 18 3-8 3 4h4" stroke="#c4a088" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  fire: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 8c2 7 10 10 10 19a10 10 0 0 1-20 0c0-5 3-7 4-10 1 3 2 5 4 5-1-5 0-10 2-14z" fill="#ffb877" stroke="#e8894a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M24 24c1 3 5 4 5 8a5 5 0 0 1-10 0c0-3 3-4 5-8z" fill="#ffe08a" />
      <path d="M12 41h24" stroke="#b08868" strokeWidth="3" strokeLinecap="round" />
    </svg>
  ),
};

export default function FocusSounds({ tabIndex = 0 }) {
  const s = useFocusSounds();

  return (
    <div className="focus-sounds">
      <p className="music-empty" style={{ margin: 0 }}>Made by Swan, no internet needed. Tap to mix sounds while you focus.</p>
      <div className="focus-sounds-grid">
        {s.sounds.map(snd => {
          const on = s.playing[snd.id];
          return (
            <div key={snd.id} className={`focus-sound${on ? ' on' : ''}`}>
              <button type="button" className="focus-sound-btn" onClick={() => s.toggle(snd.id)} aria-pressed={on} tabIndex={tabIndex}>
                <span className="focus-sound-icon">{ICONS[snd.id]}</span>
                <span className="focus-sound-name">{snd.name}</span>
              </button>
              {on && (
                <input
                  type="range" min="0.05" max="1" step="0.05"
                  value={s.mix[snd.id] ?? 0.6}
                  onChange={e => s.setVolume(snd.id, Number(e.target.value))}
                  aria-label={`${snd.name} volume`} tabIndex={tabIndex}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="focus-sounds-foot">
        {s.anyPlaying ? (
          <button type="button" className="btn" onClick={s.stopAll} tabIndex={tabIndex}>Stop sounds</button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={s.playMix} tabIndex={tabIndex}>Play my mix</button>
        )}
        <label className="focus-sounds-check">
          <input type="checkbox" checked={s.withFocus} onChange={e => s.setWithFocus(e.target.checked)} tabIndex={tabIndex} />
          Play my mix when I start focusing
        </label>
      </div>
    </div>
  );
}
