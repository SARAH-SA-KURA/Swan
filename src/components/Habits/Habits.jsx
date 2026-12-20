import { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../shared/Toast';
import { todayStr, dateKey } from '../../utils/helpers';
import { HABIT_COLORS } from '../../utils/constants';
import Modal from '../shared/Modal';

export default function Habits() {
  const { habits, addHabit, updateHabit, deleteHabit, habitLog, toggleHabitDay } = useApp();
  const showToast = useToast();
  const today = todayStr();

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: '', color: HABIT_COLORS[0], icon: '' });

  const openAdd = () => { setEditId(null); setForm({ name: '', color: HABIT_COLORS[0], icon: '' }); setShowModal(true); };
  const openEdit = (h) => { setEditId(h.id); setForm({ name: h.name, color: h.color, icon: h.icon || '' }); setShowModal(true); };

  const handleSave = () => {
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
    while (habitLog[`${habitId}_${dateKey(d)}`]) { streak++; d.setDate(d.getDate() - 1); }
    return streak;
  };

  const get30 = (habitId) => {
    let done = 0;
    for (let i = 0; i < 30; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (habitLog[`${habitId}_${dateKey(d)}`]) done++; }
    return done;
  };

  const doneToday = habits.filter(h => habitLog[`${h.id}_${today}`]).length;

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Habits</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, color: 'var(--text3)' }}>{doneToday}/{habits.length} today</span>
          <button className="btn btn-primary" onClick={openAdd}>+ New Habit</button>
        </div>
      </div>

      {habits.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>
          <p>No habits yet. Create your first habit to start tracking!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {habits.map(h => {
            const streak = getStreak(h.id);
            const done30 = get30(h.id);
            const pct = Math.round((done30 / 30) * 100);
            const isDone = habitLog[`${h.id}_${today}`];
            return (
              <div key={h.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
                background: 'var(--bg2)', border: `1px solid ${isDone ? h.color + '40' : 'var(--border)'}`,
                borderRadius: 'var(--radius)', transition: 'all 0.2s',
                borderLeftWidth: 3, borderLeftColor: h.color,
              }}>
                {/* Check circle */}
                <div
                  onClick={() => toggleHabitDay(h.id, today)}
                  style={{
                    width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                    border: `2px solid ${isDone ? h.color : 'var(--border)'}`,
                    background: isDone ? h.color : 'transparent',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, color: '#fff', transition: 'all 0.15s',
                  }}
                >
                  {isDone && '\u2713'}
                </div>

                {/* Name */}
                <span style={{
                  flex: 1, fontSize: 14, fontWeight: 600,
                  color: isDone ? 'var(--text3)' : 'var(--text)',
                  textDecoration: isDone ? 'line-through' : 'none',
                }}>{h.name}</span>

                {/* 30-day mini bar */}
                <div style={{ width: 80, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ flex: 1, height: 4, background: 'var(--bg4)', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: h.color, borderRadius: 2, transition: 'width 0.5s' }} />
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--text3)', minWidth: 28 }}>{pct}%</span>
                </div>

                {/* Streak */}
                {streak > 0 && (
                  <span style={{ fontSize: 11, color: 'var(--gold)', fontWeight: 700, minWidth: 30, textAlign: 'center' }}>{streak}d</span>
                )}

                {/* Edit + Delete */}
                <button className="btn btn-ghost" onClick={() => openEdit(h)} style={{ padding: '2px 6px', fontSize: 11 }}>&#9998;</button>
                <button className="btn btn-ghost" onClick={() => handleDelete(h.id)} style={{ padding: '2px 6px', fontSize: 11, color: 'var(--red)' }}>&times;</button>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <Modal
          title={editId ? 'Edit Habit' : 'New Habit'}
          onClose={() => setShowModal(false)}
          actions={
            <>
              <button className="btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save</button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input type="text" placeholder="Habit name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} autoFocus />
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
    </div>
  );
}
