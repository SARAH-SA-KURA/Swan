// "Connect Spotify": sign in with Spotify (OAuth with PKCE, no client secret) and read
// the user's playlists, saved albums and saved podcasts. Playback uses Spotify's embed player.

const ACCOUNTS = 'https://accounts.spotify.com';
const API = 'https://api.spotify.com/v1';
const SCOPES = ['playlist-read-private', 'playlist-read-collaborative', 'user-library-read', 'user-read-private'];

const CLIENT_KEY = 'spotifyClientId';
const AUTH_KEY = 'spotifyAuth';

export const SPOTIFY_REDIRECT_URI = 'http://127.0.0.1:43821/swan-spotify-callback';

export const canConnectSpotify = () => typeof window !== 'undefined' && !!window.electronAPI?.spotifySignIn;
export const getClientId = () => localStorage.getItem(CLIENT_KEY) || '';
export const setClientId = (id) => localStorage.setItem(CLIENT_KEY, id.trim());

function readAuth() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; }
}
function saveAuth(tokens, previous) {
  const auth = {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token || previous?.refreshToken,
    expiresAt: Date.now() + (tokens.expires_in - 60) * 1000,
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  return auth;
}
export const isSpotifyConnected = () => !!readAuth()?.refreshToken;
export const disconnectSpotify = () => localStorage.removeItem(AUTH_KEY);

// ── PKCE helpers ──
function randomString(bytes = 48) {
  const arr = crypto.getRandomValues(new Uint8Array(bytes));
  return base64url(arr);
}
function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function challengeFor(verifier) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(hash));
}

async function tokenRequest(params) {
  const res = await fetch(`${ACCOUNTS}/api/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error_description || data.error || 'Spotify sign-in failed');
  return data;
}

// Opens Spotify's sign-in window. Resolves true when connected, false if the window was closed.
export async function connectSpotify() {
  const clientId = getClientId();
  if (!clientId) throw new Error('Add your Spotify Client ID first');
  if (!canConnectSpotify()) throw new Error('Connecting Spotify works in the Swan desktop app');

  const verifier = randomString(48);
  const state = randomString(16);
  const authUrl = `${ACCOUNTS}/authorize?${new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: SPOTIFY_REDIRECT_URI,
    code_challenge_method: 'S256',
    code_challenge: await challengeFor(verifier),
    scope: SCOPES.join(' '),
    state,
  })}`;

  const redirected = await window.electronAPI.spotifySignIn(authUrl);
  if (!redirected) return false; // user closed the window

  const params = new URL(redirected).searchParams;
  if (params.get('error')) {
    if (params.get('error') === 'access_denied') return false;
    throw new Error(`Spotify said: ${params.get('error')}`);
  }
  if (params.get('state') !== state) throw new Error('Sign-in check failed, please try again');

  const tokens = await tokenRequest({
    grant_type: 'authorization_code',
    code: params.get('code'),
    redirect_uri: SPOTIFY_REDIRECT_URI,
    client_id: clientId,
    code_verifier: verifier,
  });
  saveAuth(tokens);
  return true;
}

async function accessToken() {
  const auth = readAuth();
  if (!auth?.refreshToken) throw new Error('Not connected to Spotify');
  if (auth.accessToken && Date.now() < auth.expiresAt) return auth.accessToken;
  const tokens = await tokenRequest({ grant_type: 'refresh_token', refresh_token: auth.refreshToken, client_id: getClientId() });
  return saveAuth(tokens, auth).accessToken;
}

async function api(path) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${await accessToken()}` } });
  if (res.status === 401) {
    // token revoked: force a refresh once
    const auth = readAuth();
    if (auth) localStorage.setItem(AUTH_KEY, JSON.stringify({ ...auth, expiresAt: 0 }));
    const retry = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${await accessToken()}` } });
    if (!retry.ok) throw new Error('Spotify needs you to connect again');
    return retry.json();
  }
  if (res.status === 403) {
    // Spotify explains why (user not registered, or the app owner has no Premium).
    // The reason may be JSON or plain text, so read it as text first.
    const text = await res.text().catch(() => '');
    let reason = text.trim();
    try { const body = JSON.parse(text); reason = body?.error?.message || (typeof body?.error === 'string' ? body.error : reason); } catch { /* plain text */ }
    if (/premium/i.test(reason)) {
      throw new Error('Spotify refused: the owner of your Spotify developer app needs an active Premium subscription (Spotify rule since February 2026).');
    }
    if (/not be registered|not registered|not approved/i.test(reason)) {
      throw new Error('Spotify refused: add your Spotify account email under "User Management" in your Spotify app settings, then press Connect again.');
    }
    throw new Error(`Spotify refused${reason ? `: "${reason.slice(0, 160)}"` : ''}. Check your Spotify app settings.`);
  }
  if (!res.ok) throw new Error(`Spotify error ${res.status}`);
  return res.json();
}

const smallestImage = (images) => (images?.length ? images[images.length - 1].url : null);

// The signed-in user's name, playlists, saved albums and saved podcasts
export async function fetchSpotifyLibrary() {
  const [me, playlists, albums, shows] = await Promise.all([
    api('/me'),
    api('/me/playlists?limit=50'),
    api('/me/albums?limit=50').catch(() => ({ items: [] })),
    api('/me/shows?limit=50').catch(() => ({ items: [] })),
  ]);
  return {
    name: me.display_name || me.id,
    playlists: (playlists.items || []).filter(Boolean).map(p => ({
      type: 'playlist', id: p.id, title: p.name,
      subtitle: `${p.owner?.display_name || ''}${(p.items ?? p.tracks)?.total != null ? ` · ${(p.items ?? p.tracks).total} songs` : ''}`,
      image: smallestImage(p.images),
    })),
    albums: (albums.items || []).map(({ album: a }) => ({
      type: 'album', id: a.id, title: a.name,
      subtitle: (a.artists || []).map(x => x.name).join(', '),
      image: smallestImage(a.images),
    })),
    podcasts: (shows.items || []).map(({ show: s }) => ({
      type: 'show', id: s.id, title: s.name, subtitle: s.publisher || 'Podcast',
      image: smallestImage(s.images),
    })),
  };
}
