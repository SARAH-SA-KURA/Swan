import {useState} from 'react';
import {useApp} from '../context/AppContext';
import {dateKey} from '../utils/helpers';
import {tasksForDay} from '../utils/dailyFlow';


function useDay(flow){
 const {habitLog,focusData,sleepData}=useApp();

 const checks={};
 for(const [key,value] of Object.entries(habitLog)){
   const day=key.slice(-10);
   if(value) checks[day]=(checks[day]||0)+1;
 }
 return date=>{
   const key=dateKey(date),tasks=tasksForDay(flow?.[key]).filter(t=>t.done).length;
   const habits=checks[key]||0,focus=focusData[key]||0;
   return {key,date,tasks,habits,focus,sleep:sleepData[key]?.hours,
     count:tasks+habits+Number(focus>0)};
 };
}
export function Week({flow}){
 const day=useDay(flow),[tab,select]=useState('Tasks');
 const days=Array.from({length:7},(_,i)=>{
   const d=new Date();
   d.setDate(d.getDate()+i-6);
   const data=day(d);
   return {...data,value:tab==='Focus'?Math.round(data.focus/60):data[tab.toLowerCase()]};
 });
 const max=Math.max(1,...days.map(d=>d.value||0));
 return <section className="chart-container">
   <h3>Weekly activity</h3>
   <div className="pills">{['Tasks','Habits','Focus','Sleep'].map(k=><button key={k} aria-pressed={tab===k} onClick={()=>select(k)}>{k}</button>)}</div>
   <div className="seven">{days.map(({key,date,value})=><div key={key} title={key}>
    <b>{value==null?'—':+Number(value).toFixed(1)+(tab==='Sleep'?'h':tab==='Focus'?'m':'')}</b>
    <i style={{height:(value||0)*96/max}}/>
    {date.toLocaleDateString('en',{weekday:'short'})}
   </div>)}</div>
   <small>Last 7 days · {tab==='Tasks'?'Completed tasks':tab==='Habits'?'Habit checks':tab==='Focus'?'Focus minutes':'Hours asleep'}</small>
 </section>
}
export function Year({flow}){
 const day=useDay(flow),now=new Date(),current=now.getFullYear();
 const [year,setYear]=useState(current),[selected,pick]=useState(dateKey(now));
 const offset=(new Date(year,0,1).getDay()+6)%7,days=[];
 for(let date=new Date(year,0,1);date.getFullYear()===year;date.setDate(date.getDate()+1)){
   days.push(day(new Date(date)));
 }
 const active=days.filter(d=>d.date<=now&&d.count).length;
 const detail=days.find(d=>d.key===selected);
 const describe=d=>d.key+' · '+d.tasks+' tasks · '+d.habits+' habits · '+Math.round(d.focus/60)+' min focus';
 return <footer className="chart-container garden">
  <div className="day-line"><h3>{year} · {active} active {active===1?'day':'days'}</h3>
   <div className="pills">{[year-1,year,year+1].map(y=><button key={y} disabled={y>current||y<1} aria-pressed={y===year} onClick={()=>{setYear(y);pick(y===current?dateKey(now):y+'-01-01')}}>{y}</button>)}</div>
  </div>
  <p>Each square is a day. Count one point per finished task and habit check, plus one for a day with focus time.</p>
  <div style={{overflowX:'auto',padding:4}}>
   <div className="garden-grid" style={{gridTemplateColumns:'32px repeat('+Math.ceil((days.length+offset)/7)+',1fr)'}}>
   {['Mon','Wed','Fri','Sun'].map((label,i)=><span key={label} style={{gridRow:i*2+2,gridColumn:1}}>{label}</span>)}
   {days.map((d,i)=>{
     const col=Math.floor((offset+i)/7)+2;
     return <div key={d.key} style={{display:'contents'}}>
      {d.date.getDate()===1&&<span style={{gridRow:1,gridColumn:col}}>{d.date.toLocaleDateString('en',{month:'short'})}</span>}
      <button title={describe(d)} aria-label={describe(d)} disabled={d.date>now} aria-pressed={d.key===selected}
       className={'tile tone'+Math.min(4,d.count)} style={{gridColumn:col,gridRow:(offset+i)%7+2}} onClick={()=>pick(d.key)}/>
     </div>
   })}
   </div>
  </div>
  <div className="day-line"><span>{detail&&describe(detail)}</span><div className="scale">Less {[0,1,2,3,4].map(n=><i key={n} className={'tile tone'+n}/>)} More</div></div>

 </footer>
}
