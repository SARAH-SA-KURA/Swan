const { app, BrowserWindow, Tray, Menu, nativeImage, session, shell, ipcMain } = require('electron');
const path = require('path');
const http = require('http');
const googleCalendar = require('./googleCalendar');
const miniTimer = require('./miniTimer');

const isDev = !app.isPackaged;
const iconPath = path.join(__dirname, '..', isDev ? 'public' : 'dist', 'icon.png');

let win = null;
let tray = null;
let quitting = false;
let trayHintShown = false;

// Only one Swan at a time: a second launch just shows the running window.
// (Two copies would also send every Telegram reminder twice.)
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);
  app.whenReady().then(() => {
    setupMusicEmbeds();
    createWindow();
    createTray();
  });
}

// Music player (Spotify / YouTube embeds)
function setupMusicEmbeds() {
  // The installed app loads from file://, which sends no Referer; YouTube embeds refuse to play without one
  if (!isDev) {
    session.defaultSession.webRequest.onBeforeSendHeaders(
      { urls: ['https://www.youtube-nocookie.com/*', 'https://www.youtube.com/*'] },
      (details, callback) => {
        if (!details.requestHeaders.Referer) details.requestHeaders.Referer = 'https://swan.app/';
        callback({ requestHeaders: details.requestHeaders });
      },
    );
  }
}

// Spotify sign-in opens in a small Swan window (so the player remembers you);
// every other link opens in the normal browser
function isSpotifySignIn(url) {
  try {
    const { hostname } = new URL(url);
    return hostname === 'accounts.spotify.com' || hostname === 'challenge.spotify.com';
  } catch { return false; }
}

// ── "Connect Spotify": Spotify's own sign-in page in a small window ──
// Spotify sends the browser back to this address with a one-time code; we catch it here,
// so no web server is needed. It must match the Redirect URI saved in the Spotify app settings.
const SPOTIFY_REDIRECT = 'http://127.0.0.1:43821/swan-spotify-callback';
const authContents = new Set(); // sign-in windows (Google/Apple/Facebook pop-ups allowed inside them)

