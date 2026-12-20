import sharks from '../../assets/deco/deco-sharks.png';
import whaleshark from '../../assets/deco/deco-whaleshark.png';
import turtle from '../../assets/deco/deco-turtle.png';
import scream from '../../assets/deco/deco-scream.png';
import coldDuck from '../../assets/deco/deco-cold-duck.png';
import ducksDesk from '../../assets/deco/deco-ducks-desk.png';

// A small sea-animal drawing tucked into a card's corner, so empty cards feel alive.
// corner: 'br' (bottom right, default) | 'bl' | 'tr'
const ART = { sharks, whaleshark, turtle, scream, coldDuck, ducksDesk };

export default function CardDeco({ name, corner = 'br', size = 80, style }) {
  const src = ART[name];
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable="false"
      className={`card-deco card-deco--${corner} card-deco--${name}`}
      style={{ width: size, ...style }}
    />
  );
}
