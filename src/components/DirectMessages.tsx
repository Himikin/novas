import { useEffect, useRef, useState } from 'react';
import { Inbox, Send, LogOut, User, Search, Loader2, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

interface Profile { id: string; username: string; }
interface DM { id: string; sender_id: string; recipient_id: string; body: string; created_at: string; }

export default function DirectMessages() {
  const { session, username, signOut } = useAuth();
  const me = session!.user.id;

  const [people, setPeople] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [partner, setPartner] = useState<Profile | null>(null);
  const [thread, setThread] = useState<DM[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load the player directory once
  useEffect(() => {
    supabase
      .from('profiles')
      .select('id, username')
      .neq('id', me)
      .order('username')
      .then(({ data }) => setPeople((data as Profile[]) ?? []));
  }, [me]);

  // Load + subscribe to the thread with the selected partner
  useEffect(() => {
    if (!partner) { setThread([]); return; }

    let cancelled = false;
    const load = async () => {
      const { data } = await supabase
        .from('direct_messages')
        .select('id, sender_id, recipient_id, body, created_at')
        .or(`and(sender_id.eq.${me},recipient_id.eq.${partner.id}),and(sender_id.eq.${partner.id},recipient_id.eq.${me})`)
        .order('created_at', { ascending: true })
        .range(0, 199);
      if (!cancelled && data) setThread(data as DM[]);
    };
    load();

    const ch = supabase
      .channel(`dm-${me}-${partner.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages' },
        (payload) => {
          const row = payload.new as DM;
          const involved = row.sender_id === partner.id || row.recipient_id === partner.id;
          const mine = row.sender_id === me || row.recipient_id === me;
          if (involved && mine) setThread((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
        }
      )
      .subscribe();

    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, [partner, me]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [thread.length, partner]);

  const send = async () => {
    const body = input.trim();
    if (!body || !partner || sending) return;
    setSending(true);
    setInput('');
    const { error } = await supabase
      .from('direct_messages')
      .insert({ sender_id: me, recipient_id: partner.id, body });
    if (error) {
      setThread((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, sender_id: 'sys', recipient_id: me, body: 'Failed to transmit.', created_at: new Date().toISOString() },
      ]);
    }
    setSending(false);
  };

  const filtered = people.filter((p) => p.username.toLowerCase().includes(search.toLowerCase()));
  const hueFor = (u: string) => { let h = 0; for (let i = 0; i < u.length; i++) h = (h * 33 + u.charCodeAt(i)) % 360; return h; };

  return (
    <div className="grid lg:grid-cols-[280px_1fr] gap-0 glow-card rounded-2xl overflow-hidden h-[560px]">
      {/* Directory */}
      <div className={`border-r border-slate-800 flex flex-col bg-black/30 ${partner ? 'hidden lg:flex' : 'flex'}`}>
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-cyan-400" />
              <h3 className="font-display text-sm font-bold text-cyan-300">INBOX</h3>
            </div>
            <button
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-2 py-1 font-mono-tech text-[10px] text-slate-500 hover:text-red-300 hover:border-red-500/40 transition-colors"
            >
              <LogOut className="h-3 w-3" /> EXIT
            </button>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find a player..."
              className="w-full rounded-lg border border-slate-700 bg-black/50 pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-600 outline-none focus:border-cyan-500/50"
            />
          </div>
          <p className="mt-2 font-mono-tech text-[10px] text-slate-600">signed in as <span className="text-cyan-400">{username}</span></p>
        </div>
        <div className="flex-1 overflow-y-auto chat-scroll">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-600">
              No other players yet. Share NOVA HUB — new pilots appear here.
            </p>
          ) : (
            filtered.map((p) => {
              const hue = hueFor(p.username);
              return (
                <button
                  key={p.id}
                  onClick={() => setPartner(p)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-cyan-500/5 border-b border-slate-800/50 text-left transition-colors"
                >
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center font-display text-xs font-bold text-black shrink-0"
                    style={{ background: `hsl(${hue} 90% 60%)`, boxShadow: `0 0 10px hsl(${hue} 90% 55% / 0.35)` }}
                  >
                    {p.username.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="font-display text-xs font-bold text-slate-200 truncate">{p.username}</span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Thread */}
      <div className={`flex flex-col ${partner ? 'flex' : 'hidden lg:flex'}`}>
        {partner ? (
          <>
            <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-3 bg-black/30">
              <button
                onClick={() => setPartner(null)}
                className="lg:hidden rounded-md border border-slate-700 p-1.5 text-slate-400 hover:text-cyan-300"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div
                className="h-8 w-8 rounded-lg flex items-center justify-center font-display text-[10px] font-bold text-black"
                style={{ background: `hsl(${hueFor(partner.username)} 90% 60%)` }}
              >
                {partner.username.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="font-display text-sm font-bold text-slate-100">{partner.username}</p>
                <p className="font-mono-tech text-[10px] text-slate-500 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-lime-400 live-dot" /> secure channel
                </p>
              </div>
            </div>
            <div ref={scrollRef} className="chat-scroll flex-1 overflow-y-auto px-5 py-4 space-y-2">
              {thread.length === 0 && (
                <p className="text-center text-xs text-slate-600 pt-10">Start the conversation, pilot.</p>
              )}
              {thread.map((m) => {
                const mine = m.sender_id === me;
                return (
                  <div key={m.id} className={`rise-in flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                        mine
                          ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-50 rounded-br-sm'
                          : 'bg-slate-800/80 border border-slate-700 text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      <p className="text-sm leading-relaxed break-words">{m.body}</p>
                      <p className="font-mono-tech text-[9px] text-slate-500 mt-1 text-right">
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-slate-800 p-4 flex gap-2 bg-black/30">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, 1000))}
                onKeyDown={(e) => e.key === 'Enter' && send()}
                placeholder={`Message ${partner.username}...`}
                className="flex-1 rounded-xl border border-slate-700 bg-black/50 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-cyan-500/60"
              />
              <button
                onClick={send}
                disabled={sending || !input.trim()}
                className="btn-neon rounded-xl bg-cyan-500 px-4 text-black hover:bg-cyan-400 disabled:opacity-40"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex-col items-center justify-center hidden lg:flex gap-3 text-center">
            <User className="h-10 w-10 text-slate-700" />
            <p className="text-slate-500 text-sm">Select a player to open a secure channel.</p>
          </div>
        )}
      </div>
    </div>
  );
}
