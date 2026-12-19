import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Music4, Waves, ExternalLink } from 'lucide-react';

const STEPS = 16;
const TRACKS = [
  { name: 'BASS', color: 'bg-cyan-400', glow: 'shadow-[0_0_16px_rgba(0,229,255,0.9)]' },
  { name: 'LEAD', color: 'bg-fuchsia-400', glow: 'shadow-[0_0_16px_rgba(255,46,136,0.9)]' },
  { name: 'ARP', color: 'bg-lime-400', glow: 'shadow-[0_0_16px_rgba(180,255,57,0.9)]' },
  { name: 'HAT', color: 'bg-amber-400', glow: 'shadow-[0_0_16px_rgba(255,184,0,0.9)]' },
] as const;

const NOTES: Record<string, number> = {
  BASS: 55.0,   // A1
  LEAD: 220.0,  // A3
  ARP: 440.0,   // A4
  HAT: 0,       // noise
};

const SCALE = [0, 3, 5, 7, 10]; // minor pentatonic offsets

type Grid = boolean[][];

const emptyGrid = (): Grid => TRACKS.map((_, r) => {
  // Seed a light default groove
  if (r === 3) return Array.from({ length: STEPS }, (_, s) => s % 2 === 1);
  if (r === 0) return Array.from({ length: STEPS }, (_, s) => s % 4 === 0);
  return Array(STEPS).fill(false);
});

