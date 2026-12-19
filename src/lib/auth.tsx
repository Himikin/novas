import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  username: string | null;
  loading: boolean;
  signUp: (username: string, password: string) => Promise<{ error: string | null }>;
  signIn: (username: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

// Supabase Auth needs an email; we synthesize one from the username inside a
// reserved mail domain so players only see usernames.
const emailFor = (username: string) => `${username.toLowerCase()}@players.novahub.gd`;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setUsername(null);
      return;
    }
    supabase
      .from('profiles')
      .select('username')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setUsername(data?.username ?? session.user.email?.split('@')[0] ?? null));
  }, [session]);

  const signUp = async (rawUsername: string, password: string): Promise<{ error: string | null }> => {
    const uname = rawUsername.trim();
    if (!/^[a-zA-Z0-9_]{3,16}$/.test(uname)) {
      return { error: 'Callsign must be 3-16 letters, numbers, or underscores.' };
    }
    if (password.length < 6) {
      return { error: 'Password needs at least 6 characters.' };
    }
    const email = emailFor(uname);
    const { data, error: err } = await supabase.auth.signUp({ email, password });
    if (err) {
      if (err.message.includes('already registered') || err.message.includes('already exists')) {
        return { error: 'That callsign is taken. Try another.' };
      }
      return { error: err.message };
    }
    if (!data.user) return { error: 'Sign-up failed. Try again.' };
    const { error: profileErr } = await supabase
      .from('profiles')
      .insert({ id: data.user.id, username: uname });
    if (profileErr) return { error: profileErr.message };
    setUsername(uname);
    return { error: null };
  };

  const signIn = async (rawUsername: string, password: string): Promise<{ error: string | null }> => {
    const uname = rawUsername.trim().toLowerCase();
    const { error: err } = await supabase.auth.signInWithPassword({
      email: emailFor(uname),
      password,
    });
    if (err) {
      return { error: 'Wrong callsign or password.' };
    }
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, username, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export type { SupabaseClient };
