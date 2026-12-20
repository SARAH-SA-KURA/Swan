import { useState } from 'react';
import { tasksForDay, toggleTaskDone, MANUAL_FOLDER } from '../../utils/dailyFlow';
import { useApp } from '../../context/AppContext';

const topics = {
  'Java': ['Recall · Show Answer with JavaScript','Create a Flashcard class','Display a question with JSP','Handle a POST in a Servlet'],
  'Oracle': ['Create FLASHCARDS','Insert and read three cards','Connect Recall through JDBC'],
  'Networks': ['Test ping between two PCs','Configure two VLANs'],
  'Web': ['Build a React form','Validate a request in PHP'],
  'Data': ['Analyse a CSV in Python','Compare results with Excel'],
  'Systems': ['Test Windows permissions','Test UNIX permissions'],
  'Portfolio': ['Recall','Network lab','Administration lab','Sales analysis','Order tracker'],
};

export default function Subjects({ day, compact = false }) {
  const { dailyFlowData: flow, setDailyFlowData: save } = useApp();
  const [subject, choose] = useState('Java');
  const [name, setName] = useState('');
  const rows = Object.entries(flow || {}).flatMap(([date, data]) =>
    tasksForDay(data).filter(t => t.studyTopic).map(t => ({ ...t, date })));
  function schedule(text) {
    if (!text.trim()) return;
    const task = { id: crypto.randomUUID(), name: text.trim(), studyTopic: subject, done: false };
    save(prev => {
      const before = prev?.[day] || {};
      const folders = Array.isArray(before) ? { [MANUAL_FOLDER]: before } : before;
      return { ...prev, [day]: { ...folders, [subject]: [...(folders[subject] || []), task] } };
    });
    setName('');
  }
  function progress(topic) {
    const list = rows.filter(t => t.studyTopic === topic);
    const count = list.filter(t => t.done).length;
    const total = topic === 'Portfolio' ? 5 : list.length;
    return topic + ' ' + count + '/' + total;
  }
  if (compact) return <div style={{display:'flex', flexWrap:'wrap', gap:12, fontSize:12}}>
    {Object.keys(topics).filter(k => k === 'Portfolio' || rows.some(t => t.studyTopic === k))
      .map(k => <span key={k}>{progress(k)}</span>)}
  </div>;
  const list = rows.filter(t => t.studyTopic === subject);
  return <details className="dash-card" style={{marginBottom:12}}>
    <summary style={{cursor:'pointer'}}>Study folders · {progress('Portfolio')}</summary>
    <div style={{display:'flex', flexWrap:'wrap', gap:6, marginBlock:12}}>
      {Object.keys(topics).map(k => <button key={k} className={'task-filter'+(k===subject?' active':'')}
        onClick={() => choose(k)}>{progress(k)}</button>)}
    </div>
    {list.map(t => <label className="planner-task" key={t.id}>
      <input type="checkbox" checked={!!t.done} onChange={() => save(p => toggleTaskDone(p,t.date,t.folderId,t.id))}/>
      {t.name} · {t.date}
    </label>)}
    <p style={{fontSize:12}}>Schedule a step for {day}</p>
    {topics[subject].filter(s => !list.some(t => t.name === s)).map(s =>
      <button className="btn btn-ghost" key={s} onClick={() => schedule(s)}>+ {s}</button>)}
    <form className="planner-add" onSubmit={e => { e.preventDefault(); schedule(name); }}>
      <input aria-label="New step" value={name} onChange={e=>setName(e.target.value)} placeholder="Add a step…"/>
      <button className="btn btn-primary">Add</button>
    </form>
  </details>;
}
