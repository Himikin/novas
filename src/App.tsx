import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Gamepad2, Tv, Music4, MessageSquare, Hexagon, Cpu, Zap, Inbox, Link2, ExternalLink, Rocket } from 'lucide-react';
import { AuthProvider, useAuth } from '@/lib/auth';
import ReflexArena from '@/components/ReflexArena';
import FrostRunner from '@/components/FrostRunner';
import AnimeVault from '@/components/AnimeVault';
import SoundDeck from '@/components/SoundDeck';
import ChatRelay from '@/components/ChatRelay';
import DirectMessages from '@/components/DirectMessages';
import AccountGate from '@/components/AccountGate';
import StarField from '@/components/StarField';
import Launchpad from '@/components/Launchpad';

type Tab = 'gaming' | 'anime' | 'music' | 'chat' | 'inbox' | 'links' | 'launchpad';
type Game = 'reflex' | 'frost';

const TABS: { id: Tab; label: string; icon: typeof Gamepad2; accent: string }[] = [
  { id: 'gaming', label: 'ARENA', icon: Gamepad2, accent: 'text-lime-300' },
  { id: 'anime', label: 'VAULT', icon: Tv, accent: 'text-fuchsia-300' },
  { id: 'music', label: 'DECK', icon: Music4, accent: 'text-cyan-300' },
  { id: 'chat', label: 'RELAY', icon: MessageSquare, accent: 'text-amber-300' },
  { id: 'inbox', label: 'INBOX', icon: Inbox, accent: 'text-sky-300' },
  { id: 'links', label: 'LINKS', icon: Link2, accent: 'text-violet-300' },
  { id: 'launchpad', label: 'LAUNCHPAD', icon: Rocket, accent: 'text-cyan-300' },
];

const GAMES: { id: Game; label: string }[] = [
  { id: 'reflex', label: 'REFLEX ARENA' },
  { id: 'frost', label: 'FROST RUNNER' },
];

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="font-mono-tech text-xs text-cyan-400/80 tabular-nums">
      {now.toLocaleTimeString('en-GB')}
    </span>
  );
}


function LinkPortal() {
  const defaults = [
    { name: 'STAR Games', description: 'Open the STAR Games collection.', url: 'https://sites.google.com/online.houstonisd.org/star/g2mes-v2-readme/letter-a?authuser=0', tag: 'GAMES' },
    { name: 'Launchpad Schoolhouse', description: 'Open the original Launchpad Schoolhouse activities.', url: 'https://thelaunchpadschoolhouse.com/#HQ', tag: 'LEARNING' },
  ];
  const [customLinks, setCustomLinks] = useState<{ name: string; description: string; url: string; tag: string }[]>([]);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('nova-custom-links');
      if (saved) setCustomLinks(JSON.parse(saved));
    } catch { /* Ignore invalid local browser data and keep the built-in links. */ }
  }, []);

  const addLink = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const parsed = new URL(url.trim());
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('invalid protocol');
      const next = [...customLinks, { name: name.trim(), description: 'Custom shortcut saved on this device.', url: parsed.toString(), tag: 'CUSTOM' }];
      setCustomLinks(next);
      localStorage.setItem('nova-custom-links', JSON.stringify(next));
      setName(''); setUrl(''); setFormError('');
    } catch {
      setFormError('Enter a valid website address starting with https://');
    }
  };

  const removeLink = (index: number) => {
    const next = customLinks.filter((_, i) => i !== index);
    setCustomLinks(next);
    localStorage.setItem('nova-custom-links', JSON.stringify(next));
  };
  const links = [...defaults, ...customLinks];

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl border border-violet-400/30 bg-violet-400/10 p-3"><Link2 className="h-6 w-6 text-violet-300" /></div>
        <div><h2 className="font-display text-xl font-black tracking-widest text-white">LINK PORTAL</h2><p className="font-mono-tech text-[10px] uppercase tracking-widest text-slate-500">your shortcuts to the outside grid</p></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((link, index) => (
          <div key={link.url} className="glow-card group rounded-2xl p-5">
            <div className="mb-5 flex items-center justify-between"><span className="rounded-md border border-violet-400/30 bg-violet-400/10 px-2.5 py-1 font-mono-tech text-[9px] tracking-widest text-violet-300">{link.tag}</span><ExternalLink className="h-4 w-4 text-slate-500" /></div>
            <h3 className="font-display text-sm font-bold tracking-wider text-white group-hover:text-violet-200">{link.name}</h3>
            <p className="mt-2 text-sm text-slate-400">{link.description}</p>
            <a href={link.url} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 font-mono-tech text-[9px] uppercase tracking-widest text-violet-300/90 hover:text-violet-100">Launch link ↗</a>
            {index >= defaults.length && <button onClick={() => removeLink(index - defaults.length)} className="ml-4 mt-5 font-mono-tech text-[9px] uppercase tracking-widest text-rose-300/70 hover:text-rose-200">Remove</button>}
          </div>
        ))}
      </div>
      <form onSubmit={addLink} className="glow-card rounded-2xl p-5">
        <h3 className="font-display text-sm font-bold tracking-widest text-white">ADD A CUSTOM SHORTCUT</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Website name" className="rounded-xl border border-slate-700 bg-black/30 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-400/60" />
          <input value={url} onChange={(e) => setUrl(e.target.value)} required type="url" placeholder="https://example.com" className="rounded-xl border border-slate-700 bg-black/30 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-400/60" />
        </div>
        {formError && <p className="mt-2 text-xs text-rose-300">{formError}</p>}
        <button type="submit" className="mt-4 rounded-xl border border-violet-300/40 bg-violet-300/10 px-5 py-2.5 font-display text-[10px] font-bold tracking-widest text-violet-200 hover:bg-violet-300/20">ADD LINK +</button>
        <p className="mt-3 text-xs text-slate-500">Custom shortcuts are saved in this browser on this device.</p>
      </form>
    </section>
  );
}

