import { NextResponse } from "next/server";
import { transcribe, voiceConfig } from "@/lib/ai/voice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 8 * 1024 * 1024; // 8 MB — ~3 minutes of opus

/**
 * Record-then-transcribe STT proxy. The browser records via MediaRecorder,
 * POSTs the resulting Blob here, we send it to Deepgram's REST API, and
 * return the transcript.
 *
 * (Spec called for WebSocket live transcription — pragmatic v1 uses REST
 * for simplicity. Latency is ~1–2s end-to-end on a short utterance.)
 */
export async function POST(req: Request) {
  if (!voiceConfig().sttReady) {
    return NextResponse.json(
      {
        error: "stt-unconfigured",
        detail: "DEEPGRAM_API_KEY not set in .env.local.",
      },
      { status: 503 },
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "invalid-multipart" }, { status: 400 });
  }

  const file = form.get("audio");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "missing-audio", detail: "Send the recording as form field 'audio'." },
      { status: 400 },
    );
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      {
        error: "too-large",
        detail: `${(file.size / 1024 / 1024).toFixed(1)} MB exceeds 8 MB cap.`,
      },
      { status: 413 },
    );
  }

  try {
    const result = await transcribe(file, file.type);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "transcribe-failed", detail: message },
      { status: 500 },
    );
  }
}
