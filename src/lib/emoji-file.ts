import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { emojiCode } from "@/lib/emoji";

/** Emoji come data URL per le immagini generate dal server; null se non c'è (si usa l'icona). */
export async function emojiDataUrl(emoji: string) {
  if (!emoji) return null;
  try {
    const svg = await readFile(join(process.cwd(), "public/emoji", `${emojiCode(emoji)}.svg`));
    return `data:image/svg+xml;base64,${svg.toString("base64")}`;
  } catch {
    return null;
  }
}
