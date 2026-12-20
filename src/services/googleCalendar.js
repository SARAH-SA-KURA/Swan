// Google Calendar: talks to Google through the desktop app (electron/googleCalendar.js),
// which holds the access. The OAuth client below is a Google "Desktop app" client: Google
// treats its secret as not confidential for installed apps. Put them in .env:
//   VITE_GOOGLE_CLIENT_ID=....apps.googleusercontent.com
//   VITE_GOOGLE_CLIENT_SECRET=GOCSPX-...
import { dateKey } from '../utils/helpers';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const CLIENT_SECRET = import.meta.env.VITE_GOOGLE_CLIENT_SECRET || '';
const api = () => (typeof window !== 'undefined' ? (window.__swanGcal || window.electronAPI?.gcal) : null);

// Desktop app only (and set up with a Google client)
export const gcalAvailable = () => !!api() && (!!window.__swanGcal || (!!CLIENT_ID && !!CLIENT_SECRET));
export const gcalNeedsDesktop = () => !api();

function friendly(msg = '') {
  if (msg === 'cancelled') return 'Connecting was cancelled.';
  if (msg === 'not-connected') return 'Google Calendar is not connected anymore. Connect it again in Settings.';
  if (/access_denied/i.test(msg)) return 'Google did not give access.';
  if (/insufficient|scope/i.test(msg)) return 'Swan needs permission for your calendar. Connect again and tick the calendar boxes.';
  if (/fetch failed|network|ENOTFOUND|ECONN/i.test(msg)) return 'No internet connection.';
  return msg || 'Something went wrong with Google Calendar.';
}

export class GcalError extends Error {
  constructor(raw) { super(friendly(raw)); this.raw = raw; }
}

export async function connect() {
  const r = await api().connect(CLIENT_ID, CLIENT_SECRET);
  if (r?.error) throw new GcalError(r.error);
  return r; // { email }
}
export const cancelConnect = () => api()?.cancel();
export async function status() {
  try { return (await api()?.status()) || { connected: false }; } catch { return { connected: false }; }
}
export const disconnect = () => api()?.disconnect();

async function call(method, path, query, body) {
  const r = await api().request(method, path, query, body);
  if (r?.error) throw new GcalError(r.error);
  return r?.data;
}

// Calendars ticked in Google Calendar (school, work, birthdays...)
async function listCalendars() {
  const data = await call('GET', '/calendar/v3/users/me/calendarList', { minAccessRole: 'reader' });
  return (data?.items || [])
    .filter(c => c.selected || c.primary)
    .map(c => ({ id: c.id, name: c.summaryOverride || c.summary, color: c.backgroundColor || '#7f8f9a', primary: !!c.primary }));
}

const pad = (n) => String(n).padStart(2, '0');

function toSwanEvents(ev, cal) {
  if (ev.status === 'cancelled') return [];
  const base = {
    gid: ev.id,
    calendarId: cal.id,
    calendarName: cal.name,
    title: ev.summary || '(No title)',
    color: cal.color,
    link: ev.htmlLink || '',
    google: true,
  };
  if (ev.start?.dateTime) {
    const start = new Date(ev.start.dateTime);
    const end = ev.end?.dateTime ? new Date(ev.end.dateTime) : null;
    return [{
      ...base,
      id: `g:${cal.id}:${ev.id}`,
      date: dateKey(start),
      time: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
      endTime: end ? `${pad(end.getHours())}:${pad(end.getMinutes())}` : '',
    }];
  }
  // All-day (maybe several days): one entry per day, at most two weeks
  const out = [];
  const first = new Date(ev.start.date + 'T00:00');
  const last = new Date((ev.end?.date || ev.start.date) + 'T00:00');
  for (let d = new Date(first), i = 0; (d < last || i === 0) && i < 14; d.setDate(d.getDate() + 1), i++) {
    out.push({ ...base, id: `g:${cal.id}:${ev.id}:${i}`, date: dateKey(d), time: '', endTime: '' });
  }
  return out;
}

// Every event between two dates, from all ticked calendars
export async function listEvents(from, to) {
  const cals = await listCalendars();
  const lists = await Promise.all(cals.map(async (cal) => {
    try {
      const data = await call('GET', `/calendar/v3/calendars/${encodeURIComponent(cal.id)}/events`, {
        timeMin: from.toISOString(), timeMax: to.toISOString(),
        singleEvents: 'true', orderBy: 'startTime', maxResults: '250',
      });
      return (data?.items || []).flatMap(ev => toSwanEvents(ev, cal));
    } catch (err) {
      if (err.raw === 'not-connected') throw err;
      return []; // one calendar failing shouldn't hide the others
    }
  }));
  return lists.flat();
}

// A Swan event → your main Google calendar. Timed events last one hour.
export async function createEvent({ title, date, time }) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let start;
  let end;
  if (time) {
    const s = new Date(`${date}T${time}`);
    const e = new Date(s.getTime() + 60 * 60000);
    const local = (d) => `${dateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
    start = { dateTime: local(s), timeZone: tz };
    end = { dateTime: local(e), timeZone: tz };
  } else {
    const next = new Date(`${date}T00:00`);
    next.setDate(next.getDate() + 1);
    start = { date };
    end = { date: dateKey(next) };
  }
  const data = await call('POST', '/calendar/v3/calendars/primary/events', null, {
    summary: title, start, end, description: 'Added from Swan',
  });
  return data?.id;
}

export async function deleteEvent(gid) {
  try {
    await call('DELETE', `/calendar/v3/calendars/primary/events/${encodeURIComponent(gid)}`);
  } catch (err) {
    if (!/404|410|deleted/i.test(err.raw || '')) throw err; // already gone is fine
  }
}
