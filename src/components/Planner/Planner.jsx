import Week from '../Week';
import { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../shared/Toast';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useVoiceTasks } from '../../hooks/useVoiceTasks';
import { useAgenda } from '../../hooks/useAgenda';
import Subjects from '../Planner/Subjects';
import { useGoogleCalendar } from '../../hooks/useGoogleCalendar';
import { dateKey } from '../../utils/helpers';
import CardDeco from '../shared/CardDeco';
import {
  tasksForDay, addManualTask, toggleTaskDone, renameTask, removeTask, removeFolder, addFolder,
} from '../../utils/dailyFlow';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EVENT_COLORS = ['#a84c5f', '#DB7F8E', '#604D53', '#7f8f9a', '#6f8f74', '#c4906a'];

function dayLabel(ds, today) {
  const d = new Date(ds + 'T00:00');
  const t = new Date(today + 'T00:00');
  const diff = Math.round((d - t) / 86400000);
  const full = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  if (diff === 0) return { title: 'Today', sub: full };
  if (diff === 1) return { title: 'Tomorrow', sub: full };
  if (diff === -1) return { title: 'Yesterday', sub: full };
  return { title: d.toLocaleDateString('en-US', { weekday: 'long' }), sub: d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) };
}

export default function Planner({ onNavigate = () => {} }) {
  const { dailyFlowData: rawFlow, setDailyFlowData, calEvents, setCalEvents, addCalEvent, deleteCalEvent, notes } = useApp();
  const google = useGoogleCalendar();
  const showToast = useToast();
  const [aiKey] = useLocalStorage('dailyFlowAiKey', '');
  const today = dateKey(new Date());

  const [night]=useLocalStorage('swanNightPlan',{bed:'22:00',wake:'06:00'});
  const [view,chooseView]=useLocalStorage("swanPlannerView","Month");
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [mode, setMode] = useState('task'); // 'task' | 'event'
  const [text, setText] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventColor, setEventColor] = useState(EVENT_COLORS[0]);
  const [editing, setEditing] = useState(null); // task id
  const [editVal, setEditVal] = useState('');
  const inputRef = useRef(null);

  // Voice results go to the selected day
  const voice = useVoiceTasks({
    aiKey,
    onTasks: (folderName, tasks) => {
      setDailyFlowData(prev => addFolder(prev || {}, selected, folderName, tasks));
      showToast(`Added ${tasks.length} tasks to "${folderName}"`, 'success');
    },
    onError: (msg) => showToast(msg, 'error'),
  });

  // ── Month grid ──
  const year = month.getFullYear();
  const m = month.getMonth();
  const cells = useMemo(() => {
    const arr = [];
    const first = new Date(year, m, 1).getDay();
    const days = new Date(year, m + 1, 0).getDate();
    for (let i = 0; i < first; i++) arr.push(null);
    for (let d = 1; d <= days; d++) arr.push(dateKey(new Date(year, m, d)));
    return arr;
  }, [year, m]);

  const googleOn = google.connected;
  const { data: dailyFlowData, events: agendaEvents, flip } = useAgenda(google, rawFlow, calEvents, dateKey(month));
  const goMonth = (delta) => setMonth(new Date(year, m + delta, 1));
  const selectDay = (ds) => { setSelected(ds); setEditing(null); };
  const goToday = () => { setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); selectDay(today); };

  // ── Selected day ──
  const dayData = dailyFlowData?.[selected];
  const folders = dayData && !Array.isArray(dayData) ? Object.entries(dayData) : [];
  const legacy = Array.isArray(dayData) ? dayData : [];
  const allTasks = tasksForDay(dayData);
  const doneCount = allTasks.filter(t => t.done).length;
  const events = agendaEvents.filter(e => e.date === selected);
  const reflection = notes.find(n => n.kind === 'reflection' && n.date === selected);
  const label = dayLabel(selected, today);
  const shortLabel = label.title === 'Today' || label.title === 'Tomorrow'
    ? label.title.toLowerCase()
    : new Date(selected + 'T00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  // ── Actions ──
  const submit = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    if (mode === 'task') {
      setDailyFlowData(prev => addManualTask(prev || {}, selected, value));
    } else {
      const ev = { title: value, date: selected, time: eventTime || '', color: eventColor };
      const id = addCalEvent(ev);
      setEventTime('');
      if (googleOn && google.account?.canWrite && google.sendNew) {
        google.createEvent(ev).then((gid) => {
          if (!gid) return;
          setCalEvents(prev => prev.map(e => (e.id === id ? { ...e, googleId: gid } : e)));
          showToast('Added to Google Calendar too', 'success');
        });
      }
    }
    setText('');
    inputRef.current?.focus();
  };

  const removeEvent = async (ev) => {
    deleteCalEvent(ev.id);
    if (ev.googleId && googleOn) {
      const ok = await google.deleteEvent(ev.googleId);
      showToast(ok ? 'Event deleted here and in Google Calendar' : 'Event deleted in Swan', ok ? 'success' : undefined);
    } else {
      showToast('Event deleted');
    }
  };

  const toggle = (folderId, id) => setDailyFlowData(prev => toggleTaskDone(prev, selected, folderId, id));
  const remove = (folderId, id) => { setDailyFlowData(prev => removeTask(prev, selected, folderId, id)); showToast('Task removed'); };
  const saveEdit = (folderId, id) => {
    const name = editVal.trim();
    if (name) setDailyFlowData(prev => renameTask(prev, selected, folderId, id, name));
    setEditing(null);
  };
  const dropFolder = (folderId) => { setDailyFlowData(prev => removeFolder(prev, selected, folderId)); showToast('Folder removed'); };

  const openReflection = () => {
    if (reflection) sessionStorage.setItem('openNoteId', reflection.id);
    onNavigate('notes');
  };

  const rowProps = (folderId, task) => ({
    task,
    onToggle: () => toggle(folderId, task.id),
    onDelete: () => remove(folderId, task.id),
    editing: editing === task.id,
    editVal,
    onStartEdit: () => { setEditing(task.id); setEditVal(task.name); },
    onEditChange: setEditVal,
    onSaveEdit: () => saveEdit(folderId, task.id),
    onCancelEdit: () => setEditing(null),
  });

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Planner</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {google.available && (googleOn ? (
            <span className="planner-google" title={`Connected as ${google.account.email}`}>
              <span className="planner-google-dot" aria-hidden="true" /> Google Calendar
            </span>
          ) : (
            google.busy ? (
              <span className="planner-google">
                Finish in your browser...
                <button className="dash-open-link" onClick={google.cancelConnect}>Cancel</button>
              </span>
            ) : (
              <button className="dash-open-link" onClick={google.connect}>Connect Google Calendar</button>
            )
          ))}
          {selected !== today && <button className="btn" onClick={goToday}>Back to today</button>}
        </div>
      </div>

      {google.error && (
        <p className="planner-google-error" role="alert">
          {google.error} <button className="dash-open-link" onClick={() => google.setError('')}>OK</button>
        </p>
      )}

      <div className="sbox line2" style={{marginBottom:12}}>
        <button className="btn" onClick={()=>onNavigate('sleep')}>☾ Bedtime {night.bed} · Wake up {night.wake}</button>

        <button className="dash-open-link" onClick={()=>onNavigate('habits')}>Habits →</button>
      </div>
      <div className="line2"><div className="pills">{['Day','Week','Month'].map(v=><button key={v} aria-pressed={view===v} onClick={()=>chooseView(v)}>{v}</button>)}</div>
 {view==='Day'&&[-1,1].map(n=><button className="btn" key={n} onClick={()=>{let d=new Date(selected+'T12:00');d.setDate(d.getDate()+n);selectDay(dateKey(d));setMonth(d)}}>{n===1?'Next day':'Previous day'}</button>)}</div>
 <Subjects day={selected} />
 {view==='Week'&&<Week selected={selected} select={d=>{selectDay(d);setMonth(new Date(d+'T12:00'))}} events={agendaEvents} flow={dailyFlowData} google={google}/>}
      <div className={view==="Month"?"planner-layout":""}>
        {/* ── Month ── */}
        <div style={{display:view==="Month"?undefined:"none"}} className="calendar-grid-panel planner-month">
          <div className="cal-header">
            <button className="cal-nav" onClick={() => goMonth(-1)} aria-label="Previous month">&larr;</button>
            <span className="cal-month">{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
            <button className="cal-nav" onClick={() => goMonth(1)} aria-label="Next month">&rarr;</button>
          </div>
          <div className="cal-grid">
            {DAY_NAMES.map(d => <div key={d} className="cal-day-name">{d}</div>)}
            {cells.map((ds, i) => {
              if (!ds) return <div key={`e${i}`} />;
              const tasks = tasksForDay(dailyFlowData?.[ds]);
              const allDone = tasks.length > 0 && tasks.every(t => t.done);
              const eventCount = agendaEvents.filter(e => e.date === ds).length;
              const hasEvents = eventCount > 0;
              return (
                <button
                  key={ds}
                  type="button"
                  className={`cal-day planner-day${ds === today ? ' today' : ''}${ds === selected ? ' selected' : ''}`}
                  onClick={() => selectDay(ds)}
                  aria-pressed={ds === selected}
                  aria-label={`${new Date(ds + 'T00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}${tasks.length ? `, ${tasks.length} tasks` : ''}${hasEvents ? ', has events' : ''}`}
                >
                  <span>{Number(ds.slice(8))}</span>
                  <span className="planner-dots">
                    {tasks.length > 0 && <span className={`planner-dot${allDone ? ' done' : ''}`} />}
                    {hasEvents && <span className="planner-dot event" />}
                    {(tasks.length > 0 || eventCount > 0) && <small style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 600 }}>{tasks.length + eventCount}</small>}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="planner-legend">
            <span><span className="planner-dot" /> tasks</span>
            <span><span className="planner-dot done" /> all done</span>
            <span><span className="planner-dot event" /> events</span>
          </div>
        </div>

        {/* ── Selected day ── */}
        <section className="calendar-events-panel planner-dayview has-deco" aria-label={`Plan for ${label.sub}`}>
          <CardDeco name="coldDuck" corner="br" size={150} />
          <div className="planner-day-head">
            <div>
              <h3 className="planner-day-title">{label.title}</h3>
              <div className="planner-day-sub">{label.sub}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              {allTasks.length > 0 && <div className="planner-progress">{doneCount}/{allTasks.length} done</div>}
              <button className="dash-open-link" onClick={openReflection}>
                {reflection ? 'Open reflection →' : 'Notes →'}
              </button>
            </div>
          </div>

          {/* Add */}
          <form onSubmit={submit} className="planner-add">
            <div className="planner-seg" role="tablist" aria-label="Add a">
              <button type="button" role="tab" aria-selected={mode === 'task'} className={mode === 'task' ? 'on' : ''} onClick={() => setMode('task')}>Task</button>
              <button type="button" role="tab" aria-selected={mode === 'event'} className={mode === 'event' ? 'on' : ''} onClick={() => setMode('event')}>Event</button>
            </div>
            <input
              ref={inputRef}
              type="text"
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder={mode === 'task' ? `Add a task for ${shortLabel}...` : `Add an event for ${shortLabel}...`}
              aria-label={mode === 'task' ? 'New task' : 'New event'}
            />
            {mode === 'event' && (
              <>
                <input type="time" value={eventTime} onChange={e => setEventTime(e.target.value)} aria-label="Event time (optional)" className="planner-time" />
                <details style={{ alignSelf: 'center' }}><summary style={{ fontSize: 12, cursor: 'pointer' }}>Color</summary><span className="planner-colors" role="radiogroup" aria-label="Event color">
                  {EVENT_COLORS.map(c => (
                    <button key={c} type="button" role="radio" aria-checked={eventColor === c} aria-label={c}
                      onClick={() => setEventColor(c)} className={eventColor === c ? 'on' : ''} style={{ background: c }} />
                  ))}
                </span></details>
                {googleOn && google.account?.canWrite && (
                  <label className="planner-google-send" title="Also add this event to your Google Calendar">
                    <input type="checkbox" checked={google.sendNew} onChange={e => google.setSendNew(e.target.checked)} />
                    Google
                  </label>
                )}
              </>
            )}
            <button type="submit" className="btn btn-primary" disabled={!text.trim()}>Add</button>
            {mode === 'task' && voice.supported && (
              <button
                type="button"
                className={`planner-mic${voice.listening ? ' listening' : ''}`}
                onClick={voice.listening ? voice.stop : voice.start}
                disabled={voice.processing}
                title={aiKey ? 'Speak your tasks' : 'Add your OpenAI key in Settings to use voice'}
                aria-label={voice.listening ? 'Stop listening' : 'Speak your tasks'}
              >
                {voice.processing ? '⏳' : voice.listening ? '■' : '🎤'}
              </button>
            )}
          </form>
          {(voice.listening || voice.processing || voice.transcript) && (
            <div className="planner-voice-status">
              {voice.processing ? 'AI is organizing your tasks...' : voice.listening ? 'Listening... click ■ to stop' : ''}
              {voice.transcript && <div className="planner-transcript">"{voice.transcript}"</div>}
            </div>
          )}

          {/* Events */}
          {events.length > 0 && (
            <div className="planner-section">
              <div className="planner-section-title">Events</div>
              {events.map(ev => (
                <div key={ev.id} className={`planner-event${ev.google ? ' from-google' : ''}`}>
                  <span className="planner-event-time">{ev.time ? (ev.endTime ? `${ev.time}–${ev.endTime}` : ev.time) : 'All day'}</span>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: ev.color || 'var(--accent)', flexShrink: 0 }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    {ev.title}
                    {(ev.google || ev.googleId) && <span className="planner-google-tag" title={ev.calendarName || 'Google Calendar'}>Google</span>}
                  </span>
                  {ev.google ? (
                    ev.link && (
                      <a className="btn btn-ghost planner-x" href={ev.link} target="_blank" rel="noreferrer"
                        aria-label={`Open ${ev.title} in Google Calendar`} title="Open in Google Calendar">{'↗'}</a>
                    )
                  ) : (
                    <button className="btn btn-ghost planner-x" onClick={() => removeEvent(ev)} aria-label={`Delete event ${ev.title}`}>&times;</button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Tasks */}
          <div className="planner-section planner-tasks">
            {allTasks.length > 0 && <div className="planner-section-title">Tasks</div>}
            {folders.map(([folderId, tasks]) => (
              <div key={folderId} className="planner-folder">
                <div className="planner-folder-head">
                  <span style={{ flex: 1, fontWeight: 600 }}>{folderId}</span>
                  <span style={{ fontSize: 11, color: 'var(--text3)' }}>{tasks.filter(t => t.done).length}/{tasks.length}</span>
                  {!tasks[0]?.linked && <button className="btn btn-ghost planner-x" onClick={() => dropFolder(folderId)} aria-label={`Delete folder ${folderId}`}>&times;</button>}
                </div>
                {tasks.map(task => task.linked ? <label className="planner-task" key={task.id}><input type="checkbox" checked={task.done} onChange={() => flip(task.id,task.done)} />{task.name}</label> : <TaskRow key={task.id} {...rowProps(folderId, task)} />)}
              </div>
            ))}
            {legacy.map(task => task.linked ? <label className="planner-task" key={task.id}><input type="checkbox" checked={task.done} onChange={() => flip(task.id,task.done)} />{task.name}</label> : <TaskRow key={task.id} {...rowProps(null, task)} />)}
            {allTasks.length === 0 && events.length === 0 && (
              <p className="planner-empty">Nothing planned for {shortLabel === 'today' || shortLabel === 'tomorrow' ? shortLabel : 'this day'} yet.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function TaskRow({ task, onToggle, onDelete, editing, editVal, onStartEdit, onEditChange, onSaveEdit, onCancelEdit }) {
  return (
    <div className="planner-task" style={{ paddingLeft: task.isSubtask ? 22 : 0, opacity: task.done ? 0.6 : 1 }}>
      <button
        type="button"
        onClick={onToggle}
        role="checkbox"
        aria-checked={!!task.done}
        aria-label={task.name}
        className="planner-check"
        style={{ borderColor: task.done ? 'var(--green)' : (task.color || 'var(--border3)'), background: task.done ? 'var(--green)' : 'transparent' }}
      >
        {task.done && '✓'}
      </button>
      {editing ? (
        <input
          type="text" value={editVal} autoFocus
          onChange={e => onEditChange(e.target.value)}
          onBlur={onSaveEdit}
          onKeyDown={e => { if (e.key === 'Enter') onSaveEdit(); if (e.key === 'Escape') onCancelEdit(); }}
          style={{ flex: 1, padding: '3px 8px', fontSize: 13 }}
          aria-label="Edit task"
        />
      ) : (
        <span
          onDoubleClick={onStartEdit}
          style={{
            flex: 1, fontSize: task.isSubtask ? 12 : 13, fontWeight: task.isParent ? 600 : 400,
            textDecoration: task.done ? 'line-through' : 'none', color: task.done ? 'var(--text3)' : 'var(--text)',
          }}
        >
          {task.isSubtask && <span style={{ color: 'var(--text3)', marginRight: 4 }}>{'↳'}</span>}
          {task.name}
        </span>
      )}
      <span className="planner-task-actions">
        <button className="btn btn-ghost planner-x" onClick={onStartEdit} aria-label={`Edit ${task.name}`}>{'✎'}</button>
        <button className="btn btn-ghost planner-x" onClick={onDelete} aria-label={`Delete ${task.name}`}>&times;</button>
      </span>
    </div>
  );
}
