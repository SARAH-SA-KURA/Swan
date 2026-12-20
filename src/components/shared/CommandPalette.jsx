import { useState, useEffect, useRef } from 'react';

const COMMANDS = [
  { id: 'dashboard', label: 'Go to Dashboard', shortcut: 'D' },
  { id: 'planner',   label: 'Go to Planner',   shortcut: 'L' },
  { id: 'habits',    label: 'Go to Habits',    shortcut: 'H' },
  { id: 'focus',     label: 'Go to Focus',     shortcut: 'F' },
  { id: 'sleep',     label: 'Go to Sleep',     shortcut: 'S' },
  { id: 'prayers',   label: 'Go to Prayers',   shortcut: 'P' },
  { id: 'notes',     label: 'Go to Notes',     shortcut: 'N' },
  { id: 'reports',   label: 'Go to Reports',   shortcut: 'R' },
  { id: 'theme',     label: 'Toggle Theme',    shortcut: 'T' },
];

export default function CommandPalette({ onNavigate, onToggleTheme, onClose }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef();

  const filtered = COMMANDS.filter(c => c.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => { setSelected(0); }, [query]);

  const execute = (cmd) => {
    if (cmd.id === 'theme') { onToggleTheme(); }
    else { onNavigate(cmd.id); }
    onClose();
  };

  const handleKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => Math.min(s + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(s => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter' && filtered[selected]) { execute(filtered[selected]); }
    else if (e.key === 'Escape') { onClose(); }
  };

  return (
    <div className="cmd-overlay" onClick={onClose}>
      <div className="cmd-palette" onClick={e => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="cmd-input"
          placeholder="Type a command..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKey}
        />
        <div className="cmd-results">
          {filtered.map((cmd, i) => (
            <div
              key={cmd.id}
              className={`cmd-item${i === selected ? ' selected' : ''}`}
              onClick={() => execute(cmd)}
              onMouseEnter={() => setSelected(i)}
            >
              <span className="cmd-item-label">{cmd.label}</span>
              <span className="cmd-item-shortcut">{cmd.shortcut}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
