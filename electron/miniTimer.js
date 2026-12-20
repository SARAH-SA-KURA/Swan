// Mini focus timer that floats above every app while Swan isn't in front.
// It appears only when a session is running or paused, can be dragged anywhere
// (the spot is remembered), and its buttons control the timer in the main window.
const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const W = 260;
const H = 72;

let mini = null;
let state = { status: 'idle' };
let getMain = () => null;
let loadPage = () => {};
let openMain = () => {};
let hideTimer = null;

const posFile = () => path.join(app.getPath('userData'), 'mini-timer.json');
function savedPos() {
  try {
    const p = JSON.parse(fs.readFileSync(posFile(), 'utf8'));
    // only reuse it if it's still on a connected screen
    const onScreen = screen.getAllDisplays().some(d => {
      const a = d.workArea;
      return p.x >= a.x - W / 2 && p.x <= a.x + a.width - W / 2 && p.y >= a.y && p.y <= a.y + a.height - H / 2;
    });
    return onScreen ? p : null;
  } catch { return null; }
}

function create() {
  const area = screen.getPrimaryDisplay().workArea;
  const p = savedPos() || { x: area.x + area.width - W - 24, y: area.y + area.height - H - 24 };
  mini = new BrowserWindow({
    x: p.x, y: p.y, width: W, height: H,
    frame: false, transparent: true, resizable: false, movable: true,
    minimizable: false, maximizable: false, fullscreenable: false,
    alwaysOnTop: true, skipTaskbar: true, show: false, hasShadow: false,
    title: 'Swan timer',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, backgroundThrottling: false,
    },
  });
  // above full-screen apps too
  mini.setAlwaysOnTop(true, 'screen-saver');
  mini.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mini.on('moved', () => {
    if (!mini) return;
    const [x, y] = mini.getPosition();
    try { fs.writeFileSync(posFile(), JSON.stringify({ x, y })); } catch { /* not important */ }
  });
  mini.on('closed', () => { mini = null; });
  mini.webContents.on('did-finish-load', () => mini?.webContents.send('mini-state', state));
  loadPage(mini, 'mini');
}

function mainInFront() {
  const w = getMain();
  return !!w && !w.isDestroyed() && w.isVisible() && !w.isMinimized() && w.isFocused();
}

function update() {
  clearTimeout(hideTimer);
  const active = state.enabled !== false && (state.status === 'running' || state.status === 'paused');
  if (active && !mainInFront()) {
    if (!mini) create();
    if (!mini.isVisible()) mini.showInactive(); // appear without stealing focus from the app you're in
  } else if (mini && mini.isVisible() && !mini.isFocused()) {
    mini.hide();
  } else if (mini && mini.isVisible() && !active) {
    mini.hide();
  }
}

function register(opts) {
  getMain = opts.getMain;
  loadPage = opts.loadPage;
  openMain = opts.openMain;

  // main window → latest timer state
  ipcMain.on('mini-update', (_e, s) => {
    if (!s || typeof s !== 'object') return;
    state = s;
    if (mini && !mini.isDestroyed()) mini.webContents.send('mini-state', state);
    update();
  });

  // mini window buttons → main window
  ipcMain.on('mini-command', (_e, cmd) => {
    if (!['toggle', 'stop', 'open'].includes(cmd)) return;
    const w = getMain();
    if (cmd === 'open') openMain();
    if (w && !w.isDestroyed()) w.webContents.send('mini-command', cmd);
  });
}

// Call when the main window gains / loses focus, is minimized, hidden or shown
function watch(win) {
  const later = () => { clearTimeout(hideTimer); hideTimer = setTimeout(update, 120); };
  ['focus', 'blur', 'minimize', 'restore', 'hide', 'show'].forEach(ev => win.on(ev, later));
}

function destroy() {
  if (mini && !mini.isDestroyed()) mini.destroy();
  mini = null;
}

module.exports = { register, watch, destroy };
