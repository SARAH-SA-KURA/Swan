import {Wheel} from './Orbit';
import {useState} from 'react';
import {useLocalStorage} from '../hooks/useLocalStorage';
import './quiet7.css';

const areas=['Education','Career & coding','Money','Growth','Health','Languages','Community','Creativity'];
const startYear=new Date().getFullYear();
const years=Array.from({length:5},(_,i)=>startYear+i);

export default function Goals(){
 const [records,save]=useLocalStorage('annualGoals',{});
 const [year,Y]=useState(0),[area,A]=useState(0),[name,N]=useState('');
 const goals=years.map(y=>records[y]??areas.map(()=>[]));
 const done=g=>!!g.done;
 const pct=items=>items.length?Math.round(items.filter(done).length/items.length*100):0;
 const groups=goals[year]||goals[0], list=groups[area],all=groups.flat();
 function change(items){
   save(prev=>({...prev,[years[year]]:groups.map((list,i)=>i===area?items:list)}));
 }
 function edit(g,v){change(list.map(x=>x.id===g.id?{...x,...v}:x))}
 const [editing,setEditing]=useState(null);
 const [draft,setDraft]=useState('');
 function switchList(){setEditing(null);N('')}
 function toggle(g){edit(g,{done:!g.done})}
 const count=items=>items.filter(done).length;
 return <main className="atlas5 annual7">
  <div className="section-header"><h2 className="section-title">My goals</h2>
   <div className="pills">{years.map((_,i)=><button key={years[i]} aria-pressed={year===i} onClick={()=>{switchList();Y(i)}}>{years[i]}</button>)}</div>
  </div>
  <div className="annual-layout7">
   <aside>
   <Wheel areas={areas} groups={groups} area={area} choose={i=>{switchList();A(i)}} count={count} year={years[year]}/>
   <nav aria-label="Goal categories">{areas.map((label,i)=><button key={label}  aria-pressed={area===i} onClick={()=>{switchList();A(i)}}>
     <span>{String(i+1).padStart(2,'0')}</span>{label}<small>{count(groups[i])}/{groups[i].length}</small>
   </button>)}</nav></aside>
   <section className="list7">
    <header key={area}>
     <small>{years[year]} / Annual goals</small>
     <h2>{areas[area]}</h2>
     <div><div className="meter7"><i style={{width:pct(list)+'%'}}/></div><small aria-live="polite">{count(list)} of {list.length} complete</small></div>
    </header>
    {list.map(g=>editing===g.id?<form className="row7" key={g.id} onSubmit={e=>{e.preventDefault();if(draft.trim()){edit(g,{name:draft.trim()});setEditing(null)}}}>
     <input aria-label="Edit goal" autoFocus value={draft} onChange={e=>setDraft(e.target.value)}/>
     <button>Save</button><button type="button" onClick={()=>setEditing(null)}>Cancel</button>
     <button type="button" onClick={()=>{if(confirm('Remove this goal?')){change(list.filter(x=>x.id!==g.id));setEditing(null)}}}>Remove</button>
    </form>:<div className="row7" key={g.id}>
     <label><input type="checkbox" aria-label={'Complete '+(g.name)} checked={!!done(g)} onChange={()=>toggle(g)}/>
     <span>{g.name}</span></label>
     {<button aria-label={'Edit '+g.name} onClick={()=>{setDraft(g.name);setEditing(g.id)}}>Edit</button>}
    </div>)}
    <form className="row7 new7" onSubmit={e=>{e.preventDefault();if(name.trim()){change([...list,{id:crypto.randomUUID(),name:name.trim()}]);N('')}}}>
      <input aria-label="New goal" placeholder="Write a new goal…" value={name} onChange={e=>N(e.target.value)}/><button disabled={!name.trim()}>+ Add</button>
    </form>
   </section>
  </div>
 </main>
}
