import { todayStr } from './helpers';

// Aladhan calculation method 21 = Morocco (Ministry of Habous and Islamic Affairs)
const METHOD = 21;
const CACHE_KEY = 'prayerTimesDaily';
const COORDS_KEY = 'prayerCoords';
const MECCA = { lat: 21.4225, lon: 39.8262 };

function getPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 10000, maximumAge: 6 * 60 * 60 * 1000 },
    );
  });
}

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

// Returns { timings, fallback } for today. Cached per day, so times refresh every day.
// fallback = true when no location is available and Mecca times are shown.
let inflight = null;
export function getTodayPrayerTimes() {
  const today = todayStr();
  const cached = readJSON(CACHE_KEY);
  if (cached?.date === today && cached.timings) {
    return Promise.resolve({ timings: cached.timings, fallback: !!cached.fallback });
  }
  if (inflight) return inflight;

  inflight = (async () => {
    let coords = await getPosition();
    if (coords) localStorage.setItem(COORDS_KEY, JSON.stringify(coords));
    else coords = readJSON(COORDS_KEY);
    const fallback = !coords;
    const { lat, lon } = coords || MECCA;

    const [y, m, d] = today.split('-');
    const res = await fetch(`https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=${lat}&longitude=${lon}&method=${METHOD}`);
    const data = await res.json();
    if (data.code !== 200) throw new Error('Prayer times unavailable');

    const timings = data.data.timings;
    localStorage.setItem(CACHE_KEY, JSON.stringify({ date: today, timings, fallback }));
    return { timings, fallback };
  })().finally(() => { inflight = null; });

  return inflight;
}