function Shell() {
  const [tab, setTab] = useState<Tab>('gaming');
  const [game, setGame] = useState<Game>('reflex');
  const [localName, setLocalName] = useState('');
  const { session, username, loading } = useAuth();

  useEffect(() => {
    const stored = localStorage.getItem('nova-callsign');
    if (stored) setLocalName(stored);
  }, []);

  const updateName = (n: string) => {
    setLocalName(n);
    localStorage.setItem('nova-callsign', n);
  };

  const chatName = session ? (username ?? 'PILOT') : localName;

  const particles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: (i * 37 + 11) % 100,
        top: (i * 53 + 19) % 100,
        delay: (i % 8) * 0.7,
        dur: 3 + (i % 5),
        size: i % 3 === 0 ? 3 : 2,
      })),
    []
  );

  return (
    <div className="relative min-h-screen" data-no-burst="false">
      {/* Background layers */}
      <div className="fixed inset-0 -z-20 bg-[radial-gradient(ellipse_at_top,#0a0f2e_0%,#050510_60%)]" />
      <div className="fixed inset-0 -z-20 grid-floor" />
      <div className="fixed inset-0 -z-20 overflow-hidden">
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute rounded-full bg-cyan-300/40 live-dot"
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: p.size,
              height: p.size,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.dur}s`,
            }}
          />
        ))}
      </div>
      <StarField />

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-cyan-500/10 bg-[#050510]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 sm:px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Hexagon className="h-9 w-9 text-cyan-400" strokeWidth={1.5} />
              <Zap className="absolute inset-0 m-auto h-4 w-4 text-cyan-300" />
            </div>
            <div>
              <h1 className="font-display text-lg font-black text-white tracking-widest">
                NOVA<span className="text-cyan-400 neon-text-cyan">HUB</span>
              </h1>
              <p className="font-mono-tech text-[9px] uppercase tracking-[0.3em] text-slate-500">
                interactive grid v2.8
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-3">
            {session && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-lime-500/30 bg-lime-500/10 px-3 py-1.5 font-display text-xs font-bold text-lime-300">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-400 live-dot" />
                {username}
              </span>
            )}
            <div className="hidden md:flex items-center gap-2 rounded-lg border border-slate-800 bg-black/40 px-3 py-2">
              <Cpu className="h-3.5 w-3.5 text-lime-400" />
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-slate-500">system online</span>
              <span className="h-1 w-1 rounded-full bg-slate-700" />
              <Clock />
            </div>
          </div>
        </div>
      </header>

      {/* Nav tabs */}
      <nav className="sticky top-[69px] z-20 border-b border-slate-800/60 bg-[#050510]/70 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex gap-1 overflow-x-auto py-2">
            {TABS.map(({ id, label, icon: Icon, accent }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`group flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 font-display text-xs font-bold tracking-widest transition-all ${
                  tab === id
                    ? `bg-white/5 ${accent} border border-cyan-500/30 shadow-[0_0_18px_rgba(0,229,255,0.12)]`
                    : 'text-slate-500 border border-transparent hover:text-slate-300 hover:bg-white/5'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        {loading ? (
          <div className="min-h-[40vh] flex items-center justify-center">
            <p className="font-mono-tech text-sm text-slate-500 live-dot">BOOTING NOVA HUB...</p>
          </div>
        ) : (
          <div key={tab + game} className="rise-in">
            {tab === 'gaming' && (
              <div className="space-y-6">
                <div className="flex gap-2">
                  {GAMES.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => setGame(g.id)}
                      className={`rounded-xl px-5 py-2.5 font-display text-xs font-bold tracking-widest transition-all ${
                        game === g.id
                          ? 'bg-lime-400/15 text-lime-300 border border-lime-400/40 shadow-[0_0_16px_rgba(163,230,53,0.15)]'
                          : 'text-slate-500 border border-slate-800 hover:text-slate-300'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                {game === 'reflex' ? <ReflexArena playerName={chatName} /> : <FrostRunner />}
              </div>
            )}
            {tab === 'anime' && <AnimeVault />}
            {tab === 'music' && <SoundDeck />}
            {tab === 'chat' && <ChatRelay playerName={chatName} onNameChange={updateName} />}
            {tab === 'inbox' && (session ? <DirectMessages /> : <AccountGate />)}
            {tab === 'links' && <LinkPortal />}
            {tab === 'launchpad' && <Launchpad />}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.25em] text-slate-600">
            nova hub · gaming × anime × music × learning × chat
          </p>
          <p className="font-mono-tech text-[10px] text-slate-700">
            all systems nominal · {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
