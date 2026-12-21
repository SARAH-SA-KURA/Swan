import {palette,kinds,category,slot} from '../Orbit';
import professor from '../../assets/deco/deco-chick.png';
import './garden.css';
import '../quiet7.css';
import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../shared/Toast';
import { todayStr, dateKey } from '../../utils/helpers';
import { HABIT_COLORS } from '../../utils/constants';
import Modal from '../shared/Modal';

export default function Habits() {
  const { habits, addHabit, updateHabit, deleteHabit, habitLog, toggleHabitDay } = useApp();
  const showToast = useToast();
  const [today,setToday]=useState(todayStr);
  useEffect(()=>{const t=setInterval(()=>setToday(todayStr()),30000);return ()=>clearInterval(t)},[]);
  const [filter,choose]=useState('All');
  const history=Array.from({length:7},(_,i)=>{const d=new Date(today+'T12:00');d.setDate(d.getDate()+i-6);return dateKey(d)});


  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: '', color: HABIT_COLORS[0], icon: '', time:'',categoryId:null });

  const openAdd = () => { setEditId(null); setForm({ name: '', color: HABIT_COLORS[0], icon: '', time:'',categoryId:null }); setShowModal(true); };
  const openEdit = (h) => { setEditId(h.id); setForm({ name: h.name, color: h.color, icon: h.icon || '',time:slot(h),categoryId:h.categoryId??category(h.name) }); setShowModal(true); };

  const handleSave = () => {
    if(!editId)choose('All');
    if (!form.name.trim()) return;
    if (editId) {
      updateHabit(editId, form);
      showToast('Habit updated', 'success');
    } else {
      addHabit(form);
      showToast('Habit added', 'success');
    }
    setShowModal(false);
  };

  const handleDelete = (id) => { deleteHabit(id); showToast('Habit deleted'); };

  const getStreak = (habitId) => {
    let streak = 0;
    const d = new Date();
    if(!habitLog[habitId+'_'+today])d.setDate(d.getDate()-1);
    while (habitLog[`${habitId}_${dateKey(d)}`]) { streak++; d.setDate(d.getDate() - 1); }
    return streak;
  };

  const checked=h=>!!habitLog[h.id+'_'+today];
  const done=habits.filter(checked).length;
  const shown=habits.filter(h=>filter==='All'||checked(h)===(filter==='Done'));
  const sorted=[...shown].sort((a,b)=>(slot(a)||'99').localeCompare(slot(b)||'99'));
  const period=h=>!slot(h)?3:slot(h)<'12:00'?0:slot(h)<'18:00'?1:2;
  const next=sorted.find(h=>slot(h)&&!checked(h));
  return <div className="routine daily7">
    <div className="section-header"><h2 className="section-title">Habits</h2><button className="btn btn-primary" onClick={openAdd}>+ New Habit</button></div>
    <header className="bloom">
     <div><small>{new Date(today+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</small>
     <h2>{!habits.length?'Pick your first habit':done===habits.length?'Class dismissed!':done?'Look at you go!':'A fresh start'}</h2>
     <p aria-live="polite">{done} of {habits.length} complete today</p></div>
     <div className="prof5"><span key={done}>{!habits.length?'I brought the syllabus.':done===habits.length?'Full marks. I checked twice.':!done?'Page one. We meet again.':done===habits.length-1?'One left. No plot twists.':'I saw that checkmark!'}</span>
      <img src={professor} alt="A little chick"/></div>
    </header>
    <div className="line2"><div className="pills">{['All','To do','Done'].map(k=><button key={k} aria-pressed={k===filter} onClick={()=>choose(k)}>{k}</button>)}</div></div>
    <div className="timeline6">{['Morning','Afternoon','Evening','Any time'].map((label,i)=>{
     const rows=sorted.filter(h=>period(h)===i);
     return rows.length>0&&<section key={label}><h3>{label}</h3>
      {rows.map(h=>{
       const k=h.categoryId??category(h.name);
       return <article key={h.id} style={{'--petal':palette[k]}} className={next===h?'next6':''}>
        <time>{slot(h)||'Flex'}</time>
        <div><b>{h.name}</b>{next===h&&<em>Next</em>}<small>{kinds[k]} · {getStreak(h.id)} day streak</small></div>
        <button className="dash-open-link" onClick={()=>openEdit(h)}>Edit</button>
        <button className="tick" aria-pressed={checked(h)} aria-label={'Today · '+h.name} onClick={()=>toggleHabitDay(h.id,today)}>{checked(h)?'✓':''}</button>
       </article>
      })}
     </section>
    })}</div>
    {!!habits.length&&<details><summary>Last seven days · Edit history</summary>
    {habits.map(h=><div key={h.id} style={{'--petal':h.color}}>{h.name}<div className="petals">{history.map(d=><button key={d} title={d} aria-label={h.name+' '+d} aria-pressed={!!habitLog[h.id+'_'+d]} onClick={()=>toggleHabitDay(h.id,d)}>{d.slice(5)}<b>{habitLog[h.id+'_'+d]?'✓':'–'}</b></button>)}</div></div>)}</details>}
    {!shown.length&&<p>{!habits.length?'Choose a habit below or add your own.':filter==='Done'?'Your completed habits will appear here.':'All done for today.'}</p>}
    <details open={!habits.length}><summary>Ideas for my routine</summary><div className="line2">
    {['Pick a daily priority','Take a stretch break','Drink water regularly','Read for five minutes','Write a journal entry','Review a lesson','Practise a language','Take a quiet break'].filter(name=>!habits.some(h=>h.name.toLowerCase()===name.toLowerCase())).map(name=><button className="btn" key={name} onClick={()=>{openAdd();setForm(f=>({...f,name}));choose('All')}}>+ {name}</button>)}
    </div></details>
      {showModal && (
        <Modal
          title={editId ? 'Edit Habit' : 'New Habit'}
          onClose={() => setShowModal(false)}
          actions={
            <>
              {editId&&<button className="btn" onClick={()=>{if(confirm('Remove this habit?')){handleDelete(editId);setShowModal(false)}}}>Remove</button>}
              <button className="btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save</button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label>Time (optional) <input type="time" value={form.time||''} onChange={e=>setForm({...form,time:e.target.value})}/></label>
            <label>Category <select value={form.categoryId??category(form.name)} onChange={e=>setForm({...form,categoryId:+e.target.value})}>{kinds.map((k,i)=><option key={k} value={i}>{k}</option>)}</select></label>
            <input type="text" placeholder="Habit name"  value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} autoFocus />
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Color</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {HABIT_COLORS.map(c => (
                  <button
                    key={c}
                    style={{
                      width: 24, height: 24, borderRadius: '50%', background: c, border: form.color === c ? '2px solid var(--text)' : '2px solid transparent',
                      cursor: 'pointer',
                    }}
                    onClick={() => setForm(p => ({ ...p, color: c }))}
                  />
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>;
}
