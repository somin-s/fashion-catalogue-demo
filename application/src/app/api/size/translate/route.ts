import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error: "not-implemented",
      milestone: "M5c",
      detail: "Cross-brand size translator — arrives in M5c.",
    },
    { status: 501 }
  );
}
