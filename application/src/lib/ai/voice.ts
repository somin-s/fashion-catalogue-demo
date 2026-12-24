// Voice helpers — Deepgram STT (record-then-transcribe) + ElevenLabs TTS streaming.
//
// Server-side only — never imported from a client component. The Deepgram +
// ElevenLabs keys live in .env.local and stay on the server. The client hits
// /api/voice/stt and /api/voice/tts proxies.
//
// STT: record-then-transcribe via Deepgram REST (not the WebSocket live API).
// Simpler than WebSocket for a 5-min demo and well within free-tier limits.
//
// TTS: ElevenLabs streaming TTS (audio/mpeg chunks). We pipe the upstream
// stream directly to the client for low first-byte latency.

const DEEPGRAM_KEY = process.env.DEEPGRAM_API_KEY;
const ELEVENLABS_KEY = process.env.ELEVENLABS_API_KEY;
const ELEVENLABS_VOICE_ID = process.env.ELEVENLABS_VOICE_ID;

// ── Deepgram STT ────────────────────────────────────────────────────────────

export interface TranscribeResult {
  transcript: string;
  confidence?: number;
  language?: string;
}

export async function transcribe(
  audio: Blob,
  contentType?: string,
): Promise<TranscribeResult> {
  if (!DEEPGRAM_KEY) {
    throw new Error("DEEPGRAM_API_KEY not set");
  }

  const url = new URL("https://api.deepgram.com/v1/listen");
  url.searchParams.set("model", "nova-2");
  url.searchParams.set("smart_format", "true");
  url.searchParams.set("punctuate", "true");
  url.searchParams.set("detect_language", "true");

  const arrayBuf = await audio.arrayBuffer();
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Token ${DEEPGRAM_KEY}`,
      "Content-Type": contentType ?? audio.type ?? "audio/webm",
    },
    body: arrayBuf,
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Deepgram → HTTP ${res.status}: ${detail.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    results?: {
      channels?: Array<{
        alternatives?: Array<{ transcript?: string; confidence?: number }>;
        detected_language?: string;
      }>;
    };
  };
  const alt = data.results?.channels?.[0]?.alternatives?.[0];
  return {
    transcript: (alt?.transcript ?? "").trim(),
    confidence: alt?.confidence,
    language: data.results?.channels?.[0]?.detected_language,
  };
}

// ── ElevenLabs TTS ──────────────────────────────────────────────────────────

export interface SpeakOptions {
  /** Override the default voice. */
  voiceId?: string;
  /** "eleven_turbo_v2_5" is the fastest, "eleven_multilingual_v2" handles French better. */
  model?: string;
  /** Stability (0..1). Lower = more expressive. */
  stability?: number;
  /** Similarity boost (0..1). Higher = closer to source voice. */
  similarity?: number;
}

/** Returns a ReadableStream of audio/mpeg bytes from ElevenLabs streaming TTS. */
export async function speak(
  text: string,
  opts: SpeakOptions = {},
): Promise<ReadableStream<Uint8Array>> {
  if (!ELEVENLABS_KEY) {
    throw new Error("ELEVENLABS_API_KEY not set");
  }
  const voiceId = opts.voiceId ?? ELEVENLABS_VOICE_ID;
  if (!voiceId) {
    throw new Error("ELEVENLABS_VOICE_ID not set");
  }

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": ELEVENLABS_KEY,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: opts.model ?? "eleven_turbo_v2_5",
      voice_settings: {
        stability: opts.stability ?? 0.45,
        similarity_boost: opts.similarity ?? 0.75,
        style: 0.0,
        use_speaker_boost: true,
      },
    }),
  });

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    throw new Error(`ElevenLabs → HTTP ${res.status}: ${detail.slice(0, 200)}`);
  }
  return res.body;
}

export function voiceConfig() {
  return {
    sttReady: Boolean(DEEPGRAM_KEY),
    ttsReady: Boolean(ELEVENLABS_KEY && ELEVENLABS_VOICE_ID),
    voiceId: ELEVENLABS_VOICE_ID,
  };
}
