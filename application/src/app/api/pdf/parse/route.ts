import { NextResponse } from "next/server";
import { matchFixture } from "@/lib/ai/fixtures";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PDF_BYTES = 5 * 1024 * 1024;   // 5 MB
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Multipart drop endpoint. v1 (M5 demo path):
 *   - Accept a file (PDF or PNG/JPG/WEBP)
 *   - Look up canned structured shape by filename pattern
 *   - Return { intent, data, filename }
 *
 * Real vision (Anthropic) + Llama text-intent classifier are deferred; the
 * fixture path is honest enough for the VC demo and runs offline.
 */
export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "invalid-multipart" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "missing-file", detail: "Send the dropped file as form field 'file'." },
      { status: 400 },
    );
  }

  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const isImage = file.type.startsWith("image/");
  if (!isPdf && !isImage) {
    return NextResponse.json(
      { error: "unsupported-type", detail: `Type ${file.type || "(unknown)"} not supported.` },
      { status: 415 },
    );
  }
  const cap = isPdf ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
  if (file.size > cap) {
    return NextResponse.json(
      {
        error: "too-large",
        detail: `${(file.size / 1024 / 1024).toFixed(1)} MB exceeds the ${cap / 1024 / 1024} MB cap.`,
      },
      { status: 413 },
    );
  }

  // Demo path — fixture lookup by filename.
  const result = matchFixture(file.name);
  return NextResponse.json({ ...result, filename: file.name });
}
