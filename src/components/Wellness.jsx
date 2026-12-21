import {useState} from 'react';
import {useLocalStorage} from '../hooks/useLocalStorage';
import {useApp} from '../context/AppContext';
import {todayStr,dateKey} from '../utils/helpers';
import swan from '../assets/swan-rose.png';
const mins=s=>s?Number(s.slice(0,2))*60+Number(s.slice(3)):0;
const length=(a,b)=>(mins(b)-mins(a)+1440)%1440;
const duration=n=>Math.floor(n/60)+'h '+String(n%60).padStart(2,'0')+'m';
const initialPlan={bed:'22:00',wake:'06:00'};
export function Night({open}){
 const [plan,save]=useLocalStorage('swanNightPlan',initialPlan);
 const {sleepData}=useApp(),recent=sleepData[todayStr()];
 const [bed,B]=useState(plan.bed),[wake,W]=useState(plan.wake);
 const actual=recent?recent.bedtime&&recent.wakeup?length(recent.bedtime,recent.wakeup):Math.round(recent.hours*60):null;
 const goal=length(plan.bed,plan.wake);
 if(open)return <button className="sbox mini2 night2" onClick={open}><small>☾ SLEEP</small><strong>{actual==null?'Log night':duration(actual)}</strong><span>Plan · {plan.bed} – {plan.wake}</span></button>;
 return <section className="sbox night2 pair2 s2"><div style={{textAlign:'center'}}><svg viewBox="0 0 280 145" style={{maxWidth:296}}>
 {Array.from({length:61},(_,i)=><line key={i} x1="140" y1="9" x2="140" y2={i%5?23:30} transform={'rotate('+(i*3-90)+' 140 136)'} strokeWidth="4" strokeLinecap="round" stroke={actual!=null&&i/61<actual/goal?'#9982ce':'#d5bdd969'}/>)}
 <text x="140" y="74" fontSize="28" fill="#9576bb" textAnchor="middle">☾ ✦</text><text x="140" y="112" fontSize="28" fill="var(--text)" textAnchor="middle">{actual==null?'No log':duration(actual)}</text><text x="140" y="135" textAnchor="middle" fill="var(--text2)" fontSize="12">LAST NIGHT</text></svg></div>
 <div><small>MY SLEEP PLAN</small><h2>{duration(goal)} in bed</h2><p>{plan.bed} – {plan.wake} · Changes here only affect Swan.</p>
 <form className="line2" onSubmit={e=>{e.preventDefault();save({bed,wake})}}><label>Bedtime <input type="time" required value={bed} onChange={e=>B(e.target.value)}/></label><label>Wake up <input type="time" required value={wake} onChange={e=>W(e.target.value)}/></label><button className="btn btn-primary" disabled={!length(bed,wake)||bed===plan.bed&&wake===plan.wake}>Save plan</button></form>
 <p>First five minutes · Sit up, put your phone away and open the curtains.</p></div></section>
}
export function Glass(){
 const {waterData,setWaterData}=useApp(),day=todayStr(),cups=waterData[day]||0;
 const [size,S]=useLocalStorage('swanCupSize',250),[history,H]=useLocalStorage('swanDrinks',{}),[custom,C]=useState(''),[edit,E]=useState(false);
 const stack=history[day]||[],before=stack.at(-1);
 const ml=Math.round(cups*250);
 function pour(n){if(!Number.isFinite(n)||n<=0)return;
 setWaterData(p=>({...p,[day]:(ml+n)/250}));H(p=>({...p,[day]:[...stack,ml]}))}
 function undo(){setWaterData(p=>({...p,[day]:(before??Math.max(0,ml-250))/250}));H(p=>({...p,[day]:stack.slice(0,-1)}))}
 const scale=Math.max(1000,Math.ceil(ml/1000)*1000);
 const level=127-105*ml/scale;
 const glasses=Number((ml/size).toFixed(2));
 return <section className="dash-card pond">
  <div className="day-line"><h3>Water today</h3><button aria-expanded={edit} onClick={()=>E(!edit)}>{edit?'Close':'Edit'}</button></div>
  <div className="pond-body">
   <svg viewBox="0 0 144 145" aria-hidden="true">
    <defs>
     <linearGradient id="dew"><stop stopColor="#fff"/><stop offset=".28" stopColor="#dccdff" stopOpacity=".42"/><stop offset=".78" stopColor="#ad95dd" stopOpacity=".44"/><stop offset="1" stopColor="#fff"/></linearGradient>
     <linearGradient id="pool" x2="0" y2="1"><stop stopColor="#b3f6fa"/><stop offset="1" stopColor="#9992ec"/></linearGradient>
     <clipPath id="inside"><path d="M23 22H121L110 121Q72 139 34 121Z"/></clipPath>
    </defs>
    <ellipse cx="72" cy="131" rx="49" ry="8" fill="#ae79be36"/>
    <path d="M20 21H124L113 122Q72 145 31 122Z" fill="url(#dew)" stroke="white" strokeWidth="3"/>
    <ellipse cx="72" cy="21" rx="52" ry="10" fill="#af93e478" stroke="white" strokeWidth="3"/>
    <g clipPath="url(#inside)">
    {ml>0&&<g style={{transform:'translateY('+level+'px)'}}>
      <path fill="#8f9ae8" d="M0 1Q34 -4 73 1T150 1V140H0Z"/>
      <path className="ripple" fill="url(#pool)" d="M-20 1Q25 6 70 1T160 1V140H-20Z"/>
      <g fill="white" opacity=".76"><circle cx="50" cy="21" r="3"/><circle cx="56" cy="14" r="1.8"/><circle cx="99" cy="38" r="2"/></g>
    </g>}
    <path stroke="white" strokeWidth="5" strokeLinecap="round" opacity=".65" d="M32 39L37 84"/>
    </g>
    <image href={swan} x="46" y={Math.max(32,level-36)} width="52" height="52"/>
    <path fill="white" d="M13 49l3 9 7 3-7 3-3 9-3-9-7-3 7-3ZM127 81l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>
   </svg>
   <div><strong aria-live="polite">{ml} ml</strong><p>{(stack[0]??ml)>0?'Estimated total':'Logged today'}</p><p>{glasses} {glasses===1?'glass':'glasses'} · {size} ml each</p>
   <div className="scale6" role="meter" aria-label="Water in ml" aria-valuenow={ml} aria-valuemin={0} aria-valuemax={scale}><i style={{width:ml/scale*100+'%'}}/></div>
   <small>{Number((ml/1000).toFixed(3))} L · {scale/1000} L scale</small></div>
  </div>
  <div className="pour"><button onClick={()=>pour(size)}>+ Glass</button><button onClick={()=>pour(500)}>+ 500 ml</button><button disabled={!ml} aria-label="Undo last drink" onClick={undo}>↶ Undo</button></div>
  {edit&&<form className="pour" onSubmit={e=>{e.preventDefault();pour(+custom);C('')}}>
  <small>Older entries count as 250 ml per glass.</small>
  <input aria-label="Amount in ml" type="number" min="1" required placeholder="ml" value={custom} onChange={e=>C(e.target.value)}/>
  <button>Add ml</button><button type="button" disabled={!Number.isInteger(+custom)||+custom<=0} onClick={()=>{S(+custom);C('')}}>Set glass size</button></form>}
 </section>
}
export function Mind(){
 const [log,L]=useLocalStorage('swanCheckin',{}),d=todayStr();
 return <details className="sbox s2"><summary>✦ My mind today · {log[d]?'Edit check-in':'Quick check-in'}</summary>
 <div className="line2">{['Energy','Mood','Focus'].map(k=><label key={k}>{k} <select value={log[d]?.[k]||''} onChange={e=>L({...log,[d]:{...log[d],[k]:e.target.value}})}><option value="">—</option>{[1,2,3,4,5].map(v=><option value={v} key={v}>{v}/5</option>)}</select></label>)}</div></details>
}
export function Review({stats}){
 const {waterData,focusData}=useApp();
 const [log]=useLocalStorage('swanCheckin',{});
 const {days,tasksDone,tasksTotal,completionRate}=stats;
 const week=Array.from({length:7},(_,i)=>{let d=new Date();d.setDate(d.getDate()-6+i);return dateKey(d)});
 const best=week.reduce((a,b)=>(focusData[a]||0)>(focusData[b]||0)?a:b);
 const total=week.reduce((s,d)=>s+(focusData[d]||0),0);
 return <div className="s2"><div className="pair2"><section className="sbox hero2"><small>LAST SEVEN DAYS</small><h2>{duration(Math.floor(total/60))} of focus</h2><p>{total?'Most focus time · '+new Date(best+'T12:00').toLocaleDateString('en-US',{weekday:'long'})+' · '+duration(Math.round(focusData[best]/60)):'No focus sessions recorded yet.'}</p>
 <div className="line2"><div className="ring2" style={{'--pct':completionRate+'%'}}><b>{tasksTotal?completionRate+'%':'—'}</b></div><div><h3>{tasksDone} / {tasksTotal} tasks</h3><p>Selected period · {days.length} days</p></div></div></section>
 <section className="sbox"><h3>Daily patterns</h3><p>Deeper colors mean higher values. Blank days have no entry.</p>
 {['Energy','Mood','Focus','Water'].map((k,i)=><div key={k} style={{display:'grid',gridTemplateColumns:'54px repeat('+days.length+',1fr)',gap:2,margin:'8px 0'}}>{k}{days.map(d=>{const n=i===3?waterData[d]*250:+log[d]?.[k];return <span key={d} title={d+' · '+(n?n+(i===3?' ml':' / 5'):'No log')} style={{height:18,borderRadius:4,background:n?['#ca5482','#a483d5','#dd975f','#5caccf'][i]:'var(--bg3)',opacity:n ? .24+.76*n/(i===3?Math.max(...days.map(s=>waterData[s]||0))*250:5):1}}/>})}</div>)}
 <p>{days[0]} — {days.at(-1)} · Hover for values</p></section></div></div>
}
