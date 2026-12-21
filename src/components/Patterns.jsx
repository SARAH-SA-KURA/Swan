import {useApp} from '../context/AppContext';
import {useLocalStorage} from '../hooks/useLocalStorage';
import {tasksForDay} from '../utils/dailyFlow';
const colors=['#c15983','#9073b8','#518faf','#67a599','#c7805e'];
function minutes(seconds){return Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'m'}
export default function Patterns({days,flow}){
 const {focusSessions,focusData,sleepData,habits,habitLog}=useApp();
 const [notes,save]=useLocalStorage('weeklyReflection',{});
 const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);const monday=d.toLocaleDateString('sv-SE');
 const totals=new Map();
 for(const f of focusSessions)if(days.includes(f.date)){
   const key=f.label?.trim()||'Focus session';totals.set(key,(totals.get(key)||0)+Number(f.duration||0));
 }
 const rows=[...totals].sort((a,b)=>b[1]-a[1]);
 const groups=days.map(k=>tasksForDay(flow[k]));
 const v=[groups.filter(a=>a.some(t=>t.done)).length,days.filter(k=>focusData[k]>0).length,days.filter(k=>sleepData[k]).length,days.filter(k=>habits.some(h=>habitLog[h.id+'_'+k])).length,groups.filter(a=>a.some(t=>t.done&&t.studyTopic)).length];
 const point=(i,r)=>[160+Math.sin(i*2*Math.PI/5)*r,128-Math.cos(i*2*Math.PI/5)*r];
 const poly=r=>v.map((_,i)=>point(i,r)).join(' ');
 const line=days.map((k,i)=>[i*300/Math.max(days.length-1,1),73-63*(focusData[k]||0)/Math.max(1,...days.map(t=>focusData[t]||0))]);
 return <div className="s2"><div className="pair2">
 <section className="sbox"><h3>Focus by session label</h3><p>{minutes(days.reduce((n,k)=>n+(focusData[k]||0),0))} · {days.length} days</p>
 <svg viewBox="-3 0 306 83" style={{width:'100%',maxHeight:105}}><defs><linearGradient id="mist" x2="0" y2="1"><stop stopColor="#ce638d" stopOpacity=".4"/><stop offset="1" stopColor="#ce638d" stopOpacity="0"/></linearGradient></defs>
 <polygon points={'0,80 '+line.join(' ')+' 300,80'} fill="url(#mist)"/><polyline points={line.join(' ')} stroke="var(--accent)" strokeWidth="2" fill="none"/>
 {line.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="2.6" fill="var(--accent)"><title>{days[i]} · {minutes(focusData[days[i]]||0)}</title></circle>)}</svg>
 <div style={{maxHeight:180,overflowY:'auto'}}>{rows.length?rows.map(([k,n],i)=><div key={k} style={{marginTop:9}}><span style={{float:'right'}}>{minutes(n)}</span>{k}<div style={{height:7,marginTop:4,background:'var(--bg3)',borderRadius:8}}><div style={{width:100*n/rows[0][1]+'%',height:7,borderRadius:8,background:colors[i%5]}}/></div></div>):<p>Name a Focus session after a subject to see it here.</p>}</div></section>
 <section className="sbox"><h3>Consistency</h3><p>Days with at least one entry or completed task · out of {days.length}</p>
 <svg viewBox="0 0 320 242" style={{width:'100%',height:242}}>{[20,40,60,80].map(r=><polygon key={r} points={poly(r)} stroke="var(--border3)" fill="none"/>)}
 <polygon points={v.map((n,i)=>point(i,n*80/days.length)).join(' ')} stroke="var(--accent)" fill="#c45a8d38" strokeWidth="2"/>
 {['Tasks','Focus','Sleep','Habits','Study steps'].map((s,i)=><g key={s}><circle cx={point(i,v[i]*80/days.length)[0]} cy={point(i,v[i]*80/days.length)[1]} r="4" fill={colors[i]}/><text x={point(i,112)[0]} y={point(i,112)[1]+4} fill="var(--text)" textAnchor="middle" fontSize="12">{s} · {v[i]}</text></g>)}</svg></section></div>
 <details className="sbox"><summary>Weekly reflection · Week of {monday}</summary><p>What worked? What would make the next session easier?</p>
 <textarea aria-label="Weekly reflection" style={{width:'100%',minHeight:85,padding:12,background:'var(--bg2)',color:'var(--text)',borderRadius:12,border:'1px solid var(--border)'}} value={notes[monday]||''} onChange={e=>save({...notes,[monday]:e.target.value})}/></details>
 </div>
}
