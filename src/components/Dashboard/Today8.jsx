import {useState} from 'react';
import {useLocalStorage} from '../../hooks/useLocalStorage';
import {useApp} from '../../context/AppContext';
import {todayStr} from '../../utils/helpers';
import './today8.css';

const minutes=s=>+s.slice(0,2)*60+ +s.slice(3,5);
const span=(a,b)=>a&&b?(minutes(b)-minutes(a)+1440)%1440:0;
const duration=n=>Math.floor(n/60)+'h '+String(n%60).padStart(2,'0')+'m';
export function Rest({entry,day,open}){
 const {setSleep}=useApp();
 const [plan]=useLocalStorage('swanNightPlan',{bed:'22:00',wake:'06:00'});
 const target=span(plan.bed,plan.wake)||540;
 const actual=entry?.bedtime&&entry?.wakeup?span(entry.bedtime,entry.wakeup):entry?.hours!=null?Math.round(entry.hours*60):null;
 const [draft,set]=useState(null);
 const [saved,notify]=useState(false);
 const exact=draft?.exact;
 const amount=exact?span(draft.bedtime,draft.wakeup):draft?.value??actual;
 const max=Math.max(720,target+60,actual||0);
 const angle=n=>180*Math.min(1,n/max)-90;
 const grade=!amount?'':amount>target+30?'Above plan':amount>=target-30?'Great':amount>=target*.8?'Good':amount>=target*.65?'Fair':'Short';
 function change(value){
  notify(false);
  set({value:Math.max(5,Math.min(max,value))});
 }
 function pointer(e){
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse());
  const a=Math.atan2(point.x-140,Math.max(0,132-point.y));
  change(5*Math.round(max*(.5+a/Math.PI)/5));
 }
 function keys(e){
  const step={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5,PageUp:30,PageDown:-30}[e.key];
  if(step){e.preventDefault();change((amount||target)+step)}
 }
 function save(){
  if(!amount||todayStr()!==day)return;
  const data={date:day,hours:amount/60};
  if(exact)Object.assign(data,{bedtime:draft.bedtime,wakeup:draft.wakeup});
  setSleep(day,data);
  set(null);notify(true);
 }
 return <section className="dash-card sleep8">
  <div className="day-line"><h3>☾　Sleep</h3><button className="dash-open-link" onClick={open}>History →</button></div>
  <svg role="slider" tabIndex={0} aria-label="Last night's sleep duration" aria-valuemin={5} aria-valuemax={max} aria-valuenow={amount||target} aria-valuetext={amount?duration(amount):'No sleep recorded'}
   viewBox="0 0 280 157" onKeyDown={keys}
   onPointerDown={e=>{if(e.button!==0)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse());if(Math.hypot(p.x-140,p.y-132)<79)return;e.currentTarget.setPointerCapture(e.pointerId);pointer(e)}}
   onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))pointer(e)}}>
   <defs><linearGradient id="dusk8"><stop stopColor="#dcabcb"/><stop offset="1" stopColor="#9983d9"/></linearGradient></defs>
   <path d="M28 132 A112 112 0 0 1 252 132" fill="none" stroke="#988ab52d" strokeWidth="13"/>
   {!!amount&&<path d="M28 132 A112 112 0 0 1 252 132" pathLength="100" strokeDasharray={Math.min(amount/max,1)*100+' 100'} stroke="url(#dusk8)" strokeWidth="13" fill="none"/>}
   {Array.from({length:61},(_,i)=><path key={i} d={'M140 11v'+(i%5?17:24)} transform={'rotate('+(i*3-90)+' 140 132)'} stroke="var(--bg2)" strokeWidth="2"/>)}
   <path d="M140 2l-4 6h8Z" transform={'rotate('+angle(target)+' 140 132)'} fill="var(--text2)"/>
   {!!amount&&<circle cx="140" cy="20" r="9" transform={'rotate('+angle(amount)+' 140 132)'} stroke="white" strokeWidth="3" fill="#8666be"/>}
   <g textAnchor="middle" fill="var(--text)">
    <text x="140" y="73" fontSize="14">{grade||'Last night'}</text>
    <text x="140" y="108" fontSize="30" fontWeight="600">{amount?duration(amount):'—'}</text>
    <text x="140" y="129" fontSize="12">Plan · {duration(target)}</text>
    <text x="28" y="149" fontSize="11">0h</text><text x="252" y="149" fontSize="11">{+(max/60).toFixed(1)}h</text>
   </g>
  </svg>
  <div className="adjust8"><button aria-label="Subtract five minutes" onClick={()=>change((amount||target)-5)}>−</button>
   <button onClick={()=>{notify(false);set({exact:true,bedtime:entry?.bedtime||'',wakeup:entry?.wakeup||''})}}>Exact times</button>
   <button aria-label="Add five minutes" onClick={()=>change((amount||target)+5)}>+</button></div>
  {exact&&<div className="times8">{['bedtime','wakeup'].map(k=><label key={k}>{k==='bedtime'?'Bedtime':'Wake up'}<input type="time" value={draft[k]} onChange={e=>set({...draft,[k]:e.target.value})}/></label>)}</div>}
  {draft?<><small>{exact?!amount?'Enter two different times.':'Preview · '+draft.bedtime+' – '+draft.wakeup:entry?.bedtime?'Saving duration replaces the exact times.':'Preview · Duration only'}</small>
  <div className="adjust8"><button onClick={()=>set(null)}>Cancel</button><button className="btn btn-primary" disabled={!amount} onClick={save}>{entry?'Update sleep':'Save sleep'}</button></div></>:<small role="status">{saved?'Saved · ':''}{entry?.bedtime?entry.bedtime+' – '+entry.wakeup+' · ':''}Drag the arc to log sleep</small>}
 </section>
}
export function Activity({rows,open,focus}){
 const [selected,select]=useState(null);
 const done=rows.reduce((n,r)=>n+r.value,0),total=rows.reduce((n,r)=>n+r.max,0);
 const active=rows.find(r=>r.label===selected)||rows.find(r=>r.next)||rows[0];
 return <section className="dash-card act8">
 <div className="day-line"><h3>Today's activity</h3><button className="dash-open-link" onClick={()=>open('reports')}>Reports →</button></div>
 <div className="summary8"><strong>{total?Math.round(done*100/total)+'%':'—'}</strong><span>{done} of {total} complete</span><button onClick={()=>open('focus')}>Focus · {focus} →</button></div>
 {rows.map(r=><button key={r.label} className="bar8" aria-pressed={active===r} onClick={()=>select(r.label)} style={{'--ink8':r.color}}>
 <span>{r.label}</span><i><b style={{width:(r.max?100*r.value/r.max:0)+'%'}}/></i><span>{r.value}/{r.max}</span></button>)}
 <button className="next8" onClick={()=>open(active.page)}><small>{active.next?'Next · '+active.label:active.max?'All done · '+active.label:'Nothing scheduled'}</small><span>{active.next||'Open '+active.label.toLowerCase()}　→</span></button>
 </section>
}
