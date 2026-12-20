import Sticker from '../shared/Sticker';
import duckLaptop from '../../assets/deco/focus-duck-laptop.png';
import gooseCoffee from '../../assets/deco/focus-goose-coffee.png';

// The Focus page buddy: the "ProDuckTive" duck while you work,
// the goose with its coffee when you're on a break (or about to start).
// mood: 'idle' | 'focus' | 'break' | 'done'
const LINES = {
  idle: 'Ready when you are',
  focus: 'Shh… deep focus',
  break: 'Coffee break',
  done: 'You did it!',
};

export default function FocusBuddy({ mood = 'idle' }) {
  const working = mood === 'focus' || mood === 'done';
  return (
    <figure className={`swan-mascot focus-buddy is-${mood}`} aria-label={LINES[mood]}>
      <div className="swan-mascot-bubble" aria-hidden="true">
        {LINES[mood]}
        {mood === 'break' && <Sticker name="coffee" size="15px" />}
        {mood === 'done' && <Sticker name="flower" size="15px" />}
      </div>
      <div className="focus-buddy-art">
        <img
          src={working ? duckLaptop : gooseCoffee}
          alt=""
          draggable="false"
          className={working ? 'focus-buddy-duck' : 'focus-buddy-goose'}
        />
        {mood === 'done' && (
          <span className="focus-buddy-sparkles" aria-hidden="true">
            <i /><i /><i />
          </span>
        )}
      </div>
    </figure>
  );
}
