import { useEffect, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { agenda } from '../utils/agenda';

export function useAgenda(google, flow, local, date) {
  const { connected, account, cache, loadMonth } = google;
  const [checks, setChecks] = useLocalStorage('swanStudyChecks', {});
  const owner = account?.email || 'local';
  const month = date.slice(0, 7);
  useEffect(() => {
    if (!connected) return;
    const [y,m] = month.split('-').map(Number);
    const refresh = () => loadMonth(y, m - 1);
    refresh();
    const timer = setInterval(refresh, 600000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [connected, owner, loadMonth, month]);
  const view = useMemo(() => agenda(flow, local, connected ? cache : {}, checks[owner] || {}),
    [flow, local, connected, cache, checks, owner]);
  function flip(id) {
    setChecks(all => ({ ...all, [owner]: { ...all[owner], [id]: !all[owner]?.[id] } }));
  }
  return { ...view, flip };
}
