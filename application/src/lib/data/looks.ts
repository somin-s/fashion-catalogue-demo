import looksData from "@/data/looks.json";
import type { Look } from "@/lib/utils/types";

const LOOKS = looksData as Look[];

export async function getLooks(): Promise<Look[]> {
  return LOOKS;
}

export async function getLook(slug: string): Promise<Look | undefined> {
  return LOOKS.find((l) => l.slug === slug);
}
