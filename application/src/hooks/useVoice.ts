"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceState = "idle" | "recording" | "transcribing" | "error";

export interface UseVoiceResult {
  state: VoiceState;
  error: string | null;
  /** Start recording mic input. Resolves when start succeeds; throws on permission denial. */
  start: () => Promise<void>;
  /** Stop recording + POST to /api/voice/stt. Resolves with the transcript text. */
  stop: () => Promise<string>;
  /** Cancel an in-flight recording without transcribing. */
  cancel: () => void;
  /** Whether the browser supports MediaRecorder + getUserMedia. */
  supported: boolean;
}

/**
 * Record-then-transcribe voice hook. Usage:
 *
 *   const v = useVoice();
 *   onClick: await v.start(); // user speaks
 *           const t = await v.stop(); // transcript
 *
 * Audio is captured as audio/webm (Opus) and sent to /api/voice/stt which
 * proxies to Deepgram. Falls back to `supported=false` if the browser lacks
 * MediaRecorder.
 */
export default function useVoice(): UseVoiceResult {
  const [state, setState] = useState<VoiceState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const stopResolverRef = useRef<((t: string) => void) | null>(null);
  const stopRejecterRef = useRef<((err: Error) => void) | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature-detect after mount (window is undefined during SSR)
    setSupported(
      typeof window !== "undefined" &&
        typeof window.MediaRecorder !== "undefined" &&
        typeof navigator !== "undefined" &&
        Boolean(navigator.mediaDevices?.getUserMedia),
    );
  }, []);

  const cleanup = useCallback(() => {
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) t.stop();
      streamRef.current = null;
    }
    recorderRef.current = null;
    chunksRef.current = [];
  }, []);

  const start = useCallback(async () => {
    if (state === "recording" || state === "transcribing") return;
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.addEventListener("dataavailable", (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      });
      recorder.addEventListener("stop", async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        cleanup();
        if (blob.size === 0) {
          stopRejecterRef.current?.(new Error("empty recording"));
          stopResolverRef.current = null;
          stopRejecterRef.current = null;
          setState("error");
          setError("empty recording");
          return;
        }
        setState("transcribing");
        try {
          const fd = new FormData();
          fd.append("audio", blob, "speech.webm");
          const res = await fetch("/api/voice/stt", { method: "POST", body: fd });
          if (!res.ok) {
            const j = (await res.json().catch(() => ({}))) as { detail?: string; error?: string };
            throw new Error(j.detail ?? j.error ?? `HTTP ${res.status}`);
          }
          const j = (await res.json()) as { transcript?: string };
          const transcript = (j.transcript ?? "").trim();
          setState("idle");
          stopResolverRef.current?.(transcript);
        } catch (err) {
          setState("error");
          setError(err instanceof Error ? err.message : "transcribe failed");
          stopRejecterRef.current?.(err instanceof Error ? err : new Error("transcribe failed"));
        } finally {
          stopResolverRef.current = null;
          stopRejecterRef.current = null;
        }
      });
      recorder.start();
      setState("recording");
    } catch (err) {
      cleanup();
      setState("error");
      const msg =
        err instanceof Error
          ? err.name === "NotAllowedError"
            ? "Microphone permission denied"
            : err.message
          : "mic error";
      setError(msg);
      throw new Error(msg);
    }
  }, [cleanup, state]);

  const stop = useCallback((): Promise<string> => {
    return new Promise((resolve, reject) => {
      const rec = recorderRef.current;
      if (!rec || rec.state === "inactive") {
        reject(new Error("not recording"));
        return;
      }
      stopResolverRef.current = resolve;
      stopRejecterRef.current = reject;
      rec.stop();
    });
  }, []);

  const cancel = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      stopResolverRef.current = null;
      stopRejecterRef.current = null;
      rec.stop();
    }
    cleanup();
    setState("idle");
    setError(null);
  }, [cleanup]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return { state, error, start, stop, cancel, supported };
}
