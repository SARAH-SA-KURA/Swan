import { useState, useMemo, useEffect, useRef } from 'react';
import { useAgenda } from '../../hooks/useAgenda';
import Subjects from '../Planner/Subjects';
import { useGoogleCalendar } from '../../hooks/useGoogleCalendar';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { todayStr, getYesterday, dateKey } from '../../utils/helpers';
import { toHijri } from '../../utils/hijri';
import { GREETING_VIBES, QUOTES, AYAHS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import Sticker from '../shared/Sticker';
import CardDeco from '../shared/CardDeco';
import ProgressRing from '../shared/ProgressRing';
import { getTodayPrayerTimes } from '../../utils/prayerTimes';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { tasksForDay, addManualTask, toggleTaskDone } from '../../utils/dailyFlow';

export default function Dashboard({ onNavigate = () => {} }) {
  const {
    habits, habitLog, toggleHabitDay,
    focusData,
    sleepData, waterData, waterTarget, addWater, removeWater,
    calEvents, focusRunning,
    dailyFlowData: rawFlow, setDailyFlowData,
  } = useApp();
  const { accent, accent2, accentDark, accentRgb } = useTheme();
  const today = todayStr();
  const yesterday = getYesterday();
  const now = new Date();
  const { user } = useAuth();
  const nickname = user?.name || '';

  // Greeting: "{hello}, {nickname}" + a fun line, in the vibe the user picked (cute or bold)
  const [vibe, setVibe] = useLocalStorage('greetingVibe', 'cute');
  const hour = now.getHours();
  const period = hour >= 22 || hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const [pick] = useState(() => [Math.random(), Math.random()]); // stays the same while you're on the page
  const set = (GREETING_VIBES[vibe] || GREETING_VIBES.cute)[period];
  const hello = set.hello[Math.floor(pick[0] * set.hello.length)];
  const funLine = set.lines[Math.floor(pick[1] * set.lines.length)];
  const greetingTitle = `${hello}${nickname ? `, ${nickname}` : ''}${period === 'night' && hello === 'Still up' ? '?' : ''}`;
  const quote = QUOTES[Math.floor(Date.now() / 86400000) % QUOTES.length];
  const ayah = AYAHS[Math.floor(Date.now() / 10800000) % AYAHS.length]; // rotates every 3h

  // Stats
  const todayFocus = focusData[today] || 0;
  const focusHrs = Math.floor(todayFocus / 3600);
  const focusMins = Math.floor((todayFocus % 3600) / 60);
  const todayWater = waterData[today] || 0;
  const waterPct = Math.min((todayWater / waterTarget) * 100, 100);
  const todaySleep = sleepData[today] || sleepData[yesterday];
  const sleepHrs = todaySleep ? todaySleep.hours || 0 : 0;
  const habitsDoneToday = useMemo(() => habits.filter(h => habitLog[`${h.id}_${today}`]).length, [habits, habitLog, today]);
  const habitsTotal = habits.length;
  const habitPct = habitsTotal ? Math.round((habitsDoneToday / habitsTotal) * 100) : 0;

  // Weekly focus
  const weekFocus = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); sum += focusData[dateKey(d)] || 0; }
    return sum;
  }, [focusData]);

  // Week number
  const weekNum = Math.ceil(((now - new Date(now.getFullYear(), 0, 1)) / 86400000 + 1) / 7);
  const quarter = Math.ceil((now.getMonth() + 1) / 3);

  // Best streak
  const bestStreak = useMemo(() => {
    let best = { streak: 0, name: '' };
    habits.forEach(h => {
      let streak = 0;
      const d = new Date();
      while (habitLog[`${h.id}_${dateKey(d)}`]) { streak++; d.setDate(d.getDate() - 1); }
      if (streak > best.streak) best = { streak, name: h.name };
    });
    return best;
  }, [habits, habitLog]);

  // Hijri + Ramadan
  const hijri = toHijri(now);
  const isRamadan = hijri.month === 9;

  // Today's events
  const google = useGoogleCalendar();
  const {data: dailyFlowData, events, flip} = useAgenda(google, rawFlow, calEvents, today);
  const todayEvents = events.filter(e => e.date === today);

  // Chart tab
  const [chartTab, setChartTab] = useState('tasks');


  return (
    <div>
      {/* ── GREETING (no card) ── */}
      <header className="dash-greeting">
        <div style={{ minWidth: 0 }}>
          <h1 className="dash-greeting-title">{greetingTitle} <Sticker name={set.sticker} className="dash-greeting-sticker" /></h1>
          <p className="dash-greeting-line">{funLine}</p>
          <div className="dash-greeting-meta">
            <span>Week {weekNum} / 52</span>
            <span aria-hidden="true">·</span>
            <span>Q{quarter}</span>
            {focusRunning && <span className="dash-greeting-pill"><Sticker name="swan" size="14px" /> focusing</span>}
          </div>
        </div>
        <div className="dash-vibe" role="radiogroup" aria-label="Greeting style">
          <button type="button" role="radio" aria-checked={vibe === 'cute'} className={vibe === 'cute' ? 'on' : ''} onClick={() => setVibe('cute')}><Sticker name="flower" size="15px" /> Cute</button>
          <button type="button" role="radio" aria-checked={vibe === 'bold'} className={vibe === 'bold' ? 'on' : ''} onClick={() => setVibe('bold')}><Sticker name="bolt" size="15px" /> Bold</button>
        </div>
      </header>

      {/* ── HERO ZONE ── */}
      <div className="dash-hero-row">
        {/* Daily Dhikr */}
        <div className="hero-dhikr-card" style={{ background: accentDark, margin: 0 }}>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.72)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>DAILY DHIKR</div>
          <div className="dhikr-arabic">{ayah.arabic}</div>
          <div className="dhikr-meaning">{ayah.translation}</div>
        </div>

        {/* Ramadan / Quote Card */}
        {isRamadan ? (
          <div className="dash-card" style={{ margin: 0, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: 28 }}>&#127769;</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 600, margin: '8px 0' }}>Ramadan</div>
            <div style={{ fontSize: 13, color: 'var(--text2)' }}>Day {hijri.day} of 30</div>
            <div style={{ height: 4, background: 'var(--bg4)', borderRadius: 2, marginTop: 8 }}>
              <div style={{ height: '100%', width: `${(hijri.day / 30) * 100}%`, background: 'var(--gold)', borderRadius: 2 }} />
            </div>
          </div>
        ) : (
          <div className="dash-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <p style={{ fontSize: 14, color: 'var(--text2)', fontStyle: 'italic', lineHeight: 1.6 }}>"{quote.text}"</p>
            <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 8 }}>&mdash; {quote.author}</p>
          </div>
        )}
      </div>

      {/* ── STATS ROW ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 16 }}>
        <StatCard label="FOCUS" value={focusHrs > 0 ? `${focusHrs}h ${focusMins}m` : `${focusMins}m`} sub={`this week: ${Math.floor(weekFocus / 3600)}h`} color={accent} progress={Math.min(todayFocus / 7200 * 100, 100)} />
        <StatCard label="HABITS" value={`${habitsDoneToday}/${habitsTotal}`} sub={`${habitPct}% complete`} color="var(--green)" progress={habitPct} />
        <StatCard label="SLEEP" value={`${sleepHrs}h`} sub={`last night`} color="var(--gold)" progress={Math.min(sleepHrs / 9 * 100, 100)} />
        <StatCard label="WATER" value={`${todayWater}/${waterTarget}`} sub="glasses" color="var(--blue)" progress={waterPct}
          actions={(
            <>
              <button className="stat-step" onClick={() => removeWater(today)} aria-label="Remove a glass of water" disabled={todayWater === 0}>&minus;</button>
              <button className="stat-step" onClick={() => addWater(today)} aria-label="Add a glass of water">+</button>
            </>
          )} />
        <StatCard label="BEST STREAK" value={bestStreak.streak || '0'} sub={bestStreak.name || 'no habits'} color={accent2} progress={Math.min(bestStreak.streak / 30 * 100, 100)} />
      </div>

      {/* ── TODAY: Tasks + Habits + Prayers ── */}
      <div className="dash-row-today">
        <DashTasksCard flip={flip}
          today={today}
          dailyFlowData={dailyFlowData}
          setDailyFlowData={setDailyFlowData}
          onOpen={() => onNavigate('planner')}
        />

        {/* Habits Today */}
        <div className="dash-card has-deco" style={{ margin: 0 }}>
          <CardDeco name="sharks" corner="br" size={58} />
          <DashCardHeader title="Habits Today" onOpen={() => onNavigate('habits')} />
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12, position: 'relative' }}>
            <ProgressRing radius={45} stroke={5} progress={habitPct} color="var(--green)" />
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
              <span style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--green)' }}>{habitPct}%</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 160, overflowY: 'auto' }}>
            {habits.map(h => {
              const done = habitLog[`${h.id}_${today}`];
              return (
                <div key={h.id} onClick={() => toggleHabitDay(h.id, today)} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer', padding: '3px 0' }}>
                  <span style={{ width: 14, height: 14, borderRadius: '50%', border: `2px solid ${done ? h.color : 'var(--border3)'}`, background: done ? h.color : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, color: '#fff', flexShrink: 0 }}>
                    {done && '✓'}
                  </span>
                  <span style={{ color: done ? 'var(--text)' : 'var(--text2)', flex: 1 }}>{h.name}</span>
                </div>
              );
            })}
            {habits.length === 0 && <p style={{ color: 'var(--text3)', fontSize: 12 }}>No habits yet</p>}
          </div>
        </div>

        {/* Prayer Times Card */}
        <DashPrayerCard accentDark={accentDark} accentRgb={accentRgb} today={today} />
      </div>

      {/* ── WEEK: Chart + Today's events ── */}
      <div className="dash-row-week">
        <div className="dash-card" style={{ margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem' }}>Weekly Activity</h3>
            <div style={{ display: 'flex', gap: 4 }}>
              {['tasks', 'focus', 'sleep', 'habits'].map(t => (
                <button key={t} className={`task-filter${chartTab === t ? ' active' : ''}`} onClick={() => setChartTab(t)} style={{ fontSize: 10, padding: '3px 8px' }}>
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <Subjects compact />
          <WeeklyChart dailyFlowData={dailyFlowData} type={chartTab} focusData={focusData} sleepData={sleepData} habits={habits} habitLog={habitLog} accent={accent} />
        </div>

        <div className="dash-card has-deco" style={{ margin: 0 }}>
          <CardDeco name="whaleshark" corner="br" size={84} />
          <DashCardHeader title="Today's Events" onOpen={() => onNavigate('planner')} />
          {google.error && <p role="alert">{google.error}</p>}
          {todayEvents.length === 0 ? (
            <p style={{ fontSize: 12, color: 'var(--text3)' }}>No events today</p>
          ) : todayEvents.map(ev => (
            <div key={ev.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0', fontSize: 13 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: ev.color || 'var(--accent)', flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{ev.title}</span>
              {ev.time && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text3)' }}>{ev.time}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Card header with an "open page" link ── */
function DashCardHeader({ title, onOpen, extra }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
      <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem' }}>{title}</h3>
      <span style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        {extra}
        <button className="dash-open-link" onClick={onOpen}>Open &rarr;</button>
      </span>
    </div>
  );
}

/* ── Today's Daily Flow tasks ── */
function DashTasksCard({ flip, today, dailyFlowData, setDailyFlowData, onOpen }) {
  const [newTask, setNewTask] = useState('');
  const tasks = tasksForDay(dailyFlowData?.[today]);
  const done = tasks.filter(t => t.done).length;

  const add = (e) => {
    e.preventDefault();
    const name = newTask.trim();
    if (!name) return;
    setDailyFlowData(prev => addManualTask(prev || {}, today, name));
    setNewTask('');
  };

  return (
    <div className="dash-card has-deco" style={{ margin: 0, display: 'flex', flexDirection: 'column' }}>
      <CardDeco name="scream" corner="br" size={70} style={{ bottom: 60 }} />
      <DashCardHeader
        title="Today's Tasks"
        onOpen={onOpen}
        extra={tasks.length > 0 && <span style={{ fontSize: 12, color: 'var(--text3)' }}>{done}/{tasks.length}</span>}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 210, overflowY: 'auto', flex: 1 }}>
        {tasks.map(t => (
          <div
            key={`${t.folderId}_${t.id}`}
            onClick={() => t.linked ? flip(t.id) : setDailyFlowData(prev => toggleTaskDone(prev, today, t.folderId, t.id))}
            style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', padding: '4px 0', paddingLeft: t.isSubtask ? 20 : 0 }}
          >
            <span style={{ width: 15, height: 15, borderRadius: 4, border: `2px solid ${t.done ? (t.color || 'var(--accent)') : 'var(--border3)'}`, background: t.done ? (t.color || 'var(--accent)') : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, color: '#fff', flexShrink: 0 }}>
              {t.done && '✓'}
            </span>
            <span style={{ flex: 1, color: t.done ? 'var(--text3)' : 'var(--text)', textDecoration: t.done ? 'line-through' : 'none' }}>{t.name}</span>
          </div>
        ))}
        {tasks.length === 0 && <p style={{ color: 'var(--text3)', fontSize: 12 }}>Nothing planned yet. Add your first task for today.</p>}
      </div>
      <form onSubmit={add} style={{ display: 'flex', gap: 6, marginTop: 10 }}>
        <input
          value={newTask}
          onChange={e => setNewTask(e.target.value)}
          placeholder="Add a task..."
          aria-label="New task for today"
          style={{ flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg2)', color: 'var(--text)', fontSize: 12, outline: 'none' }}
        />
        <button type="submit" className="btn btn-primary" disabled={!newTask.trim()} style={{ padding: '6px 12px', fontSize: 12 }}>Add</button>
      </form>
    </div>
  );
}

/* ── Stat Card ── */
function StatCard({ label, value, sub, color, progress, actions }) {
  return (
    <div className="stat-card" style={{ textAlign: 'left', position: 'relative', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
        {actions && <div style={{ display: 'flex', gap: 4 }}>{actions}</div>}
      </div>
      <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--font-heading)', color }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{sub}</div>
      <div style={{ height: 3, background: 'var(--bg4)', borderRadius: 2, marginTop: 8 }}>
        <div style={{ height: '100%', width: `${Math.min(progress, 100)}%`, background: color, borderRadius: 2, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}

/* ── Weekly Chart ── */
function WeeklyChart({ dailyFlowData, type, focusData, sleepData, habits, habitLog, accent }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width = canvas.offsetWidth * 2;
    const h = canvas.height = 240;
    ctx.clearRect(0, 0, w, h);

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = dateKey(d);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
      let val = 0;
      if (type === 'tasks') {
        const tasks = tasksForDay(dailyFlowData?.[ds]);
        val = tasks.length ? 100 * tasks.filter(t => t.done).length / tasks.length : 0;
      } else if (type === 'focus') val = (focusData[ds] || 0) / 3600;
      else if (type === 'sleep') val = sleepData[ds]?.hours || 0;
      else { const total = habits.length || 1; const done = habits.filter(hb => habitLog[`${hb.id}_${ds}`]).length; val = (done / total) * 100; }
      days.push({ label, val });
    }

    const maxVal = Math.max(...days.map(d => d.val), ['tasks','habits'].includes(type) ? 100 : 1);
    const padX = 40, padY = 20, padB = 30;
    const chartW = w - padX * 2, chartH = h - padY - padB;
    const color = type === 'focus' ? accent : type === 'sleep' ? '#7a5a8a' : '#c4b5fd';

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padY + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(w - padX, y); ctx.stroke();
    }

    // Draw smooth line
    const points = days.map((d, i) => ({ x: padX + (chartW / 6) * i, y: padY + chartH - (d.val / maxVal) * chartH }));
    if (points.length > 1) {
      // Gradient fill
      const grad = ctx.createLinearGradient(0, padY, 0, h - padB);
      grad.addColorStop(0, color + '40');
      grad.addColorStop(1, color + '00');
      ctx.beginPath();
      ctx.moveTo(points[0].x, h - padB);
      ctx.lineTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const cp1x = (points[i - 1].x + points[i].x) / 2;
        ctx.bezierCurveTo(cp1x, points[i - 1].y, cp1x, points[i].y, points[i].x, points[i].y);
      }
      ctx.lineTo(points[points.length - 1].x, h - padB);
      ctx.fillStyle = grad; ctx.fill();

      // Line
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const cp1x = (points[i - 1].x + points[i].x) / 2;
        ctx.bezierCurveTo(cp1x, points[i - 1].y, cp1x, points[i].y, points[i].x, points[i].y);
      }
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();

      // Points
      points.forEach((p, i) => {
        ctx.beginPath(); ctx.arc(p.x, p.y, i === 6 ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = i === 6 ? '#fff' : color; ctx.fill();
        if (i === 6) { ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); }
      });
    }

    // X labels
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '18px DM Sans'; ctx.textAlign = 'center';
    days.forEach((d, i) => ctx.fillText(d.label, padX + (chartW / 6) * i, h - 6));

    // Y labels
    ctx.textAlign = 'right'; ctx.font = '16px DM Sans';
    for (let i = 0; i <= 4; i++) {
      const val = ((4 - i) / 4 * maxVal).toFixed(['tasks','habits'].includes(type) ? 0 : 1);
      ctx.fillText(['tasks','habits'].includes(type) ? val + '%' : val + (type === 'focus' ? 'h' : 'h'), padX - 6, padY + (chartH / 4) * i + 5);
    }
  }, [dailyFlowData, type, focusData, sleepData, habits, habitLog, accent]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: 120 }} />;
}

/* ── Dashboard Prayer Card ── */
function DashPrayerCard({ accentDark, accentRgb, today }) {
  // Same log the Prayers page "Tracker" tab uses, so ticks show up in both places
  const [prayerLog, setPrayerLog] = useLocalStorage('prayerCompletionLog', {});
  const todayLog = prayerLog[today] || {};
  const prayedCount = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].filter(n => todayLog[n]).length;
  const togglePrayed = (name) => setPrayerLog(prev => {
    const dayLog = prev[today] || {};
    return { ...prev, [today]: { ...dayLog, [name]: !dayLog[name] } };
  });
  const [prayers, setPrayers] = useState(null);
  const [nextPrayer, setNextPrayer] = useState(null);
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    getTodayPrayerTimes()
      .then(({ timings }) => { setPrayers(timings); findNext(timings); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!prayers || !nextPrayer) return;
    const timer = setInterval(() => {
      const [h, m] = prayers[nextPrayer].split(':').map(Number);
      const target = new Date(); target.setHours(h, m, 0, 0);
      // After Isha the next prayer is tomorrow's Fajr
      const [ih, im] = prayers.Isha.split(':').map(Number);
      const nowD = new Date();
      if (nextPrayer === 'Fajr' && nowD.getHours() * 60 + nowD.getMinutes() >= ih * 60 + im) target.setDate(target.getDate() + 1);
      const diff = target - new Date();
      if (diff <= 0) { findNext(prayers); return; }
      const hh = Math.floor(diff / 3600000); const mm = Math.floor((diff % 3600000) / 60000); const ss = Math.floor((diff % 60000) / 1000);
      setCountdown(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`);
    }, 1000);
    return () => clearInterval(timer);
  }, [prayers, nextPrayer]);

  const findNext = (times) => {
    const now = new Date(); const nowMins = now.getHours() * 60 + now.getMinutes();
    for (const name of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
      const [h, m] = times[name].split(':').map(Number);
      if (h * 60 + m > nowMins) { setNextPrayer(name); return; }
    }
    setNextPrayer('Fajr');
  };

  const prayerList = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

  return (
    <div className="dash-card" style={{ background: accentDark, color: '#fff', border: `1px solid rgba(${accentRgb},0.3)`, margin: 0 }}>
      {prayers ? (
        <>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>NEXT PRAYER</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.3rem', fontWeight: 700, marginTop: 4 }}>{nextPrayer}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', color: 'var(--gold-on-dark, var(--gold))', marginTop: 4 }}>{countdown}</div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.55)', marginBottom: 10 }}>REMAINING &middot; {prayedCount}/5 PRAYED</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {prayerList.map(name => {
              const isPast = prayers[name] && (() => { const [h, m] = prayers[name].split(':').map(Number); return h * 60 + m <= new Date().getHours() * 60 + new Date().getMinutes(); })();
              const trackable = name !== 'Sunrise';
              const prayed = trackable && !!todayLog[name];
              const isNext = name === nextPrayer;
              return (
                <button
                  key={name}
                  type="button"
                  className="dash-prayer-row"
                  disabled={!trackable}
                  onClick={() => togglePrayed(name)}
                  aria-pressed={trackable ? prayed : undefined}
                  title={trackable ? (prayed ? `Unmark ${name}` : `Mark ${name} as prayed`) : undefined}
                  style={{ opacity: isPast && !isNext ? 0.7 : 1 }}
                >
                  {trackable ? (
                    <span style={{ width: 15, height: 15, borderRadius: '50%', border: `1.5px solid ${prayed ? 'var(--gold-on-dark, var(--gold))' : 'rgba(255,255,255,0.45)'}`, background: prayed ? 'var(--gold-on-dark, var(--gold))' : 'transparent', color: accentDark, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 800, flexShrink: 0 }}>
                      {prayed && '✓'}
                    </span>
                  ) : <span style={{ width: 15, flexShrink: 0 }} />}
                  <span style={{ flex: 1, textAlign: 'left', textDecoration: prayed ? 'line-through' : 'none' }}>{name}</span>
                  {isNext && <span style={{ fontSize: 9, color: 'var(--gold-on-dark, var(--gold))', fontWeight: 700 }}>NEXT</span>}
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{prayers[name]}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div style={{ textAlign: 'center', padding: 20, color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>Loading prayers...</div>
      )}
    </div>
  );
}

