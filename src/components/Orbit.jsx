import {useState} from 'react';
import {useLocalStorage} from '../hooks/useLocalStorage';
import {useApp} from '../context/AppContext';
import './orbit.css';

const symbols=[
'M-12 -3L0 -9L12 -3L0 3Z M-7 0V6Q0 11 7 6V0M12 -3V5',
'M-6 -6L-12 0L-6 6M6 -6L12 0L6 6M2 -9L-2 9',
'M-10 -6H10V8H-10ZM-10 -6L6 -10V-6M10 -2H3V4H10',
'M0 10V-2Q-11 -1 -10 -10Q0 -10 0 -2M0 5Q0 -5 11 -5Q11 5 0 5',
'M0 10C-22 -4 -7 -15 0 -6C7 -15 22 -4 0 10Z',
'M-10 -8H10V5H-3L-8 10V5H-10ZM-5 -3H5M-5 1H1',
'M5 -10A11 11 0 1 0 10 6A10 10 0 0 1 5 -10Z',
'M0 -12Q2 -2 11 0Q2 2 0 12Q-2 2 -11 0Q-2 -2 0 -12Z'];
const pt=(a,r)=>[160+Math.sin(a)*r,160-Math.cos(a)*r].join(',');
export function Wheel({areas,groups,area,choose,count,year}){
 const all=groups.flat();
 return <section className="dial7" aria-label="Life wheel">
  <svg viewBox="0 0 320 320" key={year}>
   {groups.map((items,i)=>{
    const a=i*Math.PI/4,l=a-.38,r=a+.38,n=count(items),selected=i===area;
    return <g key={i} role="button" tabIndex="0" aria-label={areas[i]+' goals'} aria-pressed={selected} onClick={()=>choose(i)} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose(i)}}}>
     <path d={'M'+pt(l,92)+'L'+pt(l,144)+'A144 144 0 0 1 '+pt(r,144)+'L'+pt(r,92)+'A92 92 0 0 0 '+pt(l,92)+'Z'} fill={selected?'var(--accent)':'var(--text)'} fillOpacity={selected?1:.065}/>
     <path d={'M'+pt(l,81)+'A81 81 0 0 1 '+pt(r,81)} pathLength="100" fill="none" stroke="var(--border)" strokeWidth="6"/>
     {!!n&&<path d={'M'+pt(l,81)+'A81 81 0 0 1 '+pt(r,81)} pathLength="100" strokeDasharray={100*n/items.length+' 100'} stroke="var(--accent)" strokeWidth="6" fill="none"/>}
     <path transform={'translate('+pt(a,117)+')'} d={symbols[i]} fill="none" stroke={selected?'white':'var(--text2)'} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
     <title>{areas[i]} · {n} of {items.length}</title>
    </g>
   })}
   <g fill="var(--text)" textAnchor="middle"><text x="160" y="163" fontSize="44" fontFamily="var(--font-heading)">{year}</text><text x="160" y="194" fontSize="18">{count(all)} / {all.length}</text></g>
  </svg>
 </section>
}

export const palette=['#e87b9f','#6eabee','#50baa4','#a38ae3'];
export const kinds=['Study','Work','Health','Personal'];
export function category(name=''){
 if(/class|study|exam|learn|read|lesson|course|practice/i.test(name))return 0;
 if(/project|work |meeting|business|job/i.test(name))return 1;
 if(/water|drink|sleep|walk|stretch|exercise|breakfast|lunch|run|workout/i.test(name))return 2;
 return 3;
}
export function slot(h){
 if(h.time!=null)return h.time;
 const m=h.name.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
 if(m)return m[1].padStart(2,'0')+':'+m[2];
 return '';
}
export function Rings({rows,caption}){
 return <div className="rings6">
 <svg viewBox="0 0 154 154" aria-hidden="true">
 {rows.map(({value,max,color},i)=>{
 const radius=68-i*14,n=32-i*6;
 return <g key={i}>{Array.from({length:n},(_,j)=>{
 const a=2*Math.PI*j/n,lit=max&&j<Math.round(value/max*n);
 return <circle key={j} cx={77+radius*Math.sin(a)} cy={77-radius*Math.cos(a)} r="4.7" fill={color} opacity={lit?1:.18} style={lit?{filter:'drop-shadow(0 1px 2px '+color+'66)'}:{}}/>
 })}</g>
 })}
 <text x="77" y="82" textAnchor="middle" fill="var(--text)" fontSize="15" fontWeight="700">{caption}</text>
 </svg>
 <div>{rows.map(r=><div className="key6" key={r.label}><i style={{background:r.color}}/>{r.label}<b>{r.value}/{r.max}</b></div>)}</div>
 </div>
}
export function DayGroup({events,day,open,error}){
 const {habits,habitLog,toggleHabitDay}=useApp();
 const [record,save]=useLocalStorage('swanAttendance6',{});
 const [tags,assign]=useLocalStorage('swanEventTags6',{});
 const [edit,set]=useState(false);
 const items=(events||habits).map((h,i)=>{
   const name=events?h.title:h.name,id=day+'|'+(h.id||name+i);
   return {name,id,end:h.endTime,time:events?h.time:slot(h),kind:events?(tags[id]??category(name)):(h.categoryId??category(name)),done:events?!!record[id]:!!habitLog[h.id+'_'+day],toggle:()=>events?save(p=>({...p,[id]:!p[id]})):toggleHabitDay(h.id,day)};
 }).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
 const rows=kinds.map((label,i)=>{
 const group=items.filter(x=>x.kind===i);
 return {label,color:palette[i],value:group.filter(x=>x.done).length,max:group.length}
 }).filter(x=>x.max);
 const score=items.filter(x=>x.done).length;
 return <section className="dash-card group6">
 <div className="day-line"><h3>{events?"Today's Events":"Habits Today"}</h3>
 {events&&items.length>0&&<button onClick={()=>set(!edit)}>{edit?'Done':'Categories'}</button>}
 <button className="dash-open-link" onClick={open}>Open →</button></div>
 {error&&<small role="alert">{error}</small>}
 {events&&items.length>0?<div className="agenda8">
 <p>{score} of {items.length} checked</p>
 {items.map(x=><article key={x.id} style={{'--ink8':palette[x.kind]}}>
 <time>{x.time||'All day'}<small>{x.end}</small></time>
 <div><label><input type="checkbox" checked={x.done} onChange={x.toggle}/><span>{x.name}</span></label>
 {edit?<select aria-label={'Category for '+x.name} value={x.kind} onChange={e=>assign({...tags,[x.id]:+e.target.value})}>{kinds.map((k,i)=><option key={k} value={i}>{k}</option>)}</select>:<small>{kinds[x.kind]}</small>}
 </div></article>)}
 </div>:items.length?<><Rings rows={rows} caption={Math.round(100*score/items.length)+'%'}/>
 <div className="scroll6">{items.map(x=><div className="item6" key={x.id}>
 <label><input type="checkbox" checked={x.done} style={{accentColor:palette[x.kind]}} onChange={x.toggle}/><i style={{background:palette[x.kind]}}/><span>{x.name}</span></label>
 {edit?<select aria-label={'Category for '+x.name} value={x.kind} onChange={e=>assign({...tags,[x.id]:+e.target.value})}>{kinds.map((k,i)=><option key={k} value={i}>{k}</option>)}</select>:<small>{x.time}</small>}
 </div>)}</div></>:<p className="clear6">{events?'No events today. The calendar is taking a nap.':'Your first habit is waiting for a name.'}</p>}
 </section>
}
