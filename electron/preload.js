const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  // Opens Spotify's sign-in page; resolves with the redirect URL (holding the code) or null if closed
  spotifySignIn: (authUrl) => ipcRenderer.invoke('spotify-sign-in', authUrl),
  spotifyRedirectUri: 'http://127.0.0.1:43821/swan-spotify-callback',
  // Sign in to Spotify's website so the player inside Swan plays full songs (not 30 s previews)
  spotifyWebLogin: () => ipcRenderer.invoke('spotify-web-login'),
  spotifyWebStatus: () => ipcRenderer.invoke('spotify-web-status'),
  // Play a Spotify link in the Spotify app (or the browser if the app isn't installed): 'app' | 'web'
  openSpotifyApp: (uri) => ipcRenderer.invoke('open-spotify-app', uri),
  // Swan account (Google / GitHub): opens the normal browser; resolves with the address
  // it was sent back to (holding the one-time code) or null if cancelled
  oauthSignIn: (authUrl) => ipcRenderer.invoke('oauth-sign-in', authUrl),
  oauthCancel: () => ipcRenderer.invoke('oauth-cancel'),
  oauthRedirectUri: 'http://127.0.0.1:43822/swan-auth-callback',
  // Mini timer above other apps: the main window sends the timer state; the mini window sends button presses
  mini: {
    update: (state) => ipcRenderer.send('mini-update', state),
    command: (cmd) => ipcRenderer.send('mini-command', cmd),
    onState: (cb) => { const h = (_e, s) => cb(s); ipcRenderer.on('mini-state', h); return () => ipcRenderer.removeListener('mini-state', h); },
    onCommand: (cb) => { const h = (_e, c) => cb(c); ipcRenderer.on('mini-command', h); return () => ipcRenderer.removeListener('mini-command', h); },
  },
  // Google Calendar: connect in the browser; calls go through the desktop app, which keeps the access
  gcal: {
    connect: (clientId, clientSecret) => ipcRenderer.invoke('gcal-connect', clientId, clientSecret),
    cancel: () => ipcRenderer.invoke('gcal-cancel'),
    status: () => ipcRenderer.invoke('gcal-status'),
    request: (method, apiPath, query, body) => ipcRenderer.invoke('gcal-request', method, apiPath, query, body),
    disconnect: () => ipcRenderer.invoke('gcal-disconnect'),
  },
});
