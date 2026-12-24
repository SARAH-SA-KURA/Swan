import coffee5 from '../../assets/deco/focus-goose-coffee.png';
import work5 from '../../assets/deco/focus-duck-laptop.png';
import '../studio5.css';
import {Glass,Mind} from '../Wellness';
import { useState, useMemo, useEffect } from 'react';
import { useAgenda } from '../../hooks/useAgenda';
import '../day.css';
import { useGoogleCalendar } from '../../hooks/useGoogleCalendar';
import { useApp } from '../../context/AppContext';

import { dateKey } from '../../utils/helpers';
import { toHijri } from '../../utils/hijri';
import { QUOTES, AYAHS } from '../../utils/constants';


import CardDeco from '../shared/CardDeco';
import {Rest,Activity} from './Today8';
import {DayGroup,slot} from '../Orbit';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { tasksForDay, addManualTask, toggleTaskDone, carryUnfinishedTasks } from '../../utils/dailyFlow';

export default function Dashboard({ onNavigate = () => {} }) {
  const {
    habits, habitLog, toggleHabitDay,
    focusData,
    sleepData,
    calEvents, focusRunning,
    dailyFlowData: rawFlow, setDailyFlowData,
  } = useApp();

  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    const timer=setInterval(()=>setNow(new Date()),30000);
    return ()=>clearInterval(timer);
  },[]);
  const today=dateKey(now);

  const [vibe, setVibe] = useLocalStorage('greetingVibe', 'cute');
  const hour = now.getHours();
  const period = hour >= 22 || hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const boss=vibe==='bold';
  const greetingTitle=boss?'Let’s do this, boss!':'Good '+(period==='night'?'evening':period)+'!';
  const funLine=boss?['Phone down. One question. Show it who’s boss.','The to-do list looks nervous. Good.','Five minutes. You can negotiate with the sofa later.','Close the tabs, boss. Even CEOs sleep.'][['morning','afternoon','evening','night'].indexOf(period)]
    :({morning:'Coffee first, then we conquer.',afternoon:'One little task. Then a very dramatic stretch.',evening:'A little progress still counts, sleepyhead.',night:'The pillows have requested a meeting.'})[period];
  const quote = QUOTES[Math.floor(Date.now() / 86400000) % QUOTES.length];
  const ayah = AYAHS[Math.floor(Date.now() / 10800000) % AYAHS.length]; // rotates every 3h

  // Stats
  const todayFocus = focusData[today] || 0;
  const focusHrs = Math.floor(todayFocus / 3600);
  const focusMins = Math.floor((todayFocus % 3600) / 60);
  const habitsDoneToday = useMemo(() => habits.filter(h => habitLog[`${h.id}_${today}`]).length, [habits, habitLog, today]);
  const habitsTotal = habits.length;

  // Hijri + Ramadan
  const hijri = toHijri(now);
  const isRamadan = hijri.month === 9;

  // Today's events
  const google = useGoogleCalendar();
  const {data: dailyFlowData, events, flip} = useAgenda(google, rawFlow, calEvents, today);
  const todayEvents = events.filter(e => e.date === today);

  const tasks=tasksForDay(dailyFlowData?.[today]);
  const [attendance]=useLocalStorage('swanAttendance6',{});
  const attended=todayEvents.filter((e,i)=>attendance[today+'|'+(e.id||e.title+i)]).length;
  const finished=tasks.filter(t=>t.done).length;
  return (
    <div>
      {/* ── GREETING (no card) ── */}
      <header className={'hello5'+(boss?' boss5':'')}>
        <button className="salute5" aria-pressed={boss} title="Click to switch the greeting" onClick={()=>setVibe(boss?'cute':'bold')}>
         <span><small>{now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}{focusRunning?' · Focusing':''}</small>
         <strong key={vibe}>{greetingTitle} <i aria-hidden="true">↻</i></strong>
         <span>{funLine}</span></span>
         <img key={String(boss)} src={boss?work5:coffee5} alt=""/>
        </button>
        <div className="verse5"><small>✧　Daily Dhikr{isRamadan?' · Ramadan '+hijri.day:''}</small>
         <p dir="rtl" lang="ar">{ayah.arabic}</p><span>{ayah.translation}</span>
        </div>
        <div className="quote5"><small>Today's quote</small><p>“{quote.text}”</p><span>— {quote.author}</span></div>
      </header>
      <EveningReview today={today} tasks={tasks} setDailyFlowData={setDailyFlowData} />
      <DailyTimeline tasks={tasks} events={todayEvents} habits={habits} habitLog={habitLog} today={today} flip={flip} toggleHabitDay={toggleHabitDay} setDailyFlowData={setDailyFlowData} onNavigate={onNavigate} />
      <div className="dash-row-today">
        <DashTasksCard flip={flip}
          today={today}
          dailyFlowData={dailyFlowData}
          setDailyFlowData={setDailyFlowData}
          onOpen={() => onNavigate('planner')}
        />

        <DayGroup day={today} open={()=>onNavigate('habits')}/>
        <Glass/>
      </div>

      <div className="dash-row-today lower6">
        <Activity open={onNavigate} focus={focusHrs+'h '+focusMins+'m'} rows={[
          {label:'Tasks',value:finished,max:tasks.length,color:'#d77190',page:'planner',next:tasks.filter(t=>!t.done).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'))[0]?.name},
          {label:'Events',value:attended,max:todayEvents.length,color:'#7398da',page:'planner',next:todayEvents.find((e,i)=>!attendance[today+'|'+(e.id||e.title+i)])?.title},
          {label:'Habits',value:habitsDoneToday,max:habitsTotal,color:'#51ac9c',page:'habits',next:habits.filter(h=>!habitLog[h.id+'_'+today]).sort((a,b)=>(slot(a)||'99').localeCompare(slot(b)||'99'))[0]?.name}
        ]}/>
        <DayGroup day={today} events={todayEvents} open={()=>onNavigate('planner')} error={google.error}/>
        <Rest day={today} key={today} entry={sleepData[today]} open={()=>onNavigate('sleep')}/>
      </div>
      <section className="dash-card" style={{ marginTop: 16 }} aria-label="Today's focus summary">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <small style={{ color: 'var(--text3)' }}>TODAY'S FOCUS</small>
            <h3 style={{ marginTop: 6, fontFamily: 'var(--font-heading)' }}>{focusHrs}h {focusMins}m</h3>
            <span style={{ color: 'var(--text3)', fontSize: 12 }}>{focusRunning ? 'Focus session in progress' : 'Your total focused time today'}</span>
          </div>
          <button className="dash-open-link" onClick={() => onNavigate('focus')}>Focus page →</button>
        </div>
      </section>
      <Mind/>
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
  const tasks = tasksForDay(dailyFlowData?.[today]).sort((a,b)=>(a.time||'24:00').localeCompare(b.time||'24:00'));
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
            onClick={() => t.linked ? flip(t.id,t.done) : setDailyFlowData(prev => toggleTaskDone(prev, today, t.folderId, t.id))}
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
/* One chronological overview, without changing the existing task and habit storage. */
function DailyTimeline({ tasks, events, habits, habitLog, today, flip, toggleHabitDay, setDailyFlowData, onNavigate }) {
  const [attendance, setAttendance] = useLocalStorage('swanAttendance6', {});
  const items = [
    ...tasks.map(t => ({
      id: 'task-' + t.folderId + '-' + t.id, name: t.name, time: t.time || '',
      kind: 'Task', done: !!t.done,
      toggle: () => t.linked ? flip(t.id, t.done) : setDailyFlowData(prev => toggleTaskDone(prev, today, t.folderId, t.id))
    })),
    ...habits.map(h => ({
      id: 'habit-' + h.id, name: h.name, time: slot(h) || '',
      kind: 'Habit', done: !!habitLog[h.id + '_' + today],
      toggle: () => toggleHabitDay(h.id, today)
    })),
    ...events.map((e, i) => {
      const key = today + '|' + (e.id || e.title + i);
      return {
        id: 'event-' + key, name: e.title, time: e.time || '',
        kind: 'Event', done: !!attendance[key],
        toggle: () => setAttendance(prev => ({ ...prev, [key]: !prev[key] }))
      };
    })
  ].sort((a,b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
  const completed = items.filter(x => x.done).length;
  return <section className="dash-card" style={{ marginBottom: 16 }} aria-label="Today's timeline">
    <div className="day-line">
      <h3>Today's schedule</h3>
      <button className="dash-open-link" onClick={() => onNavigate('planner')}>Planner →</button>
    </div>
    <p style={{ color: 'var(--text3)', fontSize: 12, marginBottom: 10 }}>{completed} of {items.length} complete · Tasks, events & habits in one place</p>
    <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
      {items.map(item => <label key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 3px', borderBottom: '1px solid var(--border)', cursor: 'pointer', fontSize: 13 }}>
        <time style={{ width: 55, flexShrink: 0, color: 'var(--text3)', fontSize: 12 }}>{item.time || 'Anytime'}</time>
        <input type="checkbox" checked={item.done} onChange={item.toggle} style={{ accentColor: 'var(--accent)' }}/>
        <span style={{ flex: 1, textDecoration: item.done ? 'line-through' : 'none', color: item.done ? 'var(--text3)' : 'var(--text)' }}>{item.name}</span>
        <small style={{ color: 'var(--text3)' }}>{item.kind}</small>
      </label>)}
      {!items.length && <p style={{ color: 'var(--text3)', fontSize: 12 }}>Your schedule is clear. Add a task or habit to begin.</p>}
    </div>
  </section>;
}

function EveningReview({ today, tasks, setDailyFlowData }) {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const unfinished = tasks.filter(t => !t.done);
  const tomorrow = new Date(today + 'T12:00:00');
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextDay = dateKey(tomorrow);
  return <section className="dash-card" style={{ marginBottom: 16 }}>
    <div className="day-line">
      <h3>Evening wrap-up</h3>
      <button className="dash-open-link" onClick={() => setVisible(v => !v)}>{visible ? 'Hide' : 'Review →'}</button>
    </div>
    <p style={{ color: 'var(--text3)', fontSize: 12 }}>{tasks.length - unfinished.length} tasks completed · {unfinished.length} unfinished</p>
    {visible && <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ fontSize: 13 }}>Keep your progress. Move unfinished tasks to tomorrow without deleting today's list.</p>
      <button className="btn btn-primary" disabled={!unfinished.length} onClick={() => {
        setDailyFlowData(prev => carryUnfinishedTasks(prev || {}, today, nextDay));
        setMessage('Unfinished tasks copied to tomorrow. Today’s history is preserved.');
      }}>Carry {unfinished.length} unfinished to tomorrow</button>
      {message && <small role="status" style={{ color: 'var(--text2)' }}>{message}</small>}
    </div>}
  </section>;
}
