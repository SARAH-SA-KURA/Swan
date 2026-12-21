import {useEffect,useState} from 'react';
import {dateKey} from '../utils/helpers';
import {tasksForDay} from '../utils/dailyFlow';
const minute=s=>s?Number(s.slice(0,2))*60+Number(s.slice(3,5)):0;
export default function Week({selected,select,events,flow,google}){
 const [now,set]=useState(new Date());
 useEffect(()=>{let h=setInterval(()=>set(new Date()),30000);return ()=>clearInterval(h)},[]);
 const start=new Date(selected+'T12:00');
 start.setDate(start.getDate()-(start.getDay()+6)%7);
 function day(i){let d=new Date(start);d.setDate(d.getDate()+i);return dateKey(d)}
 const first=day(0),last=day(6);
 const {loadMonth,connected}=google;
 useEffect(()=>{
  if(!connected)return;
  const other=[first,last].find(s=>s.slice(0,7)!==selected.slice(0,7));
  if(other)loadMonth(+other.slice(0,4),+other.slice(5,7)-1)
 },[connected,first,last,selected,loadMonth]);
 const dates=Array.from({length:7},(_,i)=>day(i));
 const entries=dates.map(d=>[...events.filter(e=>e.date===d),...tasksForDay(flow[d]).map(t=>({...t,title:t.label||t.name,task:true}))]);
 const timed=entries.flat().filter(e=>e.time);
 const lo=Math.min(7,...timed.map(e=>Math.floor(minute(e.time)/60)));
 const hi=Math.max(23,...timed.map(e=>Math.ceil((minute(e.endTime)||minute(e.time)+35)/60)));
 const hours=Array.from({length:hi-lo+1},(_,i)=>i+lo);
 const pos=t=>minute(t)-lo*60;
 return <section className="sbox s2"><div className="line2"><button className="btn" aria-label="Previous week" onClick={()=>select(day(-7))}>←</button><b>{first}  —  {last}</b><button className="btn" aria-label="Next week" onClick={()=>select(day(7))}>→</button><small>Choose a day to see its checklist below</small></div>
 <div className="week2"><div style={{minWidth:840}}><div className="weekgrid2 weekhead2"><span/>{dates.map((d,i)=><button key={d} aria-pressed={d===selected} onClick={()=>select(d)}>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]} {+d.slice(8)}<br/><small>{entries[i].filter(x=>!x.time).length} untimed</small></button>)}</div>
 <div className="weekgrid2"><div>{hours.map(h=><div style={{height:60,fontSize:11}} key={h}>{String(h).padStart(2,'0')}:00</div>)}</div>
 {dates.map((d,i)=>{
 const a=entries[i].filter(e=>e.time).sort((x,y)=>pos(x.time)-pos(y.time));let lanes=[],cluster=[],placed=[],until=-1;
 for(const e of a){const y=pos(e.time),h=Math.max(33,e.endTime?pos(e.endTime)-y:35);if(y>=until){lanes=[];cluster=[]}let col=lanes.findIndex(u=>u<=y);if(col<0)col=lanes.length;lanes[col]=y+h;until=Math.max(until,y+h);const item={e,y,h,col};placed.push(item);cluster.push(item);for(const x of cluster)x.cols=lanes.length;}
 const n=now.getHours()*60+now.getMinutes()-lo*60;
 return <div key={d} className="day2">{placed.map(({e,y,h,col,cols},j)=><button className={'block2 '+(e.task?'task2':'')} key={j} onClick={()=>select(d)} title={[e.time,e.endTime,e.title].filter(Boolean).join(' · ')} style={{top:y,height:h-2,left:100*col/cols+'%',width:100/cols+'%',textDecoration:e.done?'line-through':'none'}}>{e.time}{e.endTime?'–'+e.endTime:''}<br/>{e.done?'✓ ':''}{e.title}</button>)}
 {d===dateKey(now)&&n>=0&&n<hours.length*60&&<div className="now2" style={{top:n}}/>}</div>})}</div></div></div></section>
}
