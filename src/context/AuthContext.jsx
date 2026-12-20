import { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import * as cloud from '../services/cloud';

// One Swan account (Google or GitHub), created the first time Swan opens.
// Tasks, notes, habits etc. stay saved on this computer; the account is for study rooms
// and for knowing who you are.
const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [configured] = useState(() => !!cloud.getClient());
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    if (!configured) return undefined;
    let alive = true;
    cloud.getSession()
      .then(s => { if (alive) setSession(s); })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    const off = cloud.onAuthChange(s => setSession(s));
    return () => { alive = false; off(); };
  }, [configured]);

  const user = useMemo(() => {
    if (!session?.user) return null;
    return {
      id: session.user.id,
      email: session.user.email,
      name: cloud.displayNameOf(session),
      avatar: session.user.user_metadata?.avatar_url || '',
    };
  }, [session]);

  // First sign-in: ask what name to use in Swan
  const needsName = !!session && !cloud.chosenName(session);

  const signInWith = useCallback((provider) => cloud.signInWith(provider), []);
  const cancelSignIn = useCallback(() => cloud.cancelSignIn(), []);
  const signUpWithEmail = useCallback((email, password) => cloud.signUpWithEmail(email, password), []);
  const signInWithEmail = useCallback((email, password) => cloud.signInWithEmail(email, password), []);
  const setName = useCallback(async (name) => {
    await cloud.setDisplayName(name);
    setSession(await cloud.getSession());
  }, []);
  const logout = useCallback(async () => {
    try { await cloud.signOut(); } finally { setSession(null); }
  }, []);
  const updateUser = useCallback(async (updates) => {
    if (updates?.name) await setName(updates.name);
  }, [setName]);

  const value = {
    configured, loading, session, user, needsName,
    suggestedName: cloud.suggestedName(session),
    signInWith, cancelSignIn, signUpWithEmail, signInWithEmail, setName, logout, updateUser,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
