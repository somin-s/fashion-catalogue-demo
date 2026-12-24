import { NextResponse } from "next/server";
import { speak, voiceConfig } from "@/lib/ai/voice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TEXT_LEN = 2000;

interface TtsRequest {
  text?: string;
}

/**
 * Streams audio/mpeg from ElevenLabs back to the browser. The client plays
 * with an <audio> element; first byte arrives in ~500ms-1s for short utterances.
 *
 * Used by:
 *  - Co-pilot panel: auto-plays stylist response when the user input was via voice
 *  - Per-message "▶ Play" button on assistant bubbles
 */
export async function POST(req: Request) {
  if (!voiceConfig().ttsReady) {
    return NextResponse.json(
      {
        error: "tts-unconfigured",
        detail: "ELEVENLABS_API_KEY or ELEVENLABS_VOICE_ID not set in .env.local.",
      },
      { status: 503 },
    );
  }

  let body: TtsRequest = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }

  // Strip smart-shortcut markers before speaking — `[[product:slug]]` etc.
  // shouldn't be voiced literally.
  const cleaned = (body.text ?? "")
    .replace(/\[\[(?:product|look|navigate|recommend):[^\]]+\]\]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return NextResponse.json({ error: "empty-text" }, { status: 400 });
  }
  if (cleaned.length > MAX_TEXT_LEN) {
    return NextResponse.json(
      { error: "too-long", detail: `${cleaned.length} chars exceeds ${MAX_TEXT_LEN} cap.` },
      { status: 413 },
    );
  }

  try {
    const stream = await speak(cleaned);
    return new Response(stream, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "tts-failed", detail: message },
      { status: 500 },
    );
  }
}
