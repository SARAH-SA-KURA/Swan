import {Week,Year} from '../Activity';
import Patterns from '../Patterns';
import {useState} from 'react';
import {Review} from '../Wellness';
import { useMemo, useRef, useEffect } from 'react';
import { useAgenda } from '../../hooks/useAgenda';
import { useGoogleCalendar } from '../../hooks/useGoogleCalendar';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { dateKey } from '../../utils/helpers';

export default function Reports() {
  const { dailyFlowData: rawFlow, calEvents, habits, habitLog, focusData, sleepData } = useApp();
  const [period,setPeriod]=useState(7);
  const google = useGoogleCalendar();
  const { data: dailyFlowData } = useAgenda(google, rawFlow, calEvents, dateKey());
  const { accent, accentRgb } = useTheme();

  // Calculate stats for last 30 days
  const stats = useMemo(() => {
    const days = [];
    for (let i = period-1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(dateKey(d));
    }

    // Daily Flow tasks from the last 30 days: dailyFlowData[day] = { folderId: [tasks] } (older data: [tasks])
    const flowTasks = days.flatMap(d => {
      const dayData = dailyFlowData?.[d];
      if (!dayData) return [];
      return Array.isArray(dayData) ? dayData : Object.values(dayData).flat();
    });
    const tasksDone = flowTasks.filter(t => t?.done).length;
    const tasksTotal = flowTasks.length;
    const completionRate = tasksTotal ? Math.round((tasksDone / tasksTotal) * 100) : 0;

    const totalFocus = days.reduce((s, d) => s + (focusData[d] || 0), 0);
    const avgFocusMins = Math.round(totalFocus / 60 / period);

    const sleepDays = days.filter(d => sleepData[d]);
    const avgSleep = sleepDays.length ? (sleepDays.reduce((s, d) => s + (sleepData[d]?.hours || 0), 0) / sleepDays.length).toFixed(1) : 0;

    const habitDays = {};
    habits.forEach(h => {
      let count = 0;
      days.forEach(d => { if (habitLog[`${h.id}_${d}`]) count++; });
      habitDays[h.id] = count;
    });
    const avgHabitRate = habits.length ? Math.round(Object.values(habitDays).reduce((s, c) => s + c, 0) / (habits.length * period) * 100) : 0;

    return { days, tasksDone, tasksTotal, completionRate, totalFocus, avgFocusMins, avgSleep, avgHabitRate, habitDays };
  }, [period,dailyFlowData, habits, habitLog, focusData, sleepData]);

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Reports</h2><div className="pills">{[7,14,30].map(n=><button key={n} aria-pressed={n===period} onClick={()=>setPeriod(n)}>{n} days</button>)}</div>
      </div>

      <Review stats={stats}/>
      <div className="dash-stats" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-value">{stats.completionRate}%</div>
          <div className="stat-label">Task Completion</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avgFocusMins}m</div>
          <div className="stat-label">Avg Daily Focus</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avgSleep}h</div>
          <div className="stat-label">Avg Sleep</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avgHabitRate}%</div>
          <div className="stat-label">Habit Adherence</div>
        </div>
      </div>

      <Patterns days={stats.days} flow={dailyFlowData}/>
      <div className="dash-grid">
        {/* Focus Chart */}
        <div className="chart-container">
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', marginBottom: 12 }}>Focus ({period} days)</h3>
          <BarChart data={stats.days.map(d => ({ label: d.slice(8), value: Math.floor((focusData[d] || 0) / 60) }))} color={accent} />
        </div>

        {/* Sleep Chart */}
        <div className="chart-container">
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', marginBottom: 12 }}>Sleep ({period} days)</h3>
          <BarChart data={stats.days.map(d => ({ label: d.slice(8), value: sleepData[d]?.hours || 0 }))} color="var(--blue)" />
        </div>

        {/* Habit Performance */}
        <div className="chart-container">
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', marginBottom: 12 }}>Habit Performance</h3>
          {habits.length === 0 ? (
            <p style={{ color: 'var(--text3)', fontSize: 13 }}>No habits to report.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {habits.map(h => {
                const done = stats.habitDays[h.id] || 0;
                const pct = Math.round((done / period) * 100);
                return (
                  <div key={h.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: 'var(--text2)' }}>{h.name}</span>
                      <span style={{ color: 'var(--text3)' }}>{done}/{period} ({pct}%)</span>
                    </div>
                    <div style={{ height: 6, background: 'var(--bg4)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: h.color, borderRadius: 3, transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <Week flow={dailyFlowData}/>
      </div>
      <Year flow={dailyFlowData}/>
    </div>
  );
}

function BarChart({ data, color }) {
  const max = Math.max(...data.map(d => d.value), 1);
  const showEvery = Math.ceil(data.length / 15);

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 140 }}>
      {data.map((d, i) => (
        <div key={i} title={d.label+" · "+d.value} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <div style={{
            width: '100%', borderRadius: '9px 9px 3px 3px',
            background: d.value > 0 ? `linear-gradient(${color},color-mix(in srgb, ${color} 40%, transparent))` : 'var(--bg3)',
            height: `${Math.max((d.value / max) * 120, 2)}px`,
            transition: 'height 0.5s ease',
          }} />
          {i % showEvery === 0 && <span style={{ fontSize: 8, color: 'var(--text3)' }}>{d.label}</span>}
        </div>
      ))}
    </div>
  );
}