ipcMain.handle('spotify-sign-in', (_e, authUrl) => new Promise((resolve) => {
  if (typeof authUrl !== 'string' || !authUrl.startsWith('https://accounts.spotify.com/authorize?')) {
    resolve(null);
    return;
  }
  const authWin = new BrowserWindow({
    parent: win || undefined, width: 500, height: 760, title: 'Connect Spotify',
    autoHideMenuBar: true, icon: iconPath,
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  // Keep our own reference: once the window is closed, authWin.webContents can't be read anymore
  const contents = authWin.webContents;
  authContents.add(contents);
  let done = false;
  const finish = (result) => {
    if (done) return;
    done = true;
    resolve(result);
    if (!authWin.isDestroyed()) authWin.close();
  };
  const catchRedirect = (event, url) => {
    if (url.startsWith(SPOTIFY_REDIRECT)) {
      event.preventDefault();
      finish(url);
    }
  };
  contents.on('will-redirect', catchRedirect);
  contents.on('will-navigate', catchRedirect);
  authWin.on('closed', () => { authContents.delete(contents); finish(null); });
  authWin.loadURL(authUrl);
}));

// ── "Continue with Google / GitHub": sign in to Swan in the normal browser ──
// Google refuses sign-in inside app windows, so the browser opens and sends the one-time
// code back to this small local address. It must be in Supabase → Authentication →
// URL Configuration → Redirect URLs.
const OAUTH_PORT = 43822;
const OAUTH_PATH = '/swan-auth-callback';
let cancelOAuth = null;

const OAUTH_DONE_PAGE = `<!doctype html><meta charset="utf-8"><title>Swan</title>
<body style="font-family:system-ui,sans-serif;background:#fcf4f3;color:#4a3b3d;display:grid;place-items:center;height:100vh;margin:0">
<div style="text-align:center"><h1 style="font-weight:600">You're signed in to Swan</h1>
<p>You can close this tab and go back to Swan.</p></div>
<script>setTimeout(function(){window.close()},1500)</script></body>`;

function isSupabaseAuthorize(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname.endsWith('.supabase.co') && u.pathname === '/auth/v1/authorize';
  } catch { return false; }
}

ipcMain.handle('oauth-sign-in', (_e, authUrl) => new Promise((resolve) => {
  if (typeof authUrl !== 'string' || !isSupabaseAuthorize(authUrl)) { resolve(null); return; }
  if (cancelOAuth) cancelOAuth(); // a previous attempt is still waiting

  let done = false;
  let timer = null;
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${OAUTH_PORT}`);
    if (url.pathname !== OAUTH_PATH) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' });
    res.end(OAUTH_DONE_PAGE);
    finish(url.href);
  });
  const finish = (result) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    cancelOAuth = null;
    server.close();
    if (server.closeAllConnections) setTimeout(() => server.closeAllConnections(), 1000);
    resolve(result);
    if (result) showWindow();
  };
  cancelOAuth = () => finish(null);
  timer = setTimeout(() => finish(null), 5 * 60 * 1000); // gave up after 5 minutes
  server.on('error', () => finish(null));
  server.listen(OAUTH_PORT, '127.0.0.1', () => shell.openExternal(authUrl));
}));

ipcMain.handle('oauth-cancel', () => { if (cancelOAuth) cancelOAuth(); });

// Google Calendar (see googleCalendar.js); bring Swan forward when the browser part is done
googleCalendar.register({ onConnected: () => showWindow() });

// Load a Swan page into a window: the main app, or a small view like the mini timer (#mini)
function loadPage(target, view = '') {
  const hash = view ? `#${view}` : '';
  if (isDev) target.loadURL(`http://localhost:5173/${hash}`);
  else target.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), view ? { hash: view } : undefined);
}

// Mini timer floating above other apps (see miniTimer.js)
miniTimer.register({ getMain: () => win, loadPage, openMain: () => showWindow() });

// ── "Sign in to Spotify": full songs in the player ──
// The Spotify player inside Swan plays only 30-second previews until you're signed in to
// Spotify in Swan. This opens Spotify's own login page; the login is remembered (cookie),
// so the player plays full songs. Swan never sees the password.
const SPOTIFY_LOGIN_URL = 'https://accounts.spotify.com/login?continue=' + encodeURIComponent('https://open.spotify.com/');

async function spotifyWebSignedIn() {
  try {
    const found = await session.defaultSession.cookies.get({ name: 'sp_dc' });
    return found.some(c => /spotify\.com$/.test(c.domain || '') && (!c.expirationDate || c.expirationDate * 1000 > Date.now()));
  } catch { return false; }
}

ipcMain.handle('spotify-web-status', () => spotifyWebSignedIn());

ipcMain.handle('spotify-web-login', () => new Promise((resolve) => {
  const loginWin = new BrowserWindow({
    parent: win || undefined, width: 480, height: 760, title: 'Sign in to Spotify',
    autoHideMenuBar: true, icon: iconPath,
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  const contents = loginWin.webContents;
  authContents.add(contents); // lets "Continue with Google / Apple / Facebook" pop-ups open
  let done = false;
  const finish = async () => {
    if (done) return;
    done = true;
    const ok = await spotifyWebSignedIn();
    resolve(ok);
    if (!loginWin.isDestroyed()) loginWin.close();
  };
  // Spotify sends you to open.spotify.com once you're signed in
  contents.on('did-navigate', (_e, url) => {
    try { if (new URL(url).hostname === 'open.spotify.com') finish(); } catch { /* ignore */ }
  });
  loginWin.on('closed', () => { authContents.delete(contents); finish(); });
  loginWin.loadURL(SPOTIFY_LOGIN_URL);
}));

// ── "Open in Spotify app": full songs for free Spotify accounts ──
// Free accounts only get 30-second previews in the player inside Swan, but the Spotify app
// (or the Spotify web player in the browser) plays full songs. Opens the same playlist there.
ipcMain.handle('open-spotify-app', async (_e, uri) => {
  const m = typeof uri === 'string' && uri.match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)$/);
  if (!m) return 'invalid';
  const web = `https://open.spotify.com/${m[1]}/${m[2]}`;
  const hasApp = !!app.getApplicationNameForProtocol('spotify://');
  try {
    await shell.openExternal(hasApp ? uri : web);
    return hasApp ? 'app' : 'web';
  } catch {
    await shell.openExternal(web).catch(() => {});
    return 'web';
  }
});

function handleNewWindows(contents) {
  contents.setWindowOpenHandler(({ url }) => {
    if (authContents.has(contents) && /^https:\/\//.test(url)) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 500, height: 700, autoHideMenuBar: true } };
    }
    if (isSpotifySignIn(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: { width: 480, height: 720, autoHideMenuBar: true, title: 'Sign in to Spotify' },
      };
    }
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.on('web-contents-created', (_e, contents) => handleNewWindows(contents));

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 900,
    minHeight: 600,
    title: 'Swan',
    icon: iconPath,
    backgroundColor: '#fcf4f3',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // Keep timers running while hidden in the tray (Telegram reminders)
      backgroundThrottling: false,
    },
    titleBarStyle: 'default',
    show: false,
  });

  win.once('ready-to-show', () => win.show());

  loadPage(win);
  if (isDev) win.webContents.openDevTools({ mode: 'detach' });
  miniTimer.watch(win);

  // Windows/Linux: no menu bar. Mac: keep a small app menu, or Cmd+C / Cmd+V / Cmd+Q won't work.
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]));
  } else {
    win.removeMenu();
  }

  // Closing the window hides Swan to the tray; "Quit Swan" in the tray really exits
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    win.hide();
    if (!trayHintShown && tray && process.platform === 'win32') {
      trayHintShown = true;
      tray.displayBalloon({
        iconType: 'info',
        title: 'Swan is still running',
        content: 'Reminders keep working. Right-click the swan icon to quit.',
      });
    }
  });
}

function showWindow() {
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function createTray() {
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.setToolTip('Swan');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Swan', click: showWindow },
    { type: 'separator' },
    { label: 'Quit Swan', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showWindow);
}

app.on('before-quit', () => { quitting = true; miniTimer.destroy(); });

app.on('activate', showWindow);
