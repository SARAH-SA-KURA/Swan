import { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useLocalStorage } from './useLocalStorage';
import { todayStr } from '../utils/helpers';
import { tasksForDay, addManualTask } from '../utils/dailyFlow';
import { getTodayPrayerTimes } from '../utils/prayerTimes';
import {
  PRAYERS, sendMessage, getUpdates, toMinutes, escapeHtml,
  buildSummary, buildPrayerList, parseCommand, HELP_TEXT,
} from '../services/telegram';

export const TELEGRAM_DEFAULTS = {
  botToken: '', chatId: '', enabled: false, reminderTime: '21:00',
  prayerReminderMinutes: 0, // 0 = off
  commandsEnabled: true,
};

// Bookkeeping so nothing is sent twice, even after a restart
const STATE_KEY = 'telegramState';
function readState() {
  try { return JSON.parse(localStorage.getItem(STATE_KEY)) || {}; } catch { return {}; }
}
function writeState(patch) {
  localStorage.setItem(STATE_KEY, JSON.stringify({ ...readState(), ...patch }));
}

const CHECK_EVERY_MS = 30 * 1000;

// Runs Telegram in the app: daily summary, prayer reminders and commands from your chat.
// Mounted once for the signed-in user (see App.jsx).
export function useTelegramBot() {
  const app = useApp();
  const [prayerLog] = useLocalStorage('prayerCompletionLog', {});
  const [settingsRaw] = useLocalStorage('telegramSettings', TELEGRAM_DEFAULTS);
  const settings = { ...TELEGRAM_DEFAULTS, ...settingsRaw };
  const { botToken, chatId, enabled, reminderTime, prayerReminderMinutes, commandsEnabled } = settings;
  const ready = enabled && !!botToken && !!chatId;

  // Latest data for the timers and the poller, without restarting them on every change
  const live = useRef(null);
  live.current = { ...app, prayerLog, settings };

  const summaryText = () => {
    const d = live.current;
    const today = todayStr();
    return buildSummary({
      today,
      habits: d.habits, habitLog: d.habitLog, focusData: d.focusData,
      waterData: d.waterData, waterTarget: d.waterTarget,
      flowTasks: tasksForDay(d.dailyFlowData?.[today]),
      prayerLog: d.prayerLog,
    });
  };

  // ── Scheduled messages: daily summary + prayer reminders ──
  useEffect(() => {
    if (!ready) return;
    let busy = false;

    const tick = async () => {
      if (busy) return;
      busy = true;
      try {
        const today = todayStr();
        const now = new Date();
        const nowMins = now.getHours() * 60 + now.getMinutes();
        const state = readState();

        // Daily summary: once per day, at or after the chosen time
        if (reminderTime && nowMins >= toMinutes(reminderTime) && state.summarySentDate !== today) {
          writeState({ summarySentDate: today });
          await sendMessage(botToken, chatId, summaryText()).catch(err => {
            writeState({ summarySentDate: state.summarySentDate || null }); // try again next tick
            throw err;
          });
        }

        // Prayer reminders: N minutes before each prayer, only while it is still upcoming
        if (prayerReminderMinutes > 0) {
          const { timings } = await getTodayPrayerTimes();
          const sent = state.prayerSent?.date === today ? state.prayerSent.names : [];
          for (const name of PRAYERS) {
            if (sent.includes(name) || !timings?.[name]) continue;
            const prayerMins = toMinutes(timings[name]);
            if (nowMins >= prayerMins - prayerReminderMinutes && nowMins < prayerMins) {
              const names = [...sent, name];
              writeState({ prayerSent: { date: today, names } });
              sent.push(name);
              await sendMessage(botToken, chatId,
                `🕌 <b>${name}</b> in ${prayerMins - nowMins} min (${timings[name]})`);
            }
          }
        }
      } catch (err) {
        console.warn('Telegram reminder failed:', err.message);
      } finally {
        busy = false;
      }
    };

    tick();
    const id = setInterval(tick, CHECK_EVERY_MS);
    return () => clearInterval(id);
    // summaryText reads live data through a ref
  }, [ready, botToken, chatId, reminderTime, prayerReminderMinutes]);

  // ── Commands from Telegram (long polling) ──
  useEffect(() => {
    if (!ready || !commandsEnabled) return;
    let stopped = false;
    const controller = new AbortController();

    const reply = (html) => sendMessage(botToken, chatId, html);

    const handle = async (message) => {
      // Only you: ignore every chat except the one in Settings
      if (String(message.chat?.id) !== String(chatId) || !message.text) return;
      const d = live.current;
      const today = todayStr();
      const { command, text } = parseCommand(message.text);

      switch (command) {
        case 'task':
          if (!text) return reply('Write the task after the command, for example:\n/task Buy bread');
          d.setDailyFlowData(prev => addManualTask(prev || {}, today, text));
          return reply(`✅ Added to today's tasks:\n<b>${escapeHtml(text)}</b>`);
        case 'note': {
          if (!text) return reply('Write the note after the command, for example:\n/note Idea for the weekend');
          const now = new Date().toISOString();
          const firstLine = text.split('\n')[0];
          d.setNotes(prev => [{
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            title: firstLine.length > 60 ? firstLine.slice(0, 60) + '…' : firstLine,
            body: text, pinned: false, createdAt: now, updatedAt: now, source: 'telegram',
          }, ...prev]);
          return reply('📒 Note saved in Swan.');
        }
        case 'today':
          return reply(summaryText());
        case 'prayers': {
          const { timings } = await getTodayPrayerTimes().catch(() => ({}));
          return reply(buildPrayerList(timings, d.prayerLog[today]));
        }
        case 'start':
        case 'help':
          return reply(HELP_TEXT);
        default:
          return reply(`I didn't understand that.\n\n${HELP_TEXT}`);
      }
    };

    (async () => {
      let offset = readState().updateOffset;
      // First run: skip old messages that were sent before commands were turned on
      if (offset == null) {
        try {
          const old = await getUpdates(botToken, -1, 0, controller.signal);
          offset = old.length ? old[old.length - 1].update_id + 1 : 0;
          writeState({ updateOffset: offset });
        } catch { offset = 0; }
      }

      let wait = 0;
      while (!stopped) {
        try {
          const updates = await getUpdates(botToken, offset, 25, controller.signal);
          for (const u of updates) {
            offset = u.update_id + 1;
            writeState({ updateOffset: offset });
            if (u.message) await handle(u.message).catch(err => console.warn('Telegram command failed:', err.message));
          }
          wait = 0;
        } catch (err) {
          if (stopped) break;
          // Network down, bad token, or another Swan window polling (409): back off and retry
          wait = Math.min(wait ? wait * 2 : 3000, 60000);
          console.warn(`Telegram polling paused ${wait / 1000}s:`, err.message);
          await new Promise(r => setTimeout(r, wait));
        }
      }
    })();

    return () => { stopped = true; controller.abort(); };
  }, [ready, commandsEnabled, botToken, chatId]);
}
