import { useEffect, useRef, useState } from 'react';
import { Send, Radio, Users, MessageSquare } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { ChatMessage } from '@/lib/types';

const CHANNELS = ['general', 'gaming', 'anime', 'music'] as const;
type Channel = (typeof CHANNELS)[number];

const AVATAR_HUES = [190, 320, 85, 40, 265, 150, 0, 220];

function hueFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 33 + name.charCodeAt(i)) % AVATAR_HUES.length;
  return AVATAR_HUES[h];
}

function timeAgo(iso: string) {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return 'now';
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatRelay({ playerName, onNameChange }: { playerName: string; onNameChange: (n: string) => void }) {
  const [channel, setChannel] = useState<Channel>('general');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('id, name, body, channel, created_at')
        .eq('channel', channel)
        .order('created_at', { ascending: true })
        .range(0, 199);
      if (cancelled) return;
      if (!error && data) setMessages(data as ChatMessage[]);
    };
    load();

    const ch = supabase
      .channel(`chat-${channel}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `channel=eq.${channel}` },
        (payload) => {
          const row = payload.new as ChatMessage;
          setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
        }
      )
      .on('system', {}, (payload) => {
        const extension = (payload as { extension?: string }).extension;
        if (extension === 'postgres_changes') setConnected(true);
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, [channel]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const send = async () => {
    const body = input.trim();
    const name = playerName.trim() || 'ANON';
    if (!body || sending) return;
    setSending(true);
    setInput('');
    const { error } = await supabase
      .from('chat_messages')
      .insert({ name, body, channel });
    if (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          name: 'SYSTEM',
          body: 'Message failed to transmit. Check your connection.',
          channel,
          created_at: new Date().toISOString(),
        },
      ]);
    }
    setSending(false);
  };

  const onlineNow = new Set(messages.slice(-30).map((m) => m.name)).size;

  return (
    <div className="glow-card rounded-2xl flex flex-col h-[560px] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4 bg-black/30">
        <div className="rounded-lg bg-cyan-500/15 border border-cyan-500/30 p-2">
          <Radio className="h-4 w-4 text-cyan-400" />
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-cyan-300 neon-text-cyan">RELAY CHAT</h3>
          <p className="font-mono-tech text-[10px] text-slate-500 flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-lime-400 live-dot' : 'bg-red-500'}`} />
            {connected ? 'LINK ESTABLISHED' : 'CONNECTING...'} · #{channel}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2 font-mono-tech text-[11px] text-slate-500">
          <Users className="h-3.5 w-3.5" />
          {onlineNow} active
        </div>
      </div>

      {/* Channels */}
      <div className="flex gap-1 border-b border-slate-800 px-4 py-2 overflow-x-auto">
        {CHANNELS.map((c) => (
          <button
            key={c}
            onClick={() => setChannel(c)}
            className={`shrink-0 rounded-md px-3 py-1.5 font-mono-tech text-xs transition-colors ${
              channel === c
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-500 hover:text-slate-300 border border-transparent'
            }`}
          >
            #{c}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="chat-scroll flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3">
            <MessageSquare className="h-10 w-10 text-slate-700" />
            <p className="text-slate-500 text-sm">Channel is silent. Send the first signal.</p>
          </div>
        ) : (
          messages.map((m) => {
            const hue = hueFor(m.name);
            const isSystem = m.name === 'SYSTEM';
            return (
              <div key={m.id} className="rise-in flex gap-3">
                <div
                  className="h-8 w-8 shrink-0 rounded-lg flex items-center justify-center font-display text-xs font-bold text-black"
                  style={{
                    background: isSystem ? '#334155' : `hsl(${hue} 90% 60%)`,
                    boxShadow: isSystem ? 'none' : `0 0 12px hsl(${hue} 90% 55% / 0.4)`,
                  }}
                >
                  {isSystem ? '!' : m.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2">
                    <span
                      className="font-display text-xs font-bold"
                      style={{ color: isSystem ? '#94a3b8' : `hsl(${hue} 85% 65%)` }}
                    >
                      {m.name}
                    </span>
                    <span className="font-mono-tech text-[10px] text-slate-600">{timeAgo(m.created_at)}</span>
                  </p>
                  <p className="text-sm text-slate-200 leading-relaxed break-words">{m.body}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Identity + composer */}
      <div className="border-t border-slate-800 bg-black/30 px-5 py-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="font-mono-tech text-[10px] uppercase tracking-widest text-slate-500">Transmitting as</span>
          {editingName ? (
            <input
              autoFocus
              value={playerName}
              onChange={(e) => onNameChange(e.target.value.slice(0, 16))}
              onBlur={() => setEditingName(false)}
              onKeyDown={(e) => e.key === 'Enter' && setEditingName(false)}
              placeholder="CALLSIGN"
              className="w-32 rounded border border-cyan-500/40 bg-black/60 px-2 py-1 font-display text-xs font-bold text-cyan-300 outline-none focus:border-cyan-400"
            />
          ) : (
            <button
              onClick={() => setEditingName(true)}
              className="rounded border border-slate-700 bg-black/60 px-2 py-1 font-display text-xs font-bold text-cyan-300 hover:border-cyan-500/50 transition-colors"
            >
              {playerName.trim() || 'ANON'} ✎
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, 400))}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder={`Message #${channel}...`}
            maxLength={400}
            className="flex-1 rounded-xl border border-slate-700 bg-black/50 px-4 py-3 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-cyan-500/60 focus:shadow-[0_0_16px_rgba(0,229,255,0.15)] transition-all"
          />
          <button
            onClick={send}
            disabled={sending || !input.trim()}
            className="btn-neon rounded-xl bg-cyan-500 px-5 text-black hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
