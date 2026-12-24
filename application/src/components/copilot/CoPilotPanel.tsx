"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X, Send, Paperclip, Upload } from "lucide-react";
import ChatBubble, { type ChatMessageView } from "./ChatBubble";
import VoiceButton from "./VoiceButton";
import Waveform from "./Waveform";
import useVoice from "@/hooks/useVoice";
import { useCart } from "@/contexts/CartContext";
import { SAMPLE_FIXTURES, type DropData } from "@/lib/ai/fixtures";
import { cn } from "@/lib/utils";
import type { Look, Product } from "@/lib/utils/types";

interface CoPilotPanelProps {
  products: Product[];
  looks: Look[];
}

const STORAGE_KEY = "solene:copilot:open:v1";

const PROMPTS = [
  "Garden wedding in Provence, July, not white",
  "Something for a first dinner at a new job",
  "A knit I can throw over everything for transitional weeks",
];

const GREETING: ChatMessageView = {
  role: "assistant",
  content:
    "Bonsoir. Tell me the occasion — the day, the weather, the constraints. Or drop a tear sheet, an outfit brief, a size chart, a receipt.",
};

export default function CoPilotPanel({ products, looks }: CoPilotPanelProps) {
  const pathname = usePathname();
  const { count: cartCount } = useCart();
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [messages, setMessages] = useState<ChatMessageView[]>([GREETING]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastInputWasVoice = useRef(false);
  const voice = useVoice();

  const productsBySlug = useMemo(
    () => new Map(products.map((p) => [p.slug, p])),
    [products],
  );
  const looksBySlug = useMemo(
    () => new Map(looks.map((l) => [l.slug, l])),
    [looks],
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === "1") setOpen(true);
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, open ? "1" : "0");
    } catch {
      // ignore
    }
  }, [open, hydrated]);

  useEffect(() => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const productSlug = useMemo(() => {
    const m = /^\/p\/([^/?#]+)/.exec(pathname ?? "");
    return m?.[1];
  }, [pathname]);

  const playTTS = useCallback(async (text: string) => {
    try {
      const res = await fetch("/api/voice/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (audioRef.current) {
        audioRef.current.pause();
        URL.revokeObjectURL(audioRef.current.src);
      }
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.addEventListener("ended", () => URL.revokeObjectURL(url));
      await audio.play();
    } catch {
      // TTS failure is non-critical
    }
  }, []);

  const send = useCallback(
    async (text: string, opts: { viaVoice?: boolean } = {}) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;
      lastInputWasVoice.current = Boolean(opts.viaVoice);

      const next: ChatMessageView[] = [
        ...messages,
        { role: "user", content: trimmed },
        { role: "assistant", content: "", streaming: true },
      ];
      setMessages(next);
      setInput("");
      setSending(true);

      const ctl = new AbortController();
      abortRef.current = ctl;
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctl.signal,
          body: JSON.stringify({
            messages: next
              .filter((m) => !m.streaming)
              .map(({ role, content }) => ({ role, content })),
            context: { pathname, productSlug, cartCount },
          }),
        });

        if (!res.ok || !res.body) {
          let detail = `HTTP ${res.status}`;
          try {
            const j = (await res.json()) as { detail?: string; error?: string };
            detail = j.detail ?? j.error ?? detail;
          } catch {
            // ignore
          }
          setMessages((cur) => {
            const copy = [...cur];
            const last = copy[copy.length - 1];
            if (last?.role === "assistant") {
              copy[copy.length - 1] = {
                role: "assistant",
                content: `Stylist offline — ${detail}.`,
                streaming: false,
              };
            }
            return copy;
          });
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          setMessages((cur) => {
            const copy = [...cur];
            const last = copy[copy.length - 1];
            if (last?.role === "assistant" && last.streaming) {
              copy[copy.length - 1] = { ...last, content: acc };
            }
            return copy;
          });
        }
        setMessages((cur) => {
          const copy = [...cur];
          const last = copy[copy.length - 1];
          if (last?.role === "assistant" && last.streaming) {
            copy[copy.length - 1] = { ...last, streaming: false };
          }
          return copy;
        });
        // Auto-TTS if the user input was voice
        if (lastInputWasVoice.current && acc.trim().length > 0) {
          lastInputWasVoice.current = false;
          void playTTS(acc);
        }
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return;
        setMessages((cur) => {
          const copy = [...cur];
          const last = copy[copy.length - 1];
          if (last?.role === "assistant") {
            copy[copy.length - 1] = {
              role: "assistant",
              content: `Stylist offline — ${err instanceof Error ? err.message : "error"}.`,
              streaming: false,
            };
          }
          return copy;
        });
      } finally {
        setSending(false);
        abortRef.current = null;
      }
    },
    [cartCount, messages, pathname, playTTS, productSlug, sending],
  );

  const handleVoice = useCallback(async () => {
    if (voice.state === "recording") {
      try {
        const transcript = await voice.stop();
        if (transcript) await send(transcript, { viaVoice: true });
      } catch {
        // already surfaced via voice.error
      }
      return;
    }
    if (voice.state === "idle" || voice.state === "error") {
      try {
        await voice.start();
      } catch {
        // already surfaced via voice.error
      }
    }
  }, [send, voice]);

  const handleFile = useCallback(
    async (file: File) => {
      if (sending) return;
      setSending(true);
      setOpen(true);

      // User-side filename chip immediately
      setMessages((cur) => [...cur, { role: "user", content: "", filename: file.name }]);

      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/pdf/parse", { method: "POST", body: fd });
        if (!res.ok) {
          const detail = `HTTP ${res.status}`;
          setMessages((cur) => [
            ...cur,
            { role: "assistant", content: `Couldn't read that one — ${detail}.` },
          ]);
          return;
        }
        const parsed = (await res.json()) as DropData & { filename: string };

        // Pick a stylist intro per intent
        const intro: Record<string, string> = {
          "style-board":  "Read the board — palette, silhouette, mood. Three closest pieces.",
          "outfit-brief": "Read the brief. Here's a head-to-toe — dress, shoes, bag, earrings.",
          "size-chart":   "Read their chart. You're our 36. Notes on which pieces hold and which run slim.",
          "receipt":      "Found the order. Pick what went wrong and I'll open the return.",
          "unknown":      "",
        };
        setMessages((cur) => [
          ...cur,
          {
            role: "assistant",
            content: intro[parsed.intent] ?? "",
            card: parsed,
          },
        ]);
      } catch (err) {
        setMessages((cur) => [
          ...cur,
          {
            role: "assistant",
            content: `Couldn't read that one — ${err instanceof Error ? err.message : "error"}.`,
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [sending],
  );

  /** Quick-load a fixture by fetching it as a Blob and reusing handleFile. */
  const loadSample = useCallback(
    async (filename: string) => {
      try {
        const res = await fetch(`/demo-fixtures/${filename}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: blob.type });
        await handleFile(file);
      } catch (err) {
        setMessages((cur) => [
          ...cur,
          {
            role: "assistant",
            content: `Sample missing — ${err instanceof Error ? err.message : "error"}. Run \`node scripts/build-pdf-fixtures.mjs\` to generate.`,
          },
        ]);
      }
    },
    [handleFile],
  );

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void send(input);
  }

  function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  return (
    <>
      {/* FAB — only when collapsed */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-3 text-xs uppercase tracking-[0.25em] text-background shadow-lg transition hover:bg-foreground/90"
          aria-label="Open the stylist"
        >
          <MessageCircle className="size-4" aria-hidden />
          Stylist
        </button>
      )}

      {/* Panel */}
      <div
        className={cn(
          "fixed right-0 top-0 z-50 flex h-dvh w-full max-w-[440px] flex-col border-l border-border bg-background shadow-xl transition-transform",
          open ? "translate-x-0" : "pointer-events-none translate-x-full",
        )}
        aria-hidden={!open}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={(e) => {
          // Only clear dragOver if leaving the panel itself, not a child
          if (e.currentTarget === e.target) setDragOver(false);
        }}
        onDrop={onDrop}
      >
        {/* Drag overlay */}
        {dragOver && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center border-2 border-dashed border-accent bg-accent/10">
            <div className="flex flex-col items-center gap-3 text-accent">
              <Upload className="size-8" />
              <p className="text-xs uppercase tracking-[0.3em]">Drop to read</p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
              Solène · stylist
            </p>
            <p className="mt-1 font-display text-xl italic tracking-tight">
              Tell me the occasion
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-sm p-1 hover:bg-secondary"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollerRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {messages.map((m, i) => (
            <ChatBubble
              key={i}
              message={m}
              productsBySlug={productsBySlug}
              looksBySlug={looksBySlug}
            />
          ))}
        </div>

        {/* Suggestions + sample fixtures — only when conversation is fresh */}
        {messages.length === 1 && !sending && (
          <div className="space-y-3 border-t border-border bg-card px-5 py-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                Try saying
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void send(p)}
                    className="rounded-full border border-border bg-background px-3 py-1 text-[11px] text-muted-foreground transition hover:border-foreground hover:text-foreground"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                Or drop a file
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SAMPLE_FIXTURES.map((s) => (
                  <button
                    key={s.filename}
                    type="button"
                    onClick={() => void loadSample(s.filename)}
                    className="rounded-full border border-border bg-background px-3 py-1 text-[11px] text-muted-foreground transition hover:border-accent hover:text-accent"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Composer */}
        <form onSubmit={onSubmit} className="border-t border-border px-3 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm border border-border text-muted-foreground transition hover:border-foreground hover:text-foreground disabled:opacity-60"
              aria-label="Attach a file"
            >
              <Paperclip className="size-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/*"
              className="sr-only"
              onChange={onFilePicked}
            />
            <VoiceButton
              state={voice.state}
              supported={voice.supported}
              onClick={handleVoice}
              disabled={sending && voice.state !== "recording"}
            />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                voice.state === "recording"
                  ? "Listening…"
                  : voice.state === "transcribing"
                    ? "Transcribing…"
                    : "Speak the occasion…"
              }
              disabled={sending || voice.state !== "idle"}
              className="h-11 flex-1 rounded-sm border border-border bg-background px-3 text-sm placeholder:italic placeholder:text-muted-foreground/70 focus:border-foreground focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex size-11 items-center justify-center rounded-sm bg-foreground text-background transition hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground"
              aria-label="Send"
            >
              <Send className="size-4" />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              {voice.state === "recording" && (
                <>
                  <Waveform active className="text-accent" />
                  <span className="text-accent">Recording — tap mic to send</span>
                </>
              )}
              {voice.state === "transcribing" && <span>Reading what you said…</span>}
              {voice.error && voice.state === "error" && (
                <span className="text-destructive normal-case tracking-normal">
                  {voice.error}
                </span>
              )}
            </span>
            {voice.supported && voice.state === "idle" && <span>Mic ready · Deepgram</span>}
          </div>
        </form>
      </div>
    </>
  );
}
