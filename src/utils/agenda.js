// Google events stay intact. Each occurrence has an independent local check.
export function isStudyTask(event) {
  const title = (event.title || '').normalize('NFC').replace(/^[^\p{L}\p{N}\[]+/u, '').trim();
  return /^(?:Concours • |Licence • |Révision du cours du soir$|Réveil • |\[Task\]\s)/i.test(title)
    || /^(?:(?:morning|evening) skincare|Indoor cardio)\b/i.test(title)
    || /^(?:.+?)\s*[-–—•:]\s*(?:Gumroad|Pinterest|Facebook|Reddit|YouTube)\b/i.test(title);
}

export function agenda(flow, local, cache, checked) {
  const sent = new Set(local.map(e => e.googleId).filter(Boolean));
  const data = { ...flow };
  const events = [...local];
  const seen = new Set();
  for (const e of Object.values(cache).flat()) {
    if (!e?.date || !e.id || sent.has(e.gid)) continue;
    const id = e.date + ':' + e.id;
    if (seen.has(id)) continue;
    seen.add(id);
    if (!isStudyTask(e)) {
      events.push(e);
      continue;
    }
    const task = { id, linked: true, name: [e.time, e.title].filter(Boolean).join(' · '), done: !!checked[id] };
    const day = data[e.date] || {};
    if (Array.isArray(day)) data[e.date] = [...day, task];
    else {
      let key = 'Google Calendar';
      while (day[key] && !day[key][0]?.linked) key += ' •';
      data[e.date] = { ...day, [key]: [...(day[key] || []), task] };
    }
  }
  events.sort((a,b) => (a.time || '').localeCompare(b.time || ''));
  return { data, events };
}

