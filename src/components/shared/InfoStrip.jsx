import { useState, useEffect } from 'react';
import { AYAHS, ALLAH_NAMES } from '../../utils/constants';

export default function InfoStrip() {
  const [ayahIdx, setAyahIdx] = useState(0);
  const [nameIdx, setNameIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setAyahIdx(i => (i + 1) % AYAHS.length);
      setNameIdx(i => (i + 1) % ALLAH_NAMES.length);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const ayah = AYAHS[ayahIdx];
  const name = ALLAH_NAMES[nameIdx];

  return (
    <div className="info-strip">
      <span className="ayah-text">{ayah.arabic}</span>
      <span style={{ color: 'var(--text3)' }}>&mdash; {ayah.ref}</span>
      <span style={{ flex: 1 }} />
      <span className="name-text">{name.arabic}</span>
      <span style={{ color: 'var(--text3)', fontSize: '10px' }}>{name.meaning}</span>
    </div>
  );
}
