"use client";

import Link from "next/link";
import { FileText, Image as ImageIcon } from "lucide-react";
import InlineProduct from "./InlineProduct";
import InlineLook from "./InlineLook";
import RecommendationRail, { type RecommendationItem } from "./RecommendationRail";
import StyleMatchCard from "./cards/StyleMatchCard";
import OutfitCard from "./cards/OutfitCard";
import SizeCard from "./cards/SizeCard";
import RmaCard from "./cards/RmaCard";
import { cn } from "@/lib/utils";
import type { DropData } from "@/lib/ai/fixtures";
import type { Look, Product } from "@/lib/utils/types";

export interface ChatMessageView {
  role: "user" | "assistant";
  content: string;
  /** True if currently streaming (renders a typing caret). */
  streaming?: boolean;
  /** Assistant-side rich card rendered after content. */
  card?: DropData;
  /** User-side file-drop chip — shown instead of text. */
  filename?: string;
}

interface ChatBubbleProps {
  message: ChatMessageView;
  productsBySlug: Map<string, Product>;
  looksBySlug: Map<string, Look>;
}

// Matches [[product:slug]] [[look:slug]] [[navigate:/path]] [[recommend:s1|r1;s2|r2;s3|r3]]
const SHORTCUT_RE = /\[\[(product|look|navigate|recommend):([^\]\n]+)\]\]/g;

type Token =
  | { kind: "text"; value: string }
  | { kind: "product"; slug: string }
  | { kind: "look"; slug: string }
  | { kind: "navigate"; href: string }
  | { kind: "recommend"; items: RecommendationItem[] };

function parseRecommendPayload(payload: string): RecommendationItem[] {
  return payload
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const [slug, reason] = entry.split("|").map((x) => x?.trim() ?? "");
      return { slug, reason: reason || "" };
    })
    .filter((x) => x.slug.length > 0);
}

function tokenise(content: string): Token[] {
  const tokens: Token[] = [];
  let lastIdx = 0;
  for (const m of content.matchAll(SHORTCUT_RE)) {
    if (m.index === undefined) continue;
    if (m.index > lastIdx) {
      tokens.push({ kind: "text", value: content.slice(lastIdx, m.index) });
    }
    const [, kind, payload] = m;
    if (kind === "product") tokens.push({ kind: "product", slug: payload.trim() });
    else if (kind === "look") tokens.push({ kind: "look", slug: payload.trim() });
    else if (kind === "navigate") tokens.push({ kind: "navigate", href: payload.trim() });
    else if (kind === "recommend") {
      const items = parseRecommendPayload(payload);
      if (items.length > 0) tokens.push({ kind: "recommend", items });
    }
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < content.length) {
    tokens.push({ kind: "text", value: content.slice(lastIdx) });
  }
  return tokens;
}

function renderCard(card: DropData, productsBySlug: Map<string, Product>) {
  switch (card.intent) {
    case "style-board":
      return <StyleMatchCard data={card.data} productsBySlug={productsBySlug} />;
    case "outfit-brief":
      return <OutfitCard data={card.data} productsBySlug={productsBySlug} />;
    case "size-chart":
      return <SizeCard data={card.data} productsBySlug={productsBySlug} />;
    case "receipt":
      return <RmaCard data={card.data} productsBySlug={productsBySlug} />;
    case "unknown":
    default:
      return (
        <p className="rounded-sm border border-dashed border-border bg-card px-3 py-2 text-xs italic text-muted-foreground">
          {card.data.message}
        </p>
      );
  }
}

export default function ChatBubble({ message, productsBySlug, looksBySlug }: ChatBubbleProps) {
  const isUser = message.role === "user";

  // User-side file-drop chip
  if (isUser && message.filename) {
    const isImg = /\.(png|jpe?g|webp)$/i.test(message.filename);
    return (
      <div className="flex justify-end">
        <div className="inline-flex max-w-[85%] items-center gap-2 rounded-sm bg-foreground px-3 py-2 text-xs text-background">
          {isImg ? <ImageIcon className="size-3.5" /> : <FileText className="size-3.5" />}
          <span className="truncate">{message.filename}</span>
        </div>
      </div>
    );
  }

  const tokens = isUser
    ? [{ kind: "text" as const, value: message.content }]
    : tokenise(message.content);

  // Assistant message with a rich card — no chat-bubble background, just the card
  if (!isUser && message.card) {
    return (
      <div className="flex justify-start">
        <div className="w-full max-w-[95%] space-y-3">
          {message.content && (
            <div className="rounded-sm bg-secondary/70 px-4 py-3 text-sm leading-relaxed text-foreground">
              {message.content}
            </div>
          )}
          {renderCard(message.card, productsBySlug)}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-sm px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "bg-foreground text-background"
            : "bg-secondary/70 text-foreground",
        )}
      >
        {tokens.map((t, i) => {
          if (t.kind === "text") {
            return (
              <span key={i} className="whitespace-pre-wrap">
                {t.value}
              </span>
            );
          }
          if (t.kind === "product") {
            const product = productsBySlug.get(t.slug);
            return product ? (
              <InlineProduct key={i} product={product} />
            ) : (
              <span key={i} className="italic text-muted-foreground">
                [{t.slug}]
              </span>
            );
          }
          if (t.kind === "look") {
            const look = looksBySlug.get(t.slug);
            return look ? (
              <InlineLook key={i} look={look} />
            ) : (
              <span key={i} className="italic text-muted-foreground">
                [look: {t.slug}]
              </span>
            );
          }
          if (t.kind === "recommend") {
            return (
              <div key={i} className="my-3">
                <RecommendationRail
                  items={t.items}
                  productsBySlug={productsBySlug}
                  eyebrow="Stylist · 3 picks"
                  layout="row"
                />
              </div>
            );
          }
          return (
            <Link
              key={i}
              href={t.href}
              className="my-2 inline-block rounded-sm border border-accent/40 bg-accent/5 px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] text-accent hover:bg-accent/10"
            >
              Go to {t.href} →
            </Link>
          );
        })}
        {message.streaming && (
          <span aria-hidden className="ml-0.5 inline-block h-3 w-px translate-y-0.5 animate-pulse bg-foreground" />
        )}
      </div>
    </div>
  );
}
