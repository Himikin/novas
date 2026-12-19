import { useState } from 'react';
import { LogIn, UserPlus, Hexagon, Loader2, Zap } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export default function AccountGate() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [callsign, setCallsign] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = mode === 'in' ? await signIn(callsign, password) : await signUp(callsign, password);
    if (res.error) setError(res.error);
    setBusy(false);
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="glow-card rounded-2xl w-full max-w-md p-8 rise-in">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="relative mb-4">
            <Hexagon className="h-14 w-14 text-cyan-400" strokeWidth={1.2} />
            <Zap className="absolute inset-0 m-auto h-6 w-6 text-cyan-300" />
          </div>
          <h2 className="font-display text-2xl font-black text-white tracking-widest">
            {mode === 'in' ? 'PILOT LOGIN' : 'NEW PILOT'}
          </h2>
          <p className="text-slate-400 text-sm mt-2 max-w-xs">
            {mode === 'in'
              ? 'Sign in to send and receive direct messages from any computer.'
              : 'Create a callsign and password. Your inbox will follow you across devices.'}
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="font-mono-tech text-[10px] uppercase tracking-widest text-slate-500 block mb-1.5">
              Callsign
            </label>
            <input
              value={callsign}
              onChange={(e) => setCallsign(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="e.g. NEONRIDER"
              maxLength={16}
              className="w-full rounded-xl border border-slate-700 bg-black/50 px-4 py-3 font-display text-sm text-cyan-300 placeholder-slate-600 outline-none focus:border-cyan-500/60 transition-all"
            />
          </div>
          <div>
            <label className="font-mono-tech text-[10px] uppercase tracking-widest text-slate-500 block mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-700 bg-black/50 px-4 py-3 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-cyan-500/60 transition-all"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2.5 text-sm text-red-300">
              {error}
            </div>
          )}

          <button
            onClick={submit}
            disabled={busy || !callsign.trim() || !password}
            className="btn-neon w-full inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 font-display text-sm font-bold text-black hover:bg-cyan-400 disabled:opacity-40"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === 'in' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {mode === 'in' ? 'SIGN IN' : 'CREATE ACCOUNT'}
          </button>
        </div>

        <button
          onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(null); }}
          className="w-full text-center mt-6 font-mono-tech text-xs text-slate-500 hover:text-cyan-300 transition-colors"
        >
          {mode === 'in' ? 'No account? CREATE ONE →' : 'Already registered? SIGN IN →'}
        </button>
      </div>
    </div>
  );
}