export default function SoundDeck() {
  const [grid, setGrid] = useState<Grid>(emptyGrid);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [step, setStep] = useState(-1);
  const [bpm, setBpm] = useState(112);

  const ctxRef = useRef<AudioContext | null>(null);
  const gridRef = useRef(grid);
  const stepRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  gridRef.current = grid;

  const ensureCtx = () => {
    if (ctxRef.current) return ctxRef.current;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    gainRef.current = master;
    ctxRef.current = ctx;
    return ctx;
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      ctxRef.current?.close();
    };
  }, []);

  const playVoice = (row: number, when: number) => {
    const ctx = ctxRef.current!;
    const out = gainRef.current!;
    const track = TRACKS[row].name;

    if (track === 'HAT') {
      const bufferSize = ctx.sampleRate * 0.05;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 7000;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.5, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
      src.connect(hp).connect(g).connect(out);
      src.start(when);
      src.stop(when + 0.06);
      return;
    }

    const semis = SCALE[(stepRef.current + row * 2) % SCALE.length];
    const base = NOTES[track];
    const freq = base * Math.pow(2, semis / 12);

    const osc = ctx.createOscillator();
    osc.type = track === 'BASS' ? 'sawtooth' : 'square';
    osc.frequency.value = freq;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(track === 'BASS' ? 400 : 2400, when);
    filter.frequency.exponentialRampToValueAtTime(track === 'BASS' ? 120 : 600, when + 0.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.4, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, when + (track === 'BASS' ? 0.35 : 0.2));
    osc.connect(filter).connect(g).connect(out);
    osc.start(when);
    osc.stop(when + 0.4);
  };

  const tick = () => {
    const ctx = ctxRef.current!;
    const s = stepRef.current;
    setStep(s);
    const when = ctx.currentTime + 0.02;
    gridRef.current.forEach((row, r) => {
      if (row[s]) playVoice(r, when);
    });
    stepRef.current = (s + 1) % STEPS;
  };

  const toggle = () => {
    if (playing) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
      setPlaying(false);
      setStep(-1);
      return;
    }
    const ctx = ensureCtx();
    ctx.resume();
    if (gainRef.current) gainRef.current.gain.value = muted ? 0 : 0.35;
    stepRef.current = 0;
    tick();
    const interval = (60 / bpm / 4) * 1000;
    timerRef.current = window.setInterval(tick, interval);
    setPlaying(true);
  };

  const changeBpm = (v: number) => {
    setBpm(v);
    if (playing && timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = window.setInterval(tick, (60 / v / 4) * 1000);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (gainRef.current) gainRef.current.gain.value = next ? 0 : 0.35;
  };

  const toggleCell = (r: number, c: number) => {
    setGrid((g) => g.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? !v : v)) : row)));
  };

  const clearAll = () => {
    setGrid(TRACKS.map(() => Array(STEPS).fill(false)));
  };

  const randomize = () => {
    setGrid(
      TRACKS.map((_, r) =>
        Array.from({ length: STEPS }, (_, s) => {
          if (r === 0) return s % 4 === 0;
          if (r === 3) return s % 2 === 1 ? Math.random() < 0.85 : Math.random() < 0.2;
          return Math.random() < (r === 1 ? 0.3 : 0.35);
        })
      )
    );
  };

  return (
    <div className="glow-card rounded-2xl p-6 sm:p-8">
      <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/30 p-2.5">
            <Music4 className="h-5 w-5 text-fuchsia-400" />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-fuchsia-300 neon-text-magenta">
              SOUND DECK
            </h3>
            <p className="text-slate-400 text-sm">Tap the grid. Build the soundtrack of the grid.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Visualizer */}
          <div className="hidden sm:flex items-end gap-0.5 h-8 mr-2">
            {Array.from({ length: 5 }, (_, i) => (
              <div
                key={i}
                className={`viz-bar w-1 rounded-full ${playing ? 'bg-cyan-400' : 'bg-slate-700'}`}
                style={{ height: '100%', animationDelay: `${i * 0.12}s`, animationPlayState: playing ? 'running' : 'paused' }}
              />
            ))}
          </div>
          <button
            onClick={toggleMute}
            className="rounded-lg border border-slate-700 bg-black/40 p-2.5 text-slate-400 hover:text-cyan-300 hover:border-cyan-500/50 transition-colors"
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            onClick={toggle}
            className={`btn-neon inline-flex items-center gap-2 rounded-xl px-6 py-3 font-display text-sm font-bold ${
              playing ? 'bg-fuchsia-600 text-white hover:bg-fuchsia-500' : 'bg-cyan-500 text-black hover:bg-cyan-400'
            }`}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? 'STOP' : 'PLAY'}
          </button>
        </div>
      </div>

      {/* Sequencer grid */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[640px]">
          {/* Step ruler */}
          <div className="grid grid-cols-[72px_1fr] gap-3 mb-2">
            <div />
            <div className="grid grid-cols-16 gap-1.5" style={{ gridTemplateColumns: `repeat(${STEPS}, minmax(0, 1fr))` }}>
              {Array.from({ length: STEPS }, (_, s) => (
                <div
                  key={s}
                  className={`text-center font-mono-tech text-[9px] transition-colors ${
                    step === s ? 'text-cyan-300' : s % 4 === 0 ? 'text-slate-500' : 'text-slate-700'
                  }`}
                >
                  {s % 4 === 0 ? s + 1 : '·'}
                </div>
              ))}
            </div>
          </div>

          {TRACKS.map((track, r) => (
            <div key={track.name} className="grid grid-cols-[72px_1fr] gap-3 mb-1.5 items-center">
              <div className="flex items-center gap-2 justify-end">
                <span className="font-mono-tech text-[10px] tracking-widest text-slate-500">{track.name}</span>
                <div className={`h-2 w-2 rounded-full ${track.color} opacity-60`} />
              </div>
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${STEPS}, minmax(0, 1fr))` }}
              >
                {grid[r].map((on, c) => (
                  <button
                    key={c}
                    onClick={() => toggleCell(r, c)}
                    className={`h-9 rounded-md border transition-all duration-100 ${
                      on
                        ? `${track.color} ${track.glow} border-transparent`
                        : step === c
                          ? 'border-cyan-400/60 bg-cyan-400/10'
                          : `${c % 4 === 0 ? 'border-slate-600 bg-slate-800/60' : 'border-slate-800 bg-black/40'} hover:border-slate-500`
                    }`}
                    aria-label={`${track.name} step ${c + 1}${on ? ' on' : ' off'}`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transport */}
      <div className="mt-6 flex flex-wrap items-center gap-5 border-t border-slate-800 pt-5">
        <div className="flex items-center gap-3 flex-1 min-w-[200px]">
          <Waves className="h-4 w-4 text-cyan-400 shrink-0" />
          <input
            type="range"
            min={70}
            max={160}
            value={bpm}
            onChange={(e) => changeBpm(Number(e.target.value))}
            className="w-full accent-cyan-400"
            aria-label="Tempo"
          />
          <span className="font-display text-sm font-bold text-cyan-300 w-16 text-right">{bpm} BPM</span>
        </div>
        <div className="flex gap-2">
          <a
            href="https://open.spotify.com/search/synthwave"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-lime-500/40 bg-lime-500/10 px-4 py-2 font-mono-tech text-xs uppercase tracking-widest text-lime-300 hover:bg-lime-500/25 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Spotify
          </a>
          <button
            onClick={randomize}
            className="rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/10 px-4 py-2 font-mono-tech text-xs uppercase tracking-widest text-fuchsia-300 hover:bg-fuchsia-500/20 transition-colors"
          >
            Mutate
          </button>
          <button
            onClick={clearAll}
            className="rounded-lg border border-slate-700 bg-black/40 px-4 py-2 font-mono-tech text-xs uppercase tracking-widest text-slate-400 hover:text-slate-200 hover:border-slate-500 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
