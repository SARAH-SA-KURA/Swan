import { useId } from 'react';
import Sticker from '../shared/Sticker';

// Swan's little mascot: an original drawing (vector, so it stays sharp) that reacts to the timer.
// mood: 'idle' (ready) | 'focus' (reading at its desk) | 'break' (coffee nap) | 'done' (celebrating)
const LINES = {
  idle: 'Ready when you are',
  focus: 'Shh… deep focus',
  break: 'Coffee break',
  done: 'You did it!',
};

export default function SwanMascot({ mood = 'idle' }) {
  const id = useId().replace(/:/g, '');
  const eyesClosed = mood === 'break';
  const happy = mood === 'done';

  return (
    <figure className={`swan-mascot is-${mood}`} aria-label={`Swan mascot: ${LINES[mood]}`}>
      <div className="swan-mascot-bubble" aria-hidden="true">
        {LINES[mood]}
        {mood === 'break' && <Sticker name="coffee" size="15px" />}
        {mood === 'done' && <Sticker name="flower" size="15px" />}
      </div>
      <svg viewBox="0 0 220 200" role="img" aria-hidden="true">
        <defs>
          <radialGradient id={`body-${id}`} cx="45%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="70%" stopColor="#fdf3f6" />
            <stop offset="100%" stopColor="#f5dbe3" />
          </radialGradient>
          <radialGradient id={`water-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#bcd3e0" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#bcd3e0" stopOpacity="0" />
          </radialGradient>
          {/* slightly wobbly edges, like watercolor */}
          <filter id={`wc-${id}`} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" />
          </filter>
        </defs>

        {/* water */}
        <ellipse cx="128" cy="182" rx="84" ry="12" fill={`url(#water-${id})`} />
        <path className="sm-ripple" d="M70 184 q10 -4 20 0 M150 186 q10 -4 20 0" stroke="#a9c3d1" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.7" />

        {/* little desk */}
        <g filter={`url(#wc-${id})`}>
          <rect x="6" y="132" width="70" height="7" rx="3.5" fill="#d9b59c" />
          <rect x="14" y="139" width="5" height="34" rx="2" fill="#c9a189" />
          <rect x="63" y="139" width="5" height="34" rx="2" fill="#c9a189" />
        </g>

        {/* desk items */}
        {/* tiny laptop (open while focusing / celebrating) */}
        {(mood === 'focus' || mood === 'done') && (
          <g className="sm-laptop">
            {/* screen */}
            <rect x="30" y="96" width="40" height="29" rx="3.5" fill="#c9b8bf" stroke="#a8939b" strokeWidth="1.3" />
            <rect x="33" y="99" width="34" height="22" rx="2" fill="#fff4f7" />
            {mood === 'focus' ? (
              <g className="sm-typing" strokeLinecap="round" strokeWidth="2">
                <line x1="37" y1="104" x2="55" y2="104" stroke="#e7a3b5" />
                <line x1="37" y1="109" x2="61" y2="109" stroke="#d9c6cd" />
                <line x1="37" y1="114" x2="50" y2="114" stroke="#d9c6cd" />
                <line className="sm-cursor" x1="53" y1="112" x2="53" y2="116" stroke="#e7a3b5" strokeWidth="1.6" />
              </g>
            ) : (
              <path d="M50 117 C42 111 42 104 46.5 104 C48.5 104 50 106 50 107.5 C50 106 51.5 104 53.5 104 C58 104 58 111 50 117 Z" fill="#ee8fa7" />
            )}
            {/* tiny swan logo on the lid edge */}
            <circle cx="50" cy="122.8" r="0.9" fill="#a8939b" />
            {/* keyboard base */}
            <path d="M24 125 H76 L72 132 H28 Z" fill="#ddd0d5" stroke="#a8939b" strokeWidth="1.3" strokeLinejoin="round" />
            <rect x="42" y="128" width="16" height="1.8" rx="0.9" fill="#bfaeb5" />
          </g>
        )}
        {mood === 'idle' && (
          <g>
            <rect x="18" y="121" width="34" height="11" rx="2.5" fill="#e8a3b4" />
            <rect x="20" y="123" width="30" height="2.4" rx="1.2" fill="#fbe4ea" />
          </g>
        )}
        {(mood === 'break' || mood === 'focus') && (
          <g transform={mood === 'focus' ? 'translate(-2 0)' : 'translate(20 0)'}>
            <path d="M8 118 h14 v10 a6 6 0 0 1 -6 6 h-2 a6 6 0 0 1 -6 -6 z" fill="#f4f0ee" stroke="#c9a9a0" strokeWidth="1.2" />
            <path d="M22 121 a4 4 0 0 1 0 8" fill="none" stroke="#c9a9a0" strokeWidth="1.6" />
            <ellipse cx="15" cy="119.5" rx="6" ry="1.6" fill="#8a5a46" opacity="0.8" />
            <path className="sm-steam" d="M12 114 q-3 -5 0 -9 q3 -4 0 -8 M18 114 q-3 -5 0 -9" stroke="#d6c4c0" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </g>
        )}

        {/* the swan: chubby, big head, short neck, knitted scarf */}
        <g className="sm-swan">
          <g filter={`url(#wc-${id})`}>
            {/* tail */}
            <path d="M180 140 C198 130 206 118 202 108 C194 122 184 129 174 132 Z" fill={`url(#body-${id})`} stroke="#dfa9b9" strokeWidth="2" strokeLinejoin="round" />
            {/* round body */}
            <path d="M82 150 C78 112 112 100 148 104 C184 108 200 134 190 160 C180 186 100 188 82 150 Z" fill={`url(#body-${id})`} stroke="#dfa9b9" strokeWidth="2.2" />
            {/* wing */}
            <path className="sm-wing" d="M120 134 C134 116 170 120 180 142 C164 158 134 160 120 134 Z" fill="#fdf1f5" stroke="#e2b3c2" strokeWidth="1.8" />
            <path d="M132 140 q12 6 30 2 M136 147 q10 4 22 1" stroke="#e8c2ce" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </g>

          <g className="sm-head">
            {/* short, soft neck */}
            <path d="M106 126 C96 112 94 96 99 82" stroke="#dfa9b9" strokeWidth="30" fill="none" strokeLinecap="round" filter={`url(#wc-${id})`} />
            <path d="M106 126 C96 112 94 96 99 82" stroke="#fffafc" strokeWidth="26" fill="none" strokeLinecap="round" />
            {/* big round head */}
            <circle cx="98" cy="62" r="29" fill={`url(#body-${id})`} stroke="#dfa9b9" strokeWidth="2.2" filter={`url(#wc-${id})`} />
            {/* little curl on top */}
            <path d="M104 34 q3 -10 11 -9 q-6 3 -5 10" fill="#fffafc" stroke="#dfa9b9" strokeWidth="1.6" strokeLinejoin="round" />
            {/* beak */}
            <path d="M71 66 C59 65 53 70 55 73 C60 75 67 74 73 72 Z" fill="#f2a593" stroke="#dc8676" strokeWidth="1.2" strokeLinejoin="round" />
            {/* rosy cheeks */}
            <ellipse className="sm-cheek" cx="87" cy="76" rx="8.5" ry="5.5" fill="#f5a9bc" opacity="0.8" />
            <ellipse cx="114" cy="74" rx="6" ry="4" fill="#f5a9bc" opacity="0.5" />
            {/* eyes */}
            {eyesClosed ? (
              <path d="M82 62 q6 5 12 0" stroke="#3b2a31" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            ) : happy ? (
              <path d="M82 64 q6 -7 12 0" stroke="#3b2a31" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            ) : (
              <g className="sm-eye">
                <ellipse cx="88" cy="61" rx="5" ry="6" fill="#3b2a31" />
                <circle cx="90" cy="58.4" r="2" fill="#fff" />
                <circle cx="86.4" cy="63.6" r="0.9" fill="#fff" opacity="0.9" />
              </g>
            )}
            {/* reading glasses */}
            {mood === 'focus' && (
              <g stroke="#9b7480" strokeWidth="1.7" fill="rgba(255,255,255,0.22)">
                <circle cx="88" cy="61" r="9.5" />
                <path d="M97.5 59 q6 -3 12 -1" fill="none" />
              </g>
            )}

            {/* knitted scarf */}
            <g className="sm-scarf">
              <path className="sm-scarf-tail" d="M92 112 C88 124 84 136 83 146 L95 147 C96 137 99 125 102 114 Z" fill="#e98aa2" stroke="#d26f89" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M88 126 l11 2 M85.5 137 l11 1.5" stroke="#f8c9d4" strokeWidth="3" strokeLinecap="round" className="sm-scarf-tail" />
              <path d="M84 147 v5 M88 147.5 v5 M92 147.5 v5" stroke="#d26f89" strokeWidth="1.6" strokeLinecap="round" className="sm-scarf-tail" />
              <path d="M84 102 C94 112 114 113 126 104 L128 115 C116 125 94 124 84 114 Z" fill="#ef98ae" stroke="#d26f89" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M92 108 l0 10 M104 111 l0 10 M116 110 l0 9" stroke="#f8c9d4" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="95" cy="113" r="5.5" fill="#e98aa2" stroke="#d26f89" strokeWidth="1.3" />
            </g>

            {/* a rose to celebrate */}
            {happy && (
              <g transform="translate(51 72)">
                <path d="M2 2 q-4 10 -2 18" stroke="#86a685" strokeWidth="2" fill="none" />
                <circle cx="2" cy="0" r="7" fill="#e8869d" />
                <path d="M-2 -1 q4 -4 8 0 q-4 3 -8 0" fill="#f6b3c3" />
              </g>
            )}
          </g>
        </g>

        {/* sleepy Zz */}
        {mood === 'break' && (
          <g className="sm-zz" fill="#b9a3ad" fontFamily="'Playfair Display', Georgia, serif" fontWeight="700">
            <text x="122" y="30" fontSize="16">z</text>
            <text x="134" y="18" fontSize="12">z</text>
          </g>
        )}
        {/* sparkles */}
        {happy && (
          <g className="sm-sparkles" fill="#f2b6c4">
            <path d="M140 30 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" />
            <path d="M176 66 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" />
            <path d="M40 30 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" />
          </g>
        )}
      </svg>
    </figure>
  );
}
