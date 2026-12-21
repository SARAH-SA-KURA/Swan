import { useState, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useGoogleCalendar } from '../../hooks/useGoogleCalendar';
import { authAPI } from '../../utils/api';
import { sendMessage, findLatestChatId } from '../../services/telegram';
import { TELEGRAM_DEFAULTS } from '../../hooks/useTelegramBot';
import { getHijriString } from '../../utils/hijri';
import Modal from '../shared/Modal';
import Sticker from '../shared/Sticker';

const NAV_PAGES = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'goals', label: 'Goals' },
  { id: 'planner',   label: 'Planner' },
  { id: 'habits',    label: 'Habits' },
  { id: 'focus',     label: 'Focus' },
  { id: 'sleep',     label: 'Sleep' },
  { id: 'prayers',   label: 'Prayers' },
  { id: 'notes',     label: 'Notes' },
  { id: 'reports',   label: 'Reports' },
];

export default function Navbar({ currentPage, onNavigate, musicOpen = false, onToggleMusic = () => {} }) {
  const [musicCurrent] = useLocalStorage('musicNow', null);
  const hasMusic = !!musicCurrent;
  const [time, setTime] = useState(new Date());
  const [showThemePanel, setShowThemePanel] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const now = time;
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const hijriStr = getHijriString(now, true);
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  return (
    <nav className="top-navbar">
      <div className="navbar-logo">
        <span className="brand-logo" role="img" aria-label="Swan" style={{ height: 30 }} />
      </div>

      <div className="navbar-links">
        {NAV_PAGES.map(p => (
          <button
            key={p.id}
            className={`nav-item${currentPage === p.id ? ' active' : ''}`}
            onClick={() => onNavigate(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="navbar-right">
        <div className="navbar-date">
          <span className="clock-date">{dateStr}</span>
          <span className="navbar-date-sep">/</span>
          <span className="clock-hijri">{hijriStr}</span>
        </div>

        <div className="navbar-clock-box">
          <span className="clock-time">{timeStr}</span>
        </div>

        <button
          className={`navbar-icon-btn${musicOpen ? ' on' : ''}`}
          onClick={onToggleMusic}
          title="Music"
          aria-label="Music"
          aria-pressed={musicOpen}
          style={{ position: 'relative', fontSize: 15 }}
        >
          {'♫'}
          {!musicOpen && hasMusic && <span className="music-dot" aria-hidden="true" />}
        </button>

        <button className="navbar-icon-btn" onClick={() => setShowThemePanel(v => !v)} title="Appearance">
          {'\u2699'}
        </button>

        <FocusButton onNavigate={onNavigate} tick={time} />
      </div>

      {showThemePanel && (
        <ThemePanel
          onClose={() => setShowThemePanel(false)}
          onOpenSettings={() => { setShowThemePanel(false); setShowSettings(true); }}
        />
      )}

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </nav>
  );
}

// Top-right Focus button: starts a session in one click, then shows what's happening
const FOCUS_MOODS = ['Focusing', 'In the zone', 'Swan mode', 'Deep work'];

function FocusButton({ onNavigate, tick }) {
  const { focusRunning, focusPaused, focusElapsed, startFocus } = useApp();
  const mm = String(Math.floor(focusElapsed / 60)).padStart(2, '0');
  const ss = String(focusElapsed % 60).padStart(2, '0');
  const clock = focusElapsed >= 3600 ? `${Math.floor(focusElapsed / 3600)}:${String(Math.floor((focusElapsed % 3600) / 60)).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
  // a new playful word every 30 seconds while focusing
  const word = FOCUS_MOODS[Math.floor(tick.getTime() / 30000) % FOCUS_MOODS.length];

  const state = !focusRunning ? 'idle' : focusPaused ? 'paused' : 'running';
  const click = () => {
    if (!focusRunning) startFocus();
    onNavigate('focus');
  };

  return (
    <button
      className={`focus-cta is-${state}`}
      onClick={click}
      title={state === 'idle' ? 'Start focusing' : 'Open the Focus timer'}
      aria-label={state === 'idle' ? 'Start focusing' : state === 'paused' ? `On a break, ${clock}. Open the Focus timer` : `Focusing, ${clock}. Open the Focus timer`}
    >
      {state === 'idle' && <><span aria-hidden="true">{'▶'}</span> Focus</>}
      {state === 'running' && (
        <>
          <span className="focus-cta-dot" aria-hidden="true" />
          <Sticker name="swan" size="16px" />
          <span className="focus-cta-word">{word}</span>
          <span className="focus-cta-time">{clock}</span>
        </>
      )}
      {state === 'paused' && (
        <>
          <Sticker name="coffee" size="16px" />
          <span className="focus-cta-word">On a break</span>
          <span className="focus-cta-time">{clock}</span>
        </>
      )}
    </button>
  );
}

function ThemePanel({ onClose, onOpenSettings }) {
  const { isDark, colorTheme, changeMode, changeColorTheme, COLOR_THEMES } = useTheme();

  const colors = Object.entries(COLOR_THEMES).map(([name, t]) => ({ name, label: t.label, color: t.swatch }));

  return (
    <div className="theme-panel" onClick={e => e.stopPropagation()}>
      <div className="theme-panel-header">
        <span className="theme-panel-title">Appearance</span>
        <button className="theme-panel-close" onClick={onClose}>&times;</button>
      </div>

      <div className="tp-section">
        <div className="tp-label">Color Theme</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {colors.map(c => (
            <button
              key={c.name}
              onClick={() => changeColorTheme(c.name)}
              aria-pressed={colorTheme === c.name}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                padding: '10px 4px', minWidth: 0, borderRadius: 'var(--radius)',
                border: '1px solid var(--border)',
                // selected ring drawn inside, so the button never grows
                boxShadow: colorTheme === c.name ? 'inset 0 0 0 2px var(--accent)' : 'none',
                background: colorTheme === c.name ? 'var(--accent-soft)' : 'var(--bg3)',
                cursor: 'pointer', transition: 'all 0.15s',
              }}
            >
              <span style={{
                width: 22, height: 22, borderRadius: '50%', background: c.color,
                flexShrink: 0, border: '2px solid rgba(255,255,255,0.15)',
              }} />
              <span style={{
                fontSize: 12, fontWeight: colorTheme === c.name ? 600 : 500,
                color: colorTheme === c.name ? 'var(--text)' : 'var(--text2)',
              }}>{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="tp-section">
        <div className="tp-label">Mode</div>
        <div className="tp-mode-btns">
          <button className={`tp-mode-btn${!isDark ? ' active' : ''}`} onClick={() => changeMode('light')}>
            {'\u2600\uFE0F'} Light
          </button>
          <button className={`tp-mode-btn${isDark ? ' active' : ''}`} onClick={() => changeMode('dark')}>
            {'\u263E'} Dark
          </button>
        </div>
      </div>

      <button
        onClick={onOpenSettings}
        style={{
          width: '100%', padding: '10px 12px', borderRadius: 'var(--radius)',
          border: '1px solid var(--border)', background: 'var(--bg3)',
          color: 'var(--text2)', cursor: 'pointer', fontSize: 12, fontWeight: 500,
          transition: 'all 0.15s', display: 'flex', alignItems: 'center',
          justifyContent: 'center', gap: 6, marginBottom: 8,
        }}
      >
        {'\u2699'} Settings — API Keys, Calendar & Telegram
      </button>

      <LogoutButton onClose={onClose} />
    </div>
  );
}

function LogoutButton({ onClose }) {
  const { logout, user } = useAuth();
  return (
    <button
      onClick={() => { logout(); onClose(); }}
      style={{
        width: '100%', padding: '8px 12px', borderRadius: 'var(--radius)',
        border: '1px solid var(--red)', background: 'transparent',
        color: 'var(--red)', cursor: 'pointer', fontSize: 12, fontWeight: 500,
        transition: 'all 0.15s', display: 'flex', alignItems: 'center',
        justifyContent: 'center', gap: 6,
      }}
    >
      Logout {user?.name ? `(${user.name})` : ''}
    </button>
  );
}

function SettingsModal({ onClose }) {
  const { waterTarget, setWaterTarget } = useApp();
  const [iftarTime, setIftarTime] = useLocalStorage('iftarTime', '');
  const [aiKey, setAiKey] = useLocalStorage('dailyFlowAiKey', '');
  const [telegramRaw, setTelegram] = useLocalStorage('telegramSettings', TELEGRAM_DEFAULTS);
  const telegram = { ...TELEGRAM_DEFAULTS, ...telegramRaw };

  const [form, setForm] = useState({
    iftarTime: iftarTime || '',
    waterTarget: waterTarget || 8,
    aiKey: aiKey || '',
    botToken: telegram.botToken || '',
    chatId: telegram.chatId || '',
    reminderTime: telegram.reminderTime || '21:00',
    enabled: telegram.enabled || false,
    prayerReminderMinutes: telegram.prayerReminderMinutes || 0,
    commandsEnabled: telegram.commandsEnabled !== false,
  });

  const [testStatus, setTestStatus] = useState(null);

  const handleSave = () => {
    setIftarTime(form.iftarTime);
    setWaterTarget(form.waterTarget);
    setAiKey(form.aiKey);
    setTelegram({
      botToken: form.botToken,
      chatId: form.chatId,
      reminderTime: form.reminderTime,
      enabled: form.enabled,
      prayerReminderMinutes: form.prayerReminderMinutes,
      commandsEnabled: form.commandsEnabled,
    });
    // Sync to server
    authAPI.updateSettings({
      iftarTime: form.iftarTime,
      waterTarget: form.waterTarget,
      openaiKey: form.aiKey,
      telegramBotToken: form.botToken,
      telegramChatId: form.chatId,
      telegramReminderTime: form.reminderTime,
      telegramEnabled: form.enabled,
    }).catch(() => {});
    onClose();
  };

  const sendTestMessage = async () => {
    if (!form.botToken || !form.chatId) {
      setTestStatus({ ok: false, text: 'Enter the bot token and chat ID first.' });
      return;
    }
    setTestStatus({ ok: false, text: 'Sending...' });
    try {
      await sendMessage(form.botToken, form.chatId, '<b>Swan</b> is connected. Send /help to see what I can do.');
      setTestStatus({ ok: true, text: 'Sent! Check Telegram.' });
    } catch (err) {
      setTestStatus({ ok: false, text: `Could not send: ${err.message}` });
    }
  };

  const detectChatId = async () => {
    if (!form.botToken) {
      setTestStatus({ ok: false, text: 'Paste the bot token first.' });
      return;
    }
    setTestStatus({ ok: false, text: 'Looking for your message...' });
    try {
      const found = await findLatestChatId(form.botToken);
      if (!found) {
        setTestStatus({ ok: false, text: 'No message found. Send any message to your bot in Telegram, then try again.' });
        return;
      }
      setForm(p => ({ ...p, chatId: found.id }));
      setTestStatus({ ok: true, text: `Found ${found.name ? found.name + "'s" : 'your'} chat. Press Save to keep it.` });
    } catch (err) {
      setTestStatus({ ok: false, text: `Could not check: ${err.message}` });
    }
  };

  const inputStyle = {
    width: '100%', padding: '10px 12px', borderRadius: 'var(--radius)',
    border: '1px solid var(--border)', background: 'var(--bg3)',
    color: 'var(--text)', fontSize: 13, outline: 'none',
    transition: 'border-color 0.15s',
  };

  const labelStyle = {
    fontSize: 11, fontWeight: 600, color: 'var(--accent)',
    textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6, display: 'block',
  };

  const helperStyle = {
    fontSize: 11, color: 'var(--text3)', marginTop: 4,
  };

  return (
    <Modal title="Settings" onClose={onClose} actions={
      <>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSave}>Save</button>
      </>
    }>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Iftar Time */}
        <div>
          <label style={labelStyle}>Iftar Time</label>
          <input
            type="time"
            value={form.iftarTime}
            onChange={e => setForm(p => ({ ...p, iftarTime: e.target.value }))}
            style={inputStyle}
          />
          <div style={helperStyle}>Shows countdown on dashboard during Ramadan</div>
        </div>

        {/* Water Target */}
        <div>
          <label style={labelStyle}>Daily Water Target (Glasses)</label>
          <input
            type="number"
            min={1}
            max={20}
            value={form.waterTarget}
            onChange={e => setForm(p => ({ ...p, waterTarget: Number(e.target.value) || 8 }))}
            style={inputStyle}
          />
        </div>

        {/* OpenAI API Key */}
        <div>
          <label style={labelStyle}>OpenAI API Key (for voice transcription)</label>
          <input
            type="password"
            value={form.aiKey}
            onChange={e => setForm(p => ({ ...p, aiKey: e.target.value }))}
            placeholder="sk-..."
            style={inputStyle}
          />
          <div style={helperStyle}>Used only for Daily Flow voice recording via Whisper</div>
        </div>

        <GoogleCalendarSettings />

        {/* Telegram Section */}
        <div style={{
          borderTop: '1px solid var(--border)', paddingTop: 16,
          display: 'flex', flexDirection: 'column', gap: 14,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16 }}>{'✈'}</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Telegram</span>
            </span>
            <Toggle on={form.enabled} onChange={v => setForm(p => ({ ...p, enabled: v }))} label="Telegram" />
          </div>
          <div style={helperStyle}>
            Swan sends your daily summary and prayer reminders, and you can add tasks and notes from your phone.
            Create a bot with @BotFather, paste its token, send any message to your bot, then press "Find my chat ID".
            Swan must be open (or in the tray) to send and receive messages.
          </div>

          <div>
            <label style={labelStyle}>Bot Token</label>
            <input
              type="password"
              value={form.botToken}
              onChange={e => setForm(p => ({ ...p, botToken: e.target.value.trim() }))}
              placeholder="123456:ABC-DEF..."
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Chat ID</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={form.chatId}
                onChange={e => setForm(p => ({ ...p, chatId: e.target.value.trim() }))}
                placeholder="e.g. 123456789"
                style={{ ...inputStyle, flex: 1 }}
              />
              <button className="btn" onClick={detectChatId} style={{ whiteSpace: 'nowrap' }}>Find my chat ID</button>
            </div>
            <div style={helperStyle}>Only messages from this chat are accepted. Messages from anyone else are ignored.</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Daily summary at</label>
              <input
                type="time"
                value={form.reminderTime}
                onChange={e => setForm(p => ({ ...p, reminderTime: e.target.value }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Prayer reminders</label>
              <select
                value={form.prayerReminderMinutes}
                onChange={e => setForm(p => ({ ...p, prayerReminderMinutes: Number(e.target.value) }))}
                style={inputStyle}
              >
                <option value={0}>Off</option>
                <option value={5}>5 min before</option>
                <option value={10}>10 min before</option>
                <option value={15}>15 min before</option>
                <option value={30}>30 min before</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontSize: 13, color: 'var(--text)', fontWeight: 500 }}>Commands from my phone</div>
              <div style={helperStyle}>/task, /note, /today, /prayers, /help</div>
            </div>
            <Toggle on={form.commandsEnabled} onChange={v => setForm(p => ({ ...p, commandsEnabled: v }))} label="Commands from my phone" />
          </div>

          <button className="btn" onClick={sendTestMessage} style={{ justifyContent: 'center', padding: '10px 14px' }}>
            {'✈'} Send test message
          </button>
          {testStatus && (
            <div role="status" style={{ fontSize: 12, color: testStatus.ok ? 'var(--green)' : 'var(--text2)', textAlign: 'center' }}>
              {testStatus.text}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

// Connect / disconnect Google Calendar (works right away, no Save needed)
function GoogleCalendarSettings() {
  const g = useGoogleCalendar();
  const [confirmOff, setConfirmOff] = useState(false);
  const helper = { fontSize: 11, color: 'var(--text3)', lineHeight: 1.5 };

  return (
    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 16 }} aria-hidden="true">{'📅'}</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Google Calendar</span>
      </span>
      {g.needsDesktop ? (
        <div style={helper}>Available in the Swan desktop app.</div>
      ) : !g.available ? (
        <div style={helper}>Not set up in this copy of Swan yet.</div>
      ) : g.connected ? (
        <>
          <div style={helper}>
            Connected as <b style={{ color: 'var(--text2)' }}>{g.account.email}</b>. Your Google events show in the Planner
            {g.account.canWrite ? ', and events you add in Swan can go to Google too.' : '.'}
          </div>
          {g.account.canWrite && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text2)', cursor: 'pointer' }}>
              <input type="checkbox" checked={g.sendNew} onChange={e => g.setSendNew(e.target.checked)} style={{ width: 'auto' }} />
              Add new Swan events to Google Calendar
            </label>
          )}
          {confirmOff ? (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={helper}>Disconnect? Google events disappear from Swan; nothing is deleted in Google.</span>
              <button className="btn" onClick={() => { g.disconnect(); setConfirmOff(false); }}>Disconnect</button>
              <button className="btn btn-ghost" onClick={() => setConfirmOff(false)}>Cancel</button>
            </div>
          ) : (
            <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => setConfirmOff(true)}>Disconnect</button>
          )}
        </>
      ) : (
        <>
          <div style={helper}>See your Google events in the Planner and send Swan events to your phone's calendar. Google opens in your browser to ask for permission.</div>
          {g.busy ? (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={helper}>Finish in your browser...</span>
              <button className="btn btn-ghost" onClick={g.cancelConnect}>Cancel</button>
            </div>
          ) : (
            <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={g.connect}>Connect Google Calendar</button>
          )}
        </>
      )}
      {g.error && <div style={{ fontSize: 12, color: 'var(--red)' }} role="alert">{g.error}</div>}
    </div>
  );
}

function Toggle({ on, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      style={{
        width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', flexShrink: 0,
        background: on ? 'var(--accent)' : 'var(--bg4)', position: 'relative', transition: 'background 0.2s',
      }}
    >
      <span style={{
        position: 'absolute', top: 3, left: on ? 23 : 3,
        width: 18, height: 18, borderRadius: '50%', background: '#fff',
        transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
      }} />
    </button>
  );
}
