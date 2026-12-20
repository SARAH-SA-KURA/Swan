// Swan's online service (Supabase): one account for the whole app, used by study rooms.
// The project URL and publishable key are public by design and are built into the app;
// the database rules decide who can see what. Put them in .env:
//   VITE_SUPABASE_URL=https://xxxx.supabase.co
//   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
import { createClient } from '@supabase/supabase-js';

export const isElectron = typeof window !== 'undefined' && !!window.electronAPI?.isElectron;

const ENV_URL = import.meta.env.VITE_SUPABASE_URL || '';
const ENV_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

function config() {
  if (ENV_URL && ENV_KEY) return { url: ENV_URL, key: ENV_KEY };
  // Older Swan versions saved the values from the Room setup screen
  try {
    const saved = JSON.parse(localStorage.getItem('swanRoomConfig'));
    if (saved?.url && saved?.anonKey) return { url: saved.url, key: saved.anonKey };
  } catch { /* nothing saved */ }
  return null;
}

let client = null;
export function getClient() {
  // Tests can provide a fake client
  if (typeof window !== 'undefined' && window.__swanRoomsClient) return window.__swanRoomsClient;
  if (!client) {
    const cfg = config();
    if (!cfg) return null;
    client = createClient(cfg.url, cfg.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        storageKey: 'swan-rooms-auth',
        flowType: 'pkce',
        // In the browser version Google/GitHub send you back to this page with a code;
        // in the desktop app Swan catches the code itself (see signInWith)
        detectSessionInUrl: !isElectron,
      },
    });
  }
  return client;
}

export const need = () => {
  const c = getClient();
  if (!c) throw new Error('Swan\'s online service is not set up yet.');
  return c;
};

export function friendlyError(msg = '') {
  if (/Invalid login credentials/i.test(msg)) return 'Wrong email or password.';
  if (/Email not confirmed/i.test(msg)) return 'Please confirm your email first (check your inbox), then sign in.';
  if (/User already registered|already been registered/i.test(msg)) return 'This email already has an account. Sign in instead.';
  if (/Password should be|at least 6/i.test(msg)) return 'Password must be at least 6 characters.';
  if (/valid email|invalid format|Unable to validate email/i.test(msg)) return 'This email address doesn\'t look right.';
  if (/rate limit|too many/i.test(msg)) return 'Too many tries. Wait a minute and try again.';
  if (/provider is not enabled|Unsupported provider/i.test(msg)) return 'This sign-in option is not switched on yet in Swan\'s online service.';
  if (/access_denied|cancel/i.test(msg)) return 'Sign-in was cancelled.';
  if (/No room with this code/i.test(msg)) return 'No room with this code. Check the letters and try again.';
  if (/Failed to fetch|NetworkError|fetch failed/i.test(msg)) return 'No internet connection. Check it and try again.';
  return msg || 'Something went wrong';
}

export const check = ({ data, error }) => {
  if (error) throw new Error(friendlyError(error.message));
  return data;
};

// ── Account ──
export async function getSession() {
  const c = getClient();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session || null;
}

export function onAuthChange(cb) {
  const c = getClient();
  if (!c) return () => {};
  const { data } = c.auth.onAuthStateChange((_event, session) => cb(session));
  return () => data.subscription.unsubscribe();
}

// Email + password. If "Confirm email" is on in Supabase there is no session yet:
// the person clicks the link in their inbox, then signs in.
export async function signUpWithEmail(email, password) {
  const data = check(await need().auth.signUp({ email: email.trim(), password }));
  return { needsConfirm: !data.session };
}
export async function signInWithEmail(email, password) {
  check(await need().auth.signInWithPassword({ email: email.trim(), password }));
}

// provider: 'google' | 'github'
export async function signInWith(provider) {
  const c = need();
  if (!isElectron) {
    // Browser version: leaves this page and comes back signed in
    check(await c.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin } }));
    return;
  }
  // Desktop app: Google and GitHub don't allow signing in inside apps, so the normal browser
  // opens; Swan listens on this computer for the code they send back
  const api = window.electronAPI;
  const data = check(await c.auth.signInWithOAuth({
    provider,
    options: { redirectTo: api.oauthRedirectUri, skipBrowserRedirect: true },
  }));
  const back = await api.oauthSignIn(data.url);
  if (!back) throw new Error('Sign-in was cancelled.');
  const params = new URL(back).searchParams;
  const err = params.get('error_description') || params.get('error');
  if (err) throw new Error(friendlyError(err));
  const code = params.get('code');
  if (!code) throw new Error('Sign-in did not finish. Please try again.');
  check(await c.auth.exchangeCodeForSession(code));
}

export function cancelSignIn() {
  if (isElectron) window.electronAPI.oauthCancel?.();
}

export async function signOut() {
  const c = getClient();
  if (c) await c.auth.signOut();
}

// The name chosen in Swan (a real name or a nickname)
export async function setDisplayName(name) {
  check(await need().auth.updateUser({ data: { swan_name: name.trim().slice(0, 40) } }));
}

export const chosenName = (session) => session?.user?.user_metadata?.swan_name || '';

// What Google/GitHub told us, to pre-fill the name pop-up
export function suggestedName(session) {
  const m = session?.user?.user_metadata || {};
  return (m.full_name || m.name || m.user_name || m.preferred_username || session?.user?.email?.split('@')[0] || '').slice(0, 40);
}

export const displayNameOf = (session) => chosenName(session) || suggestedName(session) || 'Friend';
