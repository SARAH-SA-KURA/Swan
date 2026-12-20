import { useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import * as gcal from '../services/googleCalendar';

const monthKey = (year, month) => `${year}-${String(month + 1).padStart(2, '0')}`;

// Google Calendar connection and events, shared by Settings and the Planner.
// Events are kept per month so the Planner shows them instantly, even offline.
export function useGoogleCalendar() {
  const available = gcal.gcalAvailable();
  const [account, setAccount] = useLocalStorage('gcalAccount', null); // { email, canWrite }
  const [cache, setCache] = useLocalStorage('gcalEvents', {});        // { '2026-11': [events] }
  const [sendNew, setSendNew] = useLocalStorage('gcalSendNew', true);  // add new Swan events to Google
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Stay in step with the access saved by the desktop app
  useEffect(() => {
    if (!available) return undefined;
    let alive = true;
    gcal.status().then((s) => {
      if (!alive) return;
      setAccount(prev => {
        if (!s.connected) return null;
        if (prev?.email === s.email && prev?.canWrite === s.canWrite) return prev;
        return { email: s.email, canWrite: s.canWrite };
      });
    });
    return () => { alive = false; };
  }, [available, setAccount]);

  const fail = useCallback((err) => {
    if (err?.raw === 'not-connected') { setAccount(null); setCache({}); }
    if (err?.raw !== 'cancelled') setError(err?.message || 'Something went wrong with Google Calendar.');
  }, [setAccount, setCache]);

  const loadMonth = useCallback(async (year, month) => {
    if (!available) return;
    setError('');
    try {
      const events = await gcal.listEvents(new Date(year, month, 1), new Date(year, month + 1, 1));
      setCache((prev) => {
        // keep only a few months around
        const keys = Object.keys(prev).sort().slice(-5);
        const kept = Object.fromEntries(keys.map(k => [k, prev[k]]));
        return { ...kept, [monthKey(year, month)]: events };
      });
    } catch (err) {
      fail(err);
    }
  }, [available, setCache, fail]);

  const connect = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const r = await gcal.connect();
      const s = await gcal.status();
      setAccount({ email: r.email, canWrite: s.canWrite });
      const now = new Date();
      loadMonth(now.getFullYear(), now.getMonth());
      return true;
    } catch (err) {
      fail(err);
      return false;
    } finally {
      setBusy(false);
    }
  }, [setAccount, loadMonth, fail]);

  const disconnect = useCallback(async () => {
    await gcal.disconnect();
    setAccount(null);
    setCache({});
  }, [setAccount, setCache]);

  const eventsOn = useCallback((date) => (cache[date.slice(0, 7)] || []).filter(e => e.date === date), [cache]);

  const createEvent = useCallback(async (ev) => {
    try { return await gcal.createEvent(ev); } catch (err) { fail(err); return null; }
  }, [fail]);

  const deleteEvent = useCallback(async (gid) => {
    try { await gcal.deleteEvent(gid); return true; } catch (err) { fail(err); return false; }
  }, [fail]);

  return {
    available, cache,
    needsDesktop: gcal.gcalNeedsDesktop(),
    connected: !!account,
    account,
    busy,
    error,
    setError,
    sendNew,
    setSendNew,
    connect,
    cancelConnect: gcal.cancelConnect,
    disconnect,
    loadMonth,
    eventsOn,
    createEvent,
    deleteEvent,
  };
}
