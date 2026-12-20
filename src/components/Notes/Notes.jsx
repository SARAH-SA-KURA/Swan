import { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../shared/Toast';
import Modal from '../shared/Modal';
import CardDeco from '../shared/CardDeco';
import { todayStr, timeAgo } from '../../utils/helpers';

// Note: { id, title, body, pinned, createdAt, updatedAt, kind?: 'reflection', date?: 'YYYY-MM-DD' }

const REFLECTION_PROMPTS = [
  'What went well today?',
  'What can I do better tomorrow?',
  'What am I grateful for today?',
];

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

const isEmpty = (n) => !n.title.trim() && !n.body.trim();

function snippet(body) {
  const line = body.split('\n').map(l => l.trim()).find(Boolean) || '';
  return line.length > 90 ? line.slice(0, 90) + '…' : line;
}

function wordCount(text) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

export default function Notes() {
  const { notes, setNotes } = useApp();
  const showToast = useToast();
  const today = todayStr();

  // The Planner can ask to open a specific note (its day's reflection)
  const [selectedId, setSelectedId] = useState(() => sessionStorage.getItem('openNoteId'));
  useEffect(() => { sessionStorage.removeItem('openNoteId'); }, []);
  const [query, setQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pendingFocus = useRef(null); // 'title' | 'first-answer' to focus after creating a note
  const titleRef = useRef(null);
  const bodyRef = useRef(null);

  // Pinned first, then most recently edited
  const sorted = useMemo(
    () => [...notes].sort((a, b) => (Number(!!b.pinned) - Number(!!a.pinned)) || (b.updatedAt || '').localeCompare(a.updatedAt || '')),
    [notes],
  );

  const q = query.trim().toLowerCase();
  const visible = q
    ? sorted.filter(n => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
    : sorted;

  // If nothing (or a deleted note) is selected, show the first note
  const activeId = notes.some(n => n.id === selectedId) ? selectedId : (sorted[0]?.id ?? null);
  const active = notes.find(n => n.id === activeId) || null;

  // Move focus into the editor after creating a note
  useEffect(() => {
    const field = pendingFocus.current;
    if (!field) return;
    pendingFocus.current = null;
    const el = field === 'title' ? titleRef.current : bodyRef.current;
    if (!el) return;
    el.focus();
    if (field === 'first-answer') {
      // Reflection: start typing on the line right under the first question
      const pos = el.value.indexOf('\n') + 1;
      el.setSelectionRange(pos, pos);
    }
  }, [activeId]);

  // Leaving the page: drop notes that were created but never written in
  useEffect(() => () => setNotes(prev => (prev.some(isEmpty) ? prev.filter(n => !isEmpty(n)) : prev)), [setNotes]);

  // Switching notes drops the previous one if it is still empty
  const withoutEmptyCurrent = (list, keepId) =>
    list.filter(n => n.id === keepId || n.id !== activeId || !isEmpty(n));

  const select = (id) => {
    if (id === activeId) return;
    setNotes(prev => withoutEmptyCurrent(prev, id));
    setSelectedId(id);
  };

  const createNote = (fields = {}, focus = 'title') => {
    const now = new Date().toISOString();
    const note = { id: newId(), title: '', body: '', pinned: false, createdAt: now, updatedAt: now, ...fields };
    setNotes(prev => [note, ...withoutEmptyCurrent(prev, note.id)]);
    setSelectedId(note.id);
    setQuery('');
    pendingFocus.current = focus;
  };

  const openReflection = () => {
    const existing = notes.find(n => n.kind === 'reflection' && n.date === today);
    if (existing) { select(existing.id); setQuery(''); return; }
    const dateLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    createNote({
      kind: 'reflection',
      date: today,
      title: `Reflection · ${dateLabel}`,
      body: REFLECTION_PROMPTS.map(p => `${p}\n`).join('\n'),
    }, 'first-answer');
  };

  const update = (field, value) => {
    const now = new Date().toISOString();
    setNotes(prev => prev.map(n => (n.id === activeId ? { ...n, [field]: value, updatedAt: now } : n)));
  };

  const togglePin = () => {
    if (!active) return;
    setNotes(prev => prev.map(n => (n.id === activeId ? { ...n, pinned: !n.pinned } : n)));
    showToast(active.pinned ? 'Note unpinned' : 'Note pinned');
  };

  const deleteActive = () => {
    setNotes(prev => prev.filter(n => n.id !== activeId));
    setSelectedId(null);
    setConfirmDelete(false);
    showToast('Note deleted');
  };

  const hasTodayReflection = notes.some(n => n.kind === 'reflection' && n.date === today);

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Notes</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="btn" onClick={openReflection}>
            {hasTodayReflection ? "Open today's reflection" : "Today's reflection"}
          </button>
          <button className="btn btn-primary" onClick={() => createNote()}>+ New note</button>
        </div>
      </div>

      <div className="notes-layout">
        {/* ── List ── */}
        <aside className="notes-list has-deco">
          <CardDeco name="turtle" corner="br" size={86} />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search notes..."
            aria-label="Search notes"
            className="notes-search"
          />
          <div className="notes-list-items" role="listbox" aria-label="Notes">
            {visible.map(n => (
              <button
                key={n.id}
                type="button"
                role="option"
                aria-selected={n.id === activeId}
                className={`notes-item${n.id === activeId ? ' active' : ''}`}
                onClick={() => select(n.id)}
              >
                <span className="notes-item-title">
                  {n.pinned && <span className="notes-pin-dot" aria-label="Pinned" title="Pinned">&#9679;</span>}
                  {n.title.trim() || 'Untitled'}
                </span>
                {snippet(n.body) && <span className="notes-item-snippet">{snippet(n.body)}</span>}
                <span className="notes-item-meta">
                  {n.kind === 'reflection' && <span className="notes-tag">Reflection</span>}
                  {timeAgo(n.updatedAt)}
                </span>
              </button>
            ))}
            {notes.length > 0 && visible.length === 0 && (
              <p className="notes-empty-small">No notes match "{query}".</p>
            )}
            {notes.length === 0 && (
              <p className="notes-empty-small">Your notes will appear here.</p>
            )}
          </div>
        </aside>

        {/* ── Editor ── */}
        <section className="notes-editor has-deco" aria-label="Note editor">
          <CardDeco name="sharks" corner="br" size={46} style={{ bottom: 40 }} />
          {active ? (
            <>
              <div className="notes-editor-bar">
                <span>
                  {active.kind === 'reflection' && <span className="notes-tag" style={{ marginRight: 8 }}>Reflection</span>}
                  Edited {timeAgo(active.updatedAt)} &middot; saved automatically
                </span>
                <span style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-ghost" onClick={togglePin} aria-pressed={!!active.pinned}>
                    {active.pinned ? 'Unpin' : 'Pin'}
                  </button>
                  <button className="btn btn-ghost notes-delete" onClick={() => setConfirmDelete(true)}>Delete</button>
                </span>
              </div>
              <input
                ref={titleRef}
                type="text"
                value={active.title}
                onChange={e => update('title', e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); bodyRef.current?.focus(); } }}
                placeholder="Title"
                aria-label="Note title"
                className="notes-title-input"
              />
              <Dictate key={active.id} append={text => setNotes(prev => prev.map(n =>
                n.id === active.id ? { ...n, body: [n.body, text].filter(Boolean).join('\n'), updatedAt: new Date().toISOString() } : n
              ))} />
              <textarea
                ref={bodyRef}
                value={active.body}
                onChange={e => update('body', e.target.value)}
                placeholder="Start writing..."
                aria-label="Note text"
                className="notes-body-input"
              />
              <div className="notes-editor-foot">{wordCount(active.body)} words</div>
            </>
          ) : (
            <div className="notes-empty">
              <p className="notes-empty-title">A quiet place for your thoughts</p>
              <p>Write ideas, plans, or end your day with a short reflection.</p>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16 }}>
                <button className="btn" onClick={openReflection}>Today's reflection</button>
                <button className="btn btn-primary" onClick={() => createNote()}>+ New note</button>
              </div>
            </div>
          )}
        </section>
      </div>

      {confirmDelete && active && (
        <Modal
          title="Delete this note?"
          onClose={() => setConfirmDelete(false)}
          actions={(
            <>
              <button className="btn" onClick={() => setConfirmDelete(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={deleteActive}>Delete</button>
            </>
          )}
        >
          <p style={{ fontSize: 13, color: 'var(--text2)' }}>
            "{active.title.trim() || 'Untitled'}" will be deleted. This can't be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}

function Dictate({append}) {
  const recognition = useRef(null);
  const [lang, setLang] = useState('ar-MA');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const Engine = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(() => () => {
    const engine = recognition.current;
    if (engine) {
      engine.onresult = engine.onerror = engine.onend = null;
      engine.abort();
    }
  }, []);
  function start() {
    setError('');
    try {
      const engine = new Engine();
      recognition.current = engine;
      engine.lang = lang;
      engine.continuous = true;
      engine.onresult = e => {
        const parts = Array.from(e.results).slice(e.resultIndex).filter(r => r.isFinal);
        setDraft(prev => [prev, ...parts.map(r => r[0].transcript)].join(' ').trim());
      };
      engine.onend = () => { recognition.current = null; setRunning(false); };
      engine.onerror = e => setError('Dictation unavailable: ' + e.error + '. Try Windows + H in the note.');
      engine.start();
      setRunning(true);
    } catch { setRunning(false); setError('Use Windows + H in the note.'); }
  }
  return <div>
    {Engine ? <>
      <select aria-label="Dictation language" disabled={running} value={lang} onChange={e=>setLang(e.target.value)}>
        <option value="ar-MA">العربية المغربية</option><option value="fr-FR">Français</option><option value="en-US">English</option>
      </select>
      <button className="btn btn-ghost" onClick={running ? ()=>recognition.current?.stop() : start}>{running?'Stop':'🎙 Dictate'}</button>
      <small>Speech may be processed online.</small>
    </> : <small>Voice typing: click in the note and press Windows + H.</small>}
    {error && <small role="alert">{error}</small>}
    {draft && <div>
      <textarea aria-label="Review dictation" value={draft} onChange={e=>setDraft(e.target.value)}/>
      <button disabled={running} className="btn btn-ghost" onClick={()=>{append(draft);setDraft('');}}>Insert</button>
      <button disabled={running} className="btn btn-ghost" onClick={()=>setDraft('')}>Discard</button>
    </div>}
  </div>;
}
