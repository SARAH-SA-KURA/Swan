// Google Calendar for Swan (desktop app).
// "Connect Google Calendar" opens Google's permission page in the normal browser; Google sends a
// one-time code back to a small local address, which Swan swaps for access. The access is saved
// encrypted on this computer (Windows protects it for this user) and never leaves it.
const { app, ipcMain, shell, safeStorage } = require('electron');
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PORT = 43823;
const REDIRECT = `http://127.0.0.1:${PORT}`;
const SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/calendar.readonly', // see your calendars and events
  'https://www.googleapis.com/auth/calendar.events',   // add Swan events to your calendar
].join(' ');

const DONE_PAGE = (ok) => `<!doctype html><meta charset="utf-8"><title>Swan</title>
<body style="font-family:system-ui,sans-serif;background:#fcf4f3;color:#4a3b3d;display:grid;place-items:center;height:100vh;margin:0">
<div style="text-align:center"><h1 style="font-weight:600">${ok ? 'Google Calendar is connected to Swan' : 'Google Calendar was not connected'}</h1>
<p>You can close this tab and go back to Swan.</p></div></body>`;

const storeFile = () => path.join(app.getPath('userData'), 'google-calendar.bin');

function save(data) {
  const json = JSON.stringify(data);
  const enc = safeStorage.isEncryptionAvailable();
  const body = enc ? safeStorage.encryptString(json) : Buffer.from(json, 'utf8');
  fs.writeFileSync(storeFile(), Buffer.concat([Buffer.from(enc ? 'E' : 'P'), body]));
}
function load() {
  try {
    const raw = fs.readFileSync(storeFile());
    const body = raw.subarray(1);
    const json = raw[0] === 69 /* E */ ? safeStorage.decryptString(body) : body.toString('utf8');
    return JSON.parse(json);
  } catch { return null; }
}
function clear() {
  try { fs.unlinkSync(storeFile()); } catch { /* already gone */ }
}

const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function tokenRequest(params) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error_description || data.error || `Google answered ${res.status}`);
  return data;
}

function emailFromIdToken(idToken) {
  try { return JSON.parse(Buffer.from(idToken.split('.')[1], 'base64').toString('utf8')).email || ''; } catch { return ''; }
}

// ── Connect ──
let cancelPending = null;

function connect(clientId, clientSecret, onDone) {
  return new Promise((resolve) => {
    if (typeof clientId !== 'string' || !clientId.endsWith('.apps.googleusercontent.com') || typeof clientSecret !== 'string' || !clientSecret) {
      resolve({ error: 'Google Calendar is not set up in this copy of Swan.' });
      return;
    }
    if (cancelPending) cancelPending();

    const verifier = b64url(crypto.randomBytes(32));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
    const state = b64url(crypto.randomBytes(16));
    const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: clientId,
      redirect_uri: REDIRECT,
      response_type: 'code',
      scope: SCOPES,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state,
      access_type: 'offline', // lets Swan stay connected
      prompt: 'consent',
    }).toString();

    let done = false;
    let timer = null;
    const finish = (result) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancelPending = null;
      server.close();
      if (server.closeAllConnections) setTimeout(() => server.closeAllConnections(), 1000);
      resolve(result);
      onDone?.(!!result?.email);
    };

    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, REDIRECT);
      if (url.pathname !== '/' || (!url.searchParams.has('code') && !url.searchParams.has('error'))) {
        res.writeHead(404); res.end(); return;
      }
      const code = url.searchParams.get('code');
      const ok = code && url.searchParams.get('state') === state;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' });
      res.end(DONE_PAGE(!!ok));
      if (!ok) { finish({ error: url.searchParams.get('error') === 'access_denied' ? 'cancelled' : 'Google did not send a code.' }); return; }
      try {
        const t = await tokenRequest({
          code, client_id: clientId, client_secret: clientSecret, redirect_uri: REDIRECT,
          grant_type: 'authorization_code', code_verifier: verifier,
        });
        if (!t.refresh_token) throw new Error('Google did not allow Swan to stay connected. Try again.');
        const granted = (t.scope || '').split(' ');
        if (!granted.includes('https://www.googleapis.com/auth/calendar.readonly')) {
          throw new Error('Tick the calendar boxes on Google\'s page so Swan can see your calendar.');
        }
        const email = emailFromIdToken(t.id_token);
        save({
          clientId, clientSecret, email,
          refreshToken: t.refresh_token,
          accessToken: t.access_token,
          expiresAt: Date.now() + (t.expires_in || 3600) * 1000,
          canWrite: granted.includes('https://www.googleapis.com/auth/calendar.events'),
        });
        finish({ email });
      } catch (err) {
        finish({ error: err.message });
      }
    });
    cancelPending = () => finish({ error: 'cancelled' });
    timer = setTimeout(() => finish({ error: 'cancelled' }), 5 * 60 * 1000);
    server.on('error', () => finish({ error: 'Swan could not listen for Google\'s answer. Close other copies of Swan and try again.' }));
    server.listen(PORT, '127.0.0.1', () => shell.openExternal(authUrl));
  });
}

// ── Use ──
async function accessToken(force = false) {
  const s = load();
  if (!s) throw new Error('not-connected');
  if (!force && s.accessToken && s.expiresAt - 60000 > Date.now()) return s.accessToken;
  try {
    const t = await tokenRequest({
      client_id: s.clientId, client_secret: s.clientSecret,
      refresh_token: s.refreshToken, grant_type: 'refresh_token',
    });
    save({ ...s, accessToken: t.access_token, expiresAt: Date.now() + (t.expires_in || 3600) * 1000 });
    return t.access_token;
  } catch (err) {
    if (/invalid_grant|expired or revoked/i.test(err.message)) { clear(); throw new Error('not-connected'); }
    throw err;
  }
}

async function request(method, apiPath, query, body) {
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method) || typeof apiPath !== 'string' || !apiPath.startsWith('/calendar/v3/')) {
    return { error: 'bad request' };
  }
  const url = `https://www.googleapis.com${apiPath}${query ? '?' + new URLSearchParams(query).toString() : ''}`;
  const send = async (token) => fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  try {
    let res = await send(await accessToken());
    if (res.status === 401) res = await send(await accessToken(true));
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) return { error: data?.error?.message || `Google answered ${res.status}`, status: res.status };
    return { data };
  } catch (err) {
    return { error: err.message === 'not-connected' ? 'not-connected' : (err.message || 'No internet connection') };
  }
}

function register({ onConnected } = {}) {
  ipcMain.handle('gcal-connect', (_e, clientId, clientSecret) => connect(clientId, clientSecret, (ok) => { if (ok) onConnected?.(); }));
  ipcMain.handle('gcal-cancel', () => { if (cancelPending) cancelPending(); });
  ipcMain.handle('gcal-status', () => {
    const s = load();
    return s ? { connected: true, email: s.email, canWrite: s.canWrite !== false } : { connected: false };
  });
  ipcMain.handle('gcal-request', (_e, method, apiPath, query, body) => request(method, apiPath, query, body));
  ipcMain.handle('gcal-disconnect', async () => {
    const s = load();
    clear();
    if (s?.refreshToken) {
      // Also tell Google to forget Swan's access
      fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token: s.refreshToken }).toString(),
      }).catch(() => {});
    }
    return true;
  });
}

module.exports = { register };
