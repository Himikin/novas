import { useCallback, useEffect, useRef, useState } from 'react';
import { Zap, Trophy, Target, Timer, RotateCcw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { ScoreEntry } from '@/lib/types';

type Phase = 'idle' | 'armed' | 'live' | 'done';

const GAME_SIZE = 4;
const ROUND_MS = 15000;

function randomCell(exclude: number): number {
  let next = Math.floor(Math.random() * GAME_SIZE * GAME_SIZE);
  while (next === exclude) next = Math.floor(Math.random() * GAME_SIZE * GAME_SIZE);
  return next;
}

export default function ReflexArena({ playerName }: { playerName: string }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [target, setTarget] = useState(-1);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_MS);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [board, setBoard] = useState<ScoreEntry[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const timers = useRef<number[]>([]);
  const [deadline, setDeadline] = useState(0);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const loadBoard = useCallback(async () => {
    const { data, error } = await supabase
      .from('leaderboard')
      .select('id, name, score, created_at')
      .eq('game', 'reflex')
      .order('score', { ascending: false })
      .limit(8);
    if (!error && data) setBoard(data as ScoreEntry[]);
  }, []);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    if (phase !== 'live' || deadline === 0) return;
    const id = window.setInterval(() => {
      setTimeLeft(Math.max(0, deadline - Date.now()));
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, deadline]);

  const startGame = () => {
    clearTimers();
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setHits(0);
    setMisses(0);
    setSubmitted(false);
    setTimeLeft(ROUND_MS);
    setPhase('armed');
    timers.current.push(
      window.setTimeout(() => {
        setPhase('live');
        setTarget(randomCell(-1));
        setDeadline(Date.now() + ROUND_MS);
        setTimeLeft(ROUND_MS);
        timers.current.push(window.setTimeout(() => setPhase('done'), ROUND_MS));
      }, 1200 + Math.random() * 1800)
    );
  };

  const hit = (cell: number) => {
    if (phase !== 'live' || cell !== target) {
      if (phase === 'live') {
        setMisses((m) => m + 1);
        setCombo(0);
      }
      return;
    }
    const nextCombo = combo + 1;
    const nextScore = score + 10 + Math.min(nextCombo, 10) * 2;
    setScore(nextScore);
    setCombo(nextCombo);
    setBestCombo((b) => Math.max(b, nextCombo));
    setHits((h) => h + 1);
    setPopKey((k) => k + 1);
    setTarget(randomCell(cell));
  };

  const submitScore = async () => {
    if (score <= 0 || submitting) return;
    setSubmitting(true);
    const { error } = await supabase
      .from('leaderboard')
      .insert({ name: playerName || 'ANON', score, game: 'reflex' });
    if (!error) {
      setSubmitted(true);
      loadBoard();
    }
    setSubmitting(false);
  };

  const accuracy = hits + misses > 0 ? Math.round((hits / (hits + misses)) * 100) : 100;
  const cellDelay = phase === 'live' ? Math.max(320, 700 - score / 40) : 0;

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-6">
      {/* Arena */}
      <div className="glow-card rounded-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
          <div>
            <h3 className="font-display text-xl font-bold text-cyan-300 neon-text-cyan">
              REFLEX ARENA
            </h3>
            <p className="text-slate-400 text-sm">
              {phase === 'idle' && 'Warm up your trigger finger, runner.'}
              {phase === 'armed' && 'Get ready... wait for GREEN.'}
              {phase === 'live' && 'GO GO GO — smash the glowing node!'}
              {phase === 'done' && 'Round complete. Sync your score to the grid.'}
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono-tech text-xs">
            <span className={`h-2 w-2 rounded-full ${phase === 'live' ? 'bg-lime-400 live-dot' : 'bg-slate-600'}`} />
            <span className={phase === 'live' ? 'text-lime-400' : 'text-slate-500'}>
              {phase === 'live' ? 'LIVE' : phase.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="rounded-xl bg-black/40 border border-cyan-500/20 p-3 text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-mono-tech">Score</p>
            <p key={popKey} className="score-pop font-display text-2xl font-bold text-cyan-300">
              {score}
            </p>
          </div>
          <div className="rounded-xl bg-black/40 border border-fuchsia-500/20 p-3 text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-mono-tech">Combo</p>
            <p className="font-display text-2xl font-bold text-fuchsia-400">x{combo}</p>
          </div>
          <div className="rounded-xl bg-black/40 border border-lime-500/20 p-3 text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-mono-tech">Accuracy</p>
            <p className="font-display text-2xl font-bold text-lime-400">{accuracy}%</p>
          </div>
          <div className="rounded-xl bg-black/40 border border-amber-500/20 p-3 text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-mono-tech">Time</p>
            <p className="font-display text-2xl font-bold text-amber-400">
              {phase === 'live' ? `${(timeLeft / 1000).toFixed(1)}s` : '15.0s'}
            </p>
          </div>
        </div>

        {phase === 'live' && <TimerBar remaining={timeLeft} total={ROUND_MS} />}

        {/* Grid */}
        <div
          className={`relative grid grid-cols-4 gap-3 rounded-2xl p-4 transition-colors duration-300 ${
            phase === 'armed' ? 'bg-red-950/40' : phase === 'live' ? 'bg-cyan-950/20' : 'bg-black/40'
          }`}
        >
          {Array.from({ length: GAME_SIZE * GAME_SIZE }, (_, i) => {
            const isTarget = phase === 'live' && i === target;
            return (
              <button
                key={i}
                onClick={() => hit(i)}
                disabled={phase !== 'live'}
                className={`aspect-square rounded-xl border transition-all duration-150 flex items-center justify-center ${
                  isTarget
                    ? 'border-lime-400 bg-lime-400/90 shadow-[0_0_30px_rgba(163,230,53,0.8)] scale-105 cursor-pointer'
                    : 'border-slate-700/60 bg-slate-900/60 hover:border-cyan-500/40'
                } ${phase !== 'live' ? 'cursor-default' : ''}`}
              >
                {isTarget && <Zap className="h-8 w-8 text-black" strokeWidth={2.5} />}
              </button>
            );
          })}
          {phase === 'armed' && (
            <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/60">
              <p className="font-display text-3xl font-black text-red-400 live-dot">STAND BY...</p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          {(phase === 'idle' || phase === 'done') && (
            <button
              onClick={startGame}
              className="btn-neon inline-flex items-center gap-2 rounded-xl bg-cyan-500/90 px-6 py-3 font-display text-sm font-bold text-black hover:bg-cyan-400"
            >
              {phase === 'done' ? <RotateCcw className="h-4 w-4" /> : <Target className="h-4 w-4" />}
              {phase === 'done' ? 'RUN AGAIN' : 'START RUN'}
            </button>
          )}
          {phase === 'done' && score > 0 && (
            <button
              onClick={submitScore}
              disabled={submitting || submitted}
              className="btn-neon inline-flex items-center gap-2 rounded-xl bg-fuchsia-600/90 px-6 py-3 font-display text-sm font-bold text-white hover:bg-fuchsia-500 disabled:opacity-50"
            >
              <Trophy className="h-4 w-4" />
              {submitted ? 'SYNCED TO GRID' : submitting ? 'SYNCING...' : 'SUBMIT SCORE'}
            </button>
          )}
          {bestCombo > 0 && (
            <span className="font-mono-tech text-xs text-slate-500">
              best combo this session: <span className="text-fuchsia-400">x{bestCombo}</span>
            </span>
          )}
        </div>
      </div>

      {/* Leaderboard */}
      <div className="glow-card rounded-2xl p-6 h-fit">
        <div className="flex items-center gap-2 mb-5">
          <Trophy className="h-5 w-5 text-amber-400" />
          <h3 className="font-display text-lg font-bold text-amber-300">GLOBAL LEADERBOARD</h3>
          <span className="ml-auto h-2 w-2 rounded-full bg-lime-400 live-dot" />
        </div>
        {board.length === 0 ? (
          <div className="py-10 text-center">
            <Target className="h-10 w-10 mx-auto text-slate-700 mb-3" />
            <p className="text-slate-500 text-sm">No runs recorded yet. Be the first legend.</p>
          </div>
        ) : (
          <ol className="space-y-2">
            {board.map((entry, i) => (
              <li
                key={entry.id}
                className={`rise-in flex items-center gap-3 rounded-xl border px-4 py-3 ${
                  i === 0
                    ? 'border-amber-400/50 bg-amber-400/10'
                    : i === 1
                      ? 'border-slate-400/40 bg-slate-400/5'
                      : i === 2
                        ? 'border-orange-400/40 bg-orange-400/5'
                        : 'border-slate-800 bg-black/30'
                }`}
              >
                <span
                  className={`font-display text-lg font-black w-8 text-center ${
                    i === 0 ? 'text-amber-300' : i === 1 ? 'text-slate-300' : i === 2 ? 'text-orange-400' : 'text-slate-600'
                  }`}
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-bold text-slate-200 truncate">{entry.name}</p>
                  <p className="font-mono-tech text-[10px] text-slate-500">
                    {new Date(entry.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="font-display font-bold text-cyan-300">{entry.score}</span>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-5 rounded-xl bg-black/30 border border-slate-800 p-4">
          <p className="font-mono-tech text-[11px] text-slate-500 leading-relaxed">
            Scoring: base 10 per hit + combo multiplier (max x10). Missing the node resets your combo. 15 seconds per run.
          </p>
        </div>
      </div>
    </div>
  );
}

function TimerBar({ remaining, total }: { remaining: number; total: number }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-slate-800 mb-6 overflow-hidden">
      <div
        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-500 transition-all duration-100"
        style={{ width: `${Math.max(0, (remaining / total) * 100)}%` }}
      />
    </div>
  );
}
