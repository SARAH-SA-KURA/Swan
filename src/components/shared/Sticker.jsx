// Swan's little stickers: soft pastel drawings used instead of emojis,
// so they look the same on every computer and match the swan mascot.
const INK = '#6b4a55';

const STICKERS = {
  // smiling sun (cute morning)
  sun: (
    <>
      <g stroke="#f2b45c" strokeWidth="2.2" strokeLinecap="round">
        <path d="M24 4v5M24 39v5M4 24h5M39 24h5M9.9 9.9l3.5 3.5M34.6 34.6l3.5 3.5M9.9 38.1l3.5-3.5M34.6 13.4l3.5-3.5" />
      </g>
      <circle cx="24" cy="24" r="11" fill="#ffd98a" stroke="#f0b45a" strokeWidth="1.6" />
      <circle cx="20" cy="22.5" r="1.3" fill={INK} /><circle cx="28" cy="22.5" r="1.3" fill={INK} />
      <path d="M20.5 27q3.5 3 7 0" stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <ellipse cx="17.6" cy="26" rx="2" ry="1.2" fill="#f7a8b8" opacity=".8" /><ellipse cx="30.4" cy="26" rx="2" ry="1.2" fill="#f7a8b8" opacity=".8" />
    </>
  ),
  // sun with sunglasses (bold morning)
  sunCool: (
    <>
      <g stroke="#f2b45c" strokeWidth="2.2" strokeLinecap="round">
        <path d="M24 4v5M24 39v5M4 24h5M39 24h5M9.9 9.9l3.5 3.5M34.6 34.6l3.5 3.5M9.9 38.1l3.5-3.5M34.6 13.4l3.5-3.5" />
      </g>
      <circle cx="24" cy="24" r="11" fill="#ffd98a" stroke="#f0b45a" strokeWidth="1.6" />
      <path d="M15.5 20.5h17" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      <rect x="16" y="20.5" width="7" height="4.6" rx="2.2" fill={INK} /><rect x="25" y="20.5" width="7" height="4.6" rx="2.2" fill={INK} />
      <path d="M21 29q3 2 6 0" stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </>
  ),
  // pink tulip (cute afternoon)
  tulip: (
    <>
      <path d="M24 26v16" stroke="#86a685" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 36c-6 0-9-4-10-7 5 0 8 2 10 7zM24 38c5-1 8-4 9-7-5 0-8 3-9 7z" fill="#a9c7a2" stroke="#86a685" strokeWidth="1.2" />
      <path d="M14 12c0 9 4 14 10 14s10-5 10-14l-5 4-5-7-5 7z" fill="#f4a3b8" stroke="#dd7f98" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M19 17q1 5 5 7" stroke="#fbd0db" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </>
  ),
  // lightning (bold afternoon)
  bolt: (
    <>
      <path d="M27 4 12 27h10l-3 17 17-24H25z" fill="#ffd27a" stroke="#e9a94a" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M24 10 17 23" stroke="#fff1cc" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  // sleepy moon (evening / night)
  moon: (
    <>
      <path d="M30 6a17 17 0 1 0 12 26A14 14 0 0 1 30 6z" fill="#ffe7a8" stroke="#ecc36a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M17 25q2.5 2 5 0M25 27q2.5 2 5 0" stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <ellipse cx="18" cy="30" rx="2.2" ry="1.3" fill="#f7a8b8" opacity=".8" />
      <path d="M40 9l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#ffd98a" />
    </>
  ),
  // trophy (bold evening)
  trophy: (
    <>
      <path d="M15 8h18v8a9 9 0 0 1-18 0z" fill="#ffd98a" stroke="#e9a94a" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M15 11H9a5 5 0 0 0 7 7M33 11h6a5 5 0 0 1-7 7" stroke="#e9a94a" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M24 25v7M17 40h14l-2-8H19z" fill="#f2c26a" stroke="#e9a94a" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M20 12v4" stroke="#fff1cc" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  // owl (bold night)
  owl: (
    <>
      <path d="M12 14l4 4M36 14l-4 4" stroke="#a88a76" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="24" cy="27" rx="13" ry="15" fill="#c9ae9b" stroke="#a88a76" strokeWidth="1.6" />
      <ellipse cx="24" cy="32" rx="7.5" ry="8" fill="#ead9cc" />
      <circle cx="19" cy="23" r="5" fill="#fff" stroke="#a88a76" strokeWidth="1.2" /><circle cx="29" cy="23" r="5" fill="#fff" stroke="#a88a76" strokeWidth="1.2" />
      <circle cx="19.6" cy="23.4" r="2.2" fill={INK} /><circle cx="29.6" cy="23.4" r="2.2" fill={INK} />
      <path d="M22.5 27.5 24 30l1.5-2.5z" fill="#f2a593" />
    </>
  ),
  // little swan head (focusing)
  swan: (
    <>
      {/* tiny chubby swan, like the Focus mascot */}
      <path d="M40 30c4-2 6-6 5-9-2 3-4 5-7 6z" fill="#fffafc" stroke="#dfa9b9" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 34c-1-8 7-12 16-11s15 5 13 11-27 8-29 0z" fill="#fffafc" stroke="#dfa9b9" strokeWidth="1.7" />
      <path d="M24 31q6 3 12 0" stroke="#ecc4cf" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M20 27c-3-4-3-9-1-12" stroke="#dfa9b9" strokeWidth="8.5" fill="none" strokeLinecap="round" />
      <path d="M20 27c-3-4-3-9-1-12" stroke="#fffafc" strokeWidth="5.8" fill="none" strokeLinecap="round" />
      <circle cx="20" cy="12" r="7.5" fill="#fffafc" stroke="#dfa9b9" strokeWidth="1.6" />
      <path d="M13.5 12.5c-4 0-6 1.5-5.5 2.5 1.8.8 4 .5 6-.4z" fill="#f2a593" stroke="#dc8676" strokeWidth=".8" strokeLinejoin="round" />
      <circle cx="18" cy="10.6" r="1.5" fill={INK} /><circle cx="18.5" cy="10" r=".5" fill="#fff" />
      <ellipse cx="17.8" cy="14.6" rx="2" ry="1.2" fill="#f7a8b8" opacity=".85" />
      <path d="M14 22c4 2 8 2 11-.5" stroke="#ef98ae" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </>
  ),
  // coffee (break)
  coffee: (
    <>
      <path d="M18 12q-2-3 0-6M24 12q-2-3 0-6" stroke="#d6c4c0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M10 17h22v10a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9z" fill="#f7dfe6" stroke="#c99aa8" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M32 20h3a5 5 0 0 1 0 10h-3" stroke="#c99aa8" strokeWidth="1.8" fill="none" />
      <path d="M21 25.5c-2.2-1.6-2.2-3.6-.8-3.6.6 0 .8.5.8.8 0-.3.2-.8.8-.8 1.4 0 1.4 2-.8 3.6z" fill="#e8869d" />
    </>
  ),
  // little flower (done)
  flower: (
    <>
      {[0, 72, 144, 216, 288].map(r => (
        <ellipse key={r} cx="24" cy="14" rx="6" ry="8" fill="#f7b6c6" stroke="#e48aa2" strokeWidth="1.2" transform={`rotate(${r} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="5" fill="#ffd98a" stroke="#ecc36a" strokeWidth="1.2" />
    </>
  ),
};

export const STICKER_NAMES = Object.keys(STICKERS);

export default function Sticker({ name, size = '1em', className = '', title }) {
  const art = STICKERS[name];
  if (!art) return null;
  return (
    <svg
      viewBox="0 0 48 48" width={size} height={size}
      className={`sticker ${className}`}
      role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}
    >
      {art}
    </svg>
  );
}
