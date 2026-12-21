import {Night} from '../Wellness';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../shared/Toast';
import { todayStr, dateKey } from '../../utils/helpers';
import { SLEEP_QUOTES } from '../../utils/constants';

export default function Sleep() {
  const { sleepData, setSleep } = useApp();
  const showToast = useToast();
  const today = todayStr();

  const [bedtime, setBedtime] = useState('');
  const [wakeup, setWakeup] = useState('');

  const quote = SLEEP_QUOTES[Math.floor(Date.now() / 86400000) % SLEEP_QUOTES.length];

  const handleLog = () => {
    if (!bedtime || !wakeup || bedtime===wakeup) return;
    const [bh, bm] = bedtime.split(':').map(Number);
    const [wh, wm] = wakeup.split(':').map(Number);
    let hours = (wh + wm / 60) - (bh + bm / 60);
    if (hours < 0) hours += 24;
    hours = Math.round(hours * 10) / 10;
    if(sleepData[today]&&!confirm("Replace today’s sleep record?"))return;
    setSleep(today, { bedtime, wakeup, hours, date: today });
    showToast(`Logged ${hours}h sleep`, 'success');
    setBedtime('');
    setWakeup('');
  };

  // Last 14 days
  const entries = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = dateKey(d);
    const data = sleepData[ds];
    if (data) entries.push({ date: ds, ...data });
  }

  const avgHours = entries.length ? (entries.reduce((s, e) => s + (e.hours || 0), 0) / entries.length).toFixed(1) : 0;

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Sleep Tracker</h2>
      </div>

      <Night/>
      {quote && (
        <div className="ayah-card" style={{ marginBottom: 20 }}>
          <p style={{ fontSize: 14, color: 'var(--text2)', fontStyle: 'italic' }}>"{quote.text}"</p>
          <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>&mdash; {quote.source}</p>
        </div>
      )}

      {/* Log Form */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', marginBottom: 12 }}>Log Sleep</h3>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Bedtime</label>
            <input type="time" value={bedtime} onChange={e => setBedtime(e.target.value)} style={{ width: 140 }} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Wake up</label>
            <input type="time" value={wakeup} onChange={e => setWakeup(e.target.value)} style={{ width: 140 }} />
          </div>
          <button className="btn btn-primary" onClick={handleLog}>Log</button>
        </div>
      </div>

      {/* Stats */}
      <div className="dash-stats" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-value">{Math.round((sleepData[today]?.hours||0)*100)/100}h</div>
          <div className="stat-label">Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{avgHours}h</div>
          <div className="stat-label">Avg (14 days)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{entries.length}</div>
          <div className="stat-label">Days Logged</div>
        </div>
      </div>

      {/* Sleep Log */}
      <div className="sleep-log">
        {entries.map(e => (
          <div key={e.date} className="sleep-entry">
            <span className="sleep-date">{new Date(e.date + 'T00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            <div className="sleep-bar-container">
              <div className="sleep-bar" style={{ width: `${Math.min((e.hours / 10) * 100, 100)}%`, background: e.hours >= 7 ? 'var(--green)' : e.hours >= 5 ? 'var(--amber)' : 'var(--red)' }} />
            </div>
            <span className="sleep-hours" style={{ color: e.hours >= 7 ? 'var(--green)' : e.hours >= 5 ? 'var(--amber)' : 'var(--red)' }}>
              {Math.round(e.hours*100)/100}h
            </span>
          </div>
        ))}
        {entries.length === 0 && <p style={{ color: 'var(--text3)', textAlign: 'center', padding: 20 }}>No sleep data yet.</p>}
      </div>
    </div>
  );
}
