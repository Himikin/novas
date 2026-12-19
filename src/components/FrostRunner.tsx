import { useEffect, useRef, useState, useCallback } from 'react';
import { Play, RotateCcw, Trophy, Mountain, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { ScoreEntry } from '@/lib/types';

type Phase = 'idle' | 'running' | 'dead';

interface Sled { x: number; vx: number; }
interface Obstacle { x: number; y: number; w: number; h: number; kind: 'rock' | 'tree' | 'ramp'; }
interface Flake { x: number; y: number; v: number; s: number; }

const W = 480, H = 560, ROAD_L = 90, ROAD_R = 390;
const BASE_SPEED = 3.2;

export default function FrostRunner() {
  const { session, username } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [board, setBoard] = useState<ScoreEntry[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touchDir, setTouchDir] = useState(0);

  const keys = useRef({ left: false, right: false });
  const state = useRef({
    sled: { x: W / 2, vx: 0 } as Sled,
    obstacles: [] as Obstacle[],
    flakes: [] as Flake[],
    dist: 0,
    speed: BASE_SPEED,
    spawnGap: 0,
    raf: 0,
    last: 0,
  });

  const loadBoard = useCallback(async () => {
    const { data } = await supabase
      .from('leaderboard')
      .select('id, name, score, created_at')
      .eq('game', 'frost')
      .order('score', { ascending: false })
      .limit(8);
    if (data) setBoard(data as ScoreEntry[]);
  }, []);

  useEffect(() => { loadBoard(); }, [loadBoard]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.current.right = true;
      if (e.key === ' ' && (phase === 'idle' || phase === 'dead')) start();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const start = () => {
    const s = state.current;
    s.sled = { x: W / 2, vx: 0 };
    s.obstacles = [];
    s.flakes = Array.from({ length: 60 }, () => ({
      x: Math.random() * W, y: Math.random() * H, v: 1 + Math.random() * 2, s: 1 + Math.random() * 2,
    }));
    s.dist = 0;
    s.speed = BASE_SPEED;
    s.spawnGap = 0;
    s.last = performance.now();
    setScore(0);
    setSubmitted(false);
    setPhase('running');
    cancelAnimationFrame(s.raf);
    s.raf = requestAnimationFrame(loop);
  };

  const loop = (t: number) => {
    const s = state.current;
    const dt = Math.min(32, t - s.last) / 16.67;
    s.last = t;

    // steering
    const steer = (keys.current.left ? -1 : 0) + (keys.current.right ? 1 : 0) + touchDir;
    s.sled.vx += steer * 0.55 * dt;
    s.sled.vx *= 0.92;
    s.sled.x += s.sled.vx * dt;
    s.sled.x = Math.max(ROAD_L + 22, Math.min(ROAD_R - 22, s.sled.x));

    // speed & distance
    s.speed = BASE_SPEED + s.dist / 900;
    s.dist += s.speed * dt;
    setScore(Math.floor(s.dist));

    // spawn obstacles
    s.spawnGap -= s.speed * dt;
    if (s.spawnGap <= 0) {
      s.spawnGap = 70 + Math.random() * 60;
      const kinds: Obstacle['kind'][] = ['rock', 'tree', 'rock', 'ramp'];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const w = kind === 'tree' ? 26 : 34;
      s.obstacles.push({ x: ROAD_L + 20 + Math.random() * (ROAD_R - ROAD_L - 60), y: -50, w, h: w, kind });
    }

    // move obstacles / snow
    s.obstacles.forEach((o) => (o.y += s.speed * dt));
    s.obstacles = s.obstacles.filter((o) => o.y < H + 60);
    s.flakes.forEach((f) => {
      f.y += (f.v + s.speed) * dt;
      if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
    });

    // collision (slightly forgiving box)
    const sx = s.sled.x, sy = H - 70;
    const hit = s.obstacles.some(
      (o) => Math.abs(o.x - sx) < (o.w + 34) / 2 - 6 && Math.abs(o.y - sy) < (o.h + 40) / 2 - 8
    );

    draw(s.dist);

    if (hit) {
      cancelAnimationFrame(s.raf);
      setBest((b) => Math.max(b, Math.floor(s.dist)));
      setPhase('dead');
      return;
    }
    s.raf = requestAnimationFrame(loop);
  };

  const draw = (dist: number) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const s = state.current;
    // sky
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0a1230');
    grad.addColorStop(1, '#16264d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // slope
    ctx.fillStyle = '#0d1a3a';
    ctx.beginPath();
    ctx.moveTo(ROAD_L - 30, 0); ctx.lineTo(ROAD_R + 30, 0);
    ctx.lineTo(ROAD_R + 90, H); ctx.lineTo(ROAD_L - 90, H);
    ctx.closePath(); ctx.fill();
    // lane lines
    ctx.strokeStyle = 'rgba(0,229,255,0.18)';
    ctx.setLineDash([18, 26]);
    ctx.lineDashOffset = -dist * 2;
    [190, 290].forEach((x) => {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 20, H); ctx.stroke();
    });
    ctx.setLineDash([]);
    // snow
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    s.flakes.forEach((f) => ctx.fillRect(f.x, f.y, f.s, f.s));
    // obstacles
    s.obstacles.forEach((o) => {
      if (o.kind === 'tree') {
        ctx.fillStyle = '#1d4d2b';
        ctx.beginPath(); ctx.moveTo(o.x, o.y - 20); ctx.lineTo(o.x - 15, o.y + 14); ctx.lineTo(o.x + 15, o.y + 14); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#3b2a1a'; ctx.fillRect(o.x - 3, o.y + 14, 6, 8);
      } else if (o.kind === 'ramp') {
        ctx.fillStyle = 'rgba(0,229,255,0.35)';
        ctx.beginPath(); ctx.moveTo(o.x - 20, o.y + 14); ctx.lineTo(o.x, o.y - 16); ctx.lineTo(o.x + 20, o.y + 14); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#4a5568';
        ctx.beginPath(); ctx.arc(o.x, o.y, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(o.x - 5, o.y - 5, 7, 0, Math.PI * 2); ctx.fill();
      }
    });
    // sled
    const sx = s.sled.x, sy = H - 70;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(s.sled.vx * 0.04);
    ctx.fillStyle = '#ff2e88';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(-16, 14); ctx.lineTo(16, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(-20, 16, 40, 4);
    ctx.restore();
    // HUD
    ctx.fillStyle = 'rgba(0,229,255,0.9)';
    ctx.font = 'bold 18px Orbitron, monospace';
    ctx.fillText(`${Math.floor(dist)} M`, 16, 30);
  };

  const submitScore = async () => {
    if (submitting || submitted || score <= 0) return;
    setSubmitting(true);
    const name = username || (session ? 'PILOT' : 'GUEST');
    await supabase.from('leaderboard').insert({ name, score, game: 'frost' });
    setSubmitted(true);
    loadBoard();
    setSubmitting(false);
  };

  // Static preview frame when idle
  useEffect(() => {
    if (phase === 'idle') {
      state.current.flakes = Array.from({ length: 60 }, () => ({
        x: Math.random() * W, y: Math.random() * H, v: 1 + Math.random() * 2, s: 1 + Math.random() * 2,
      }));
      state.current.obstacles = [];
      draw(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => () => cancelAnimationFrame(state.current.raf), []);

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-6">
      <div className="glow-card rounded-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
          <div>
            <h3 className="font-display text-xl font-bold text-cyan-300 neon-text-cyan flex items-center gap-2">
              <Mountain className="h-5 w-5" /> FROST RUNNER
            </h3>
            <p className="text-slate-400 text-sm">Weave the slope. Dodge rocks and trees. Ride ramps for nothing but style.</p>
          </div>
          <div className="font-mono-tech text-xs text-slate-500">
            BEST: <span className="text-amber-300 font-bold">{Math.max(best, score)}m</span>
          </div>
        </div>

        <div className="relative mx-auto max-w-[480px]">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="w-full rounded-2xl border border-cyan-500/20"
          />
          {phase !== 'running' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl bg-black/70">
              {phase === 'dead' && (
                <p className="font-display text-3xl font-black text-fuchsia-400">WIPEOUT!</p>
              )}
              {phase === 'dead' && (
                <p className="font-display text-xl text-cyan-300">{score} M</p>
              )}
              <button
                onClick={start}
                className="btn-neon inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-display text-sm font-bold text-black hover:bg-cyan-400"
              >
                {phase === 'dead' ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {phase === 'dead' ? 'RUN AGAIN' : 'DROP IN'}
              </button>
              {phase === 'dead' && score > 0 && (
                <button
                  onClick={submitScore}
                  disabled={submitted || submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-fuchsia-600/90 px-5 py-2.5 font-display text-xs font-bold text-white hover:bg-fuchsia-500 disabled:opacity-50"
                >
                  <Trophy className="h-3.5 w-3.5" />
                  {submitted ? 'SYNCED' : submitting ? 'SYNCING...' : 'SUBMIT TO LEADERBOARD'}
                </button>
              )}
              <p className="font-mono-tech text-[10px] text-slate-500">arrow keys / A-D to steer · space to start</p>
            </div>
          )}
        </div>

        {/* Touch controls */}
        <div className="mt-4 flex justify-center gap-4 lg:hidden">
          {([-1, 1] as const).map((d) => (
            <button
              key={d}
              onTouchStart={() => setTouchDir(d)}
              onTouchEnd={() => setTouchDir(0)}
              onMouseDown={() => setTouchDir(d)}
              onMouseUp={() => setTouchDir(0)}
              className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-4 text-cyan-300 active:bg-cyan-500/30"
            >
              {d === -1 ? <ChevronLeft className="h-6 w-6" /> : <ChevronRight className="h-6 w-6" />}
            </button>
          ))}
        </div>
      </div>

      <div className="glow-card rounded-2xl p-6 h-fit">
        <div className="flex items-center gap-2 mb-5">
          <Trophy className="h-5 w-5 text-amber-400" />
          <h3 className="font-display text-lg font-bold text-amber-300">FROST RECORDS</h3>
        </div>
        {board.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">No descents recorded. Claim the mountain.</p>
        ) : (
          <ol className="space-y-2">
            {board.map((e, i) => (
              <li
                key={e.id}
                className={`rise-in flex items-center gap-3 rounded-xl border px-4 py-3 ${
                  i === 0 ? 'border-amber-400/50 bg-amber-400/10' : 'border-slate-800 bg-black/30'
                }`}
              >
                <span className={`font-display font-black w-6 text-center ${i === 0 ? 'text-amber-300' : 'text-slate-600'}`}>
                  {i + 1}
                </span>
                <span className="font-display text-sm font-bold text-slate-200 flex-1 truncate">{e.name}</span>
                <span className="font-display font-bold text-cyan-300">{e.score}m</span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-5 rounded-xl bg-black/30 border border-slate-800 p-4 font-mono-tech text-[11px] text-slate-500 leading-relaxed">
          Speed climbs the further you fall. Rocks and pines end the run; cyan ramps are safe show-offs.
        </p>
      </div>
    </div>
  );
}
