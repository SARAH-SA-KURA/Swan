// Telegram Bot API helpers. Runs inside the app (no server needed).
// Messages use HTML formatting, so user text is always escaped.

const API = 'https://api.telegram.org';

export const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export function escapeHtml(text) {
  return String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function call(token, method, params = {}, signal) {
  const res = await fetch(`${API}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal,
  });
  const data = await res.json();
  if (!data.ok) {
    const err = new Error(data.description || `Telegram ${method} failed`);
    err.code = data.error_code;
    throw err;
  }
  return data.result;
}

export function sendMessage(token, chatId, html) {
  return call(token, 'sendMessage', { chat_id: chatId, text: html, parse_mode: 'HTML', disable_web_page_preview: true });
}

// Long polling: waits up to `timeout` seconds for new messages
export function getUpdates(token, offset, timeout, signal) {
  return call(token, 'getUpdates', { offset, timeout, allowed_updates: ['message'] }, signal);
}

// Finds the chat ID of the most recent person who messaged the bot
export async function findLatestChatId(token) {
  const updates = await call(token, 'getUpdates', { limit: 20, timeout: 0 });
  const last = [...updates].reverse().find(u => u.message?.chat?.id);
  return last ? { id: String(last.message.chat.id), name: last.message.chat.first_name || last.message.chat.title || '' } : null;
}

// "HH:MM" -> minutes since midnight
export function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

// ── Message builders ──

export function buildSummary({ today, habits, habitLog, focusData, waterData, waterTarget, flowTasks, prayerLog }) {
  const habitsDone = habits.filter(h => habitLog[`${h.id}_${today}`]).length;
  const focusMins = Math.floor((focusData[today] || 0) / 60);
  const water = waterData[today] || 0;
  const prayed = PRAYERS.filter(p => prayerLog[today]?.[p]).length;
  const done = flowTasks.filter(t => t.done);
  const pending = flowTasks.filter(t => !t.done);

  let msg = `<b>Swan · Daily summary</b>\n\n`;
  msg += `🕌 Prayers: ${prayed}/5\n`;
  msg += `✅ Habits: ${habitsDone}/${habits.length}\n`;
  msg += `⏱ Focus: ${focusMins >= 60 ? `${Math.floor(focusMins / 60)}h ${focusMins % 60}m` : `${focusMins}m`}\n`;
  msg += `💧 Water: ${water}/${waterTarget} glasses\n`;
  if (flowTasks.length) {
    msg += `📝 Tasks: ${done.length}/${flowTasks.length} done\n`;
    if (pending.length) {
      msg += `\n<b>Still to do:</b>\n`;
      msg += pending.slice(0, 10).map(t => `• ${escapeHtml(t.name)}`).join('\n');
      if (pending.length > 10) msg += `\n…and ${pending.length - 10} more`;
      msg += '\n';
    }
  }
  msg += `\n${pending.length === 0 && flowTasks.length ? 'Everything done today. Alhamdulillah!' : 'Keep going, you are doing well.'}`;
  return msg;
}

export function buildPrayerList(timings, todayLog = {}) {
  if (!timings) return 'Prayer times are not available yet. Open Swan once with internet.';
  const lines = PRAYERS.map(p => `${todayLog[p] ? '✅' : '▫️'} ${p} — ${timings[p]}`);
  return `<b>Prayer times today</b>\n\n${lines.join('\n')}`;
}

export const HELP_TEXT =
  `<b>Swan commands</b>\n\n` +
  `/task Buy bread — add a task for today\n` +
  `/note Your idea… — save a note\n` +
  `/today — today's summary\n` +
  `/prayers — prayer times and what you prayed\n` +
  `/help — this list`;

// "/task@MyBot  buy bread" -> { command: 'task', text: 'buy bread' }
export function parseCommand(text) {
  const m = String(text || '').trim().match(/^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/);
  if (!m) return { command: null, text: String(text || '').trim() };
  return { command: m[1].toLowerCase(), text: m[2].trim() };
}
