import { useEffect, useState } from 'react';
import { Flame, Sparkles, TrendingUp, Loader2, ExternalLink, Youtube } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { AnimeEntry } from '@/lib/types';

const SEASON = 'Winter 2027';

function WatchLinks({ title }: { title: string }) {
  const q = encodeURIComponent(title);
  return (
    <div className="flex items-center gap-2">
      <a
        href={`https://www.youtube.com/results?search_query=${q}+anime`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-md border border-red-500/40 bg-red-500/10 px-2.5 py-1 font-mono-tech text-[10px] uppercase tracking-wider text-red-300 hover:bg-red-500/25 transition-colors"
      >
        <Youtube className="h-3 w-3" /> YouTube
      </a>
      <a
        href="https://www.paramountplus.com/search/?q=anime"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 font-mono-tech text-[10px] uppercase tracking-wider text-sky-300 hover:bg-sky-500/25 transition-colors"
      >
        <ExternalLink className="h-3 w-3" /> Paramount+
      </a>
    </div>
  );
}

export default function AnimeVault() {
  const [entries, setEntries] = useState<AnimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [voted, setVoted] = useState<Record<string, boolean>>({});
  const [flashId, setFlashId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'hype' | 'title'>('hype');

  useEffect(() => {
    const load = async () => {
      const { data, error: err } = await supabase
        .from('anime_hype')
        .select('id, title, genre, hype, poster_url');
      if (err) {
        setError('Could not reach the vault. Try refreshing.');
      } else if (data) {
        setEntries(data as AnimeEntry[]);
      }
      setLoading(false);
    };
    load();

    const channel = supabase
      .channel('anime-hype-live')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'anime_hype' },
        (payload) => {
          const row = payload.new as AnimeEntry;
          setEntries((prev) => prev.map((e) => (e.id === row.id ? row : e)));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const boost = async (entry: AnimeEntry) => {
    if (voted[entry.id]) return;
    setVoted((v) => ({ ...v, [entry.id]: true }));
    setFlashId(entry.id);
    window.setTimeout(() => setFlashId(null), 600);
    const { error: err } = await supabase
      .from('anime_hype')
      .update({ hype: entry.hype + 1 })
      .eq('id', entry.id);
    if (err) {
      setVoted((v) => ({ ...v, [entry.id]: false }));
      setError('Boost failed — check your connection.');
    }
  };

  const sorted = [...entries].sort((a, b) =>
    sortBy === 'hype' ? b.hype - a.hype : a.title.localeCompare(b.title)
  );
  const top = sorted[0];

  if (loading) {
    return (
      <div className="glow-card rounded-2xl p-16 flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 text-cyan-400 animate-spin" />
        <p className="font-mono-tech text-sm text-slate-500">Decrypting season vault...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Featured */}
      {top && (
        <div className="glow-card rounded-2xl overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-r from-fuchsia-600/20 via-transparent to-cyan-500/10" />
          <div className="relative flex flex-col md:flex-row items-center gap-6 p-8">
            <div className="relative shrink-0">
              <div className="absolute -inset-3 rounded-full bg-fuchsia-500/30 blur-2xl" />
              <PosterOrb title={top.title} size={140} />
            </div>
            <div className="text-center md:text-left flex-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-400/40 bg-fuchsia-500/10 px-3 py-1 mb-3">
                <Sparkles className="h-3 w-3 text-fuchsia-400" />
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-fuchsia-300">
                  #1 Most Hyped · {SEASON}
                </span>
              </div>
              <h3 className="font-display text-3xl font-black text-white mb-1">{top.title}</h3>
              <p className="text-slate-400 mb-4">{top.genre} · {top.hype.toLocaleString()} hype signals</p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => boost(top)}
                  disabled={voted[top.id]}
                  className="btn-neon inline-flex items-center gap-2 rounded-xl bg-fuchsia-600 px-6 py-3 font-display text-sm font-bold text-white hover:bg-fuchsia-500 disabled:opacity-40"
                >
                  <Flame className="h-4 w-4" />
                  {voted[top.id] ? 'HYPE SENT' : 'SEND HYPE'}
                </button>
                <WatchLinks title={top.title} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sort + grid */}
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold text-slate-300">SEASON VAULT</h3>
        <div className="flex gap-1 rounded-lg bg-black/40 border border-slate-800 p-1">
          {(['hype', 'title'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSortBy(s)}
              className={`rounded px-3 py-1.5 font-mono-tech text-xs uppercase tracking-wider transition-colors ${
                sortBy === s ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {s === 'hype' ? 'Most Hyped' : 'A-Z'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {sorted.map((entry, i) => (
          <div
            key={entry.id}
            className={`glow-card rounded-2xl p-5 rise-in group ${flashId === entry.id ? 'border-fuchsia-400/70' : ''}`}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex justify-center mb-4">
              <PosterOrb title={entry.title} size={88} />
            </div>
            <h4 className="font-display text-sm font-bold text-slate-100 text-center truncate">
              {entry.title}
            </h4>
            <p className="font-mono-tech text-[10px] uppercase tracking-widest text-cyan-400/70 text-center mt-1 mb-3">
              {entry.genre}
            </p>
            <div className="flex items-center justify-between rounded-lg bg-black/40 border border-slate-800 px-3 py-2 mb-2">
              <span className="flex items-center gap-1.5 font-mono-tech text-xs text-slate-400">
                <TrendingUp className="h-3.5 w-3.5 text-fuchsia-400" />
                {entry.hype.toLocaleString()}
              </span>
              <button
                onClick={() => boost(entry)}
                disabled={voted[entry.id]}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-display text-[10px] font-bold transition-all ${
                  voted[entry.id]
                    ? 'bg-fuchsia-500/20 text-fuchsia-300'
                    : 'bg-fuchsia-600/80 text-white hover:bg-fuchsia-500 hover:shadow-[0_0_14px_rgba(255,46,136,0.5)]'
                }`}
              >
                <Flame className="h-3 w-3" />
                {voted[entry.id] ? 'SENT' : 'HYPE'}
              </button>
            </div>
            <WatchLinks title={entry.title} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PosterOrb({ title, size }: { title: string; size: number }) {
  // Deterministic hue per title so each orb is stable and unique
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = (hash * 31 + title.charCodeAt(i)) % 360;
  return (
    <div
      className="rounded-full border-2 flex items-center justify-center text-center p-3 relative overflow-hidden"
      style={{
        width: size,
        height: size,
        borderColor: `hsl(${hash} 90% 60% / 0.6)`,
        background: `radial-gradient(circle at 30% 30%, hsl(${hash} 80% 25% / 0.9), hsl(${(hash + 60) % 360} 80% 12% / 0.9))`,
        boxShadow: `0 0 ${size / 3}px hsl(${hash} 90% 55% / 0.35)`,
      }}
    >
      <span
        className="font-display font-bold text-white/90 leading-tight"
        style={{ fontSize: Math.max(10, size / 10) }}
      >
        {title}
      </span>
      <div
        className="absolute inset-0 rounded-full opacity-40"
        style={{
          background: `conic-gradient(from 0deg, transparent, hsl(${(hash + 120) % 360} 90% 60% / 0.25), transparent 40%)`,
        }}
      />
    </div>
  );
}
