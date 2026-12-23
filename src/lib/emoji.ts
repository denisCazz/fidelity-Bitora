/**
 * Emoji dei timbri. I disegni sono quelli di Twemoji (copiati in public/emoji da
 * scripts/copy-emoji.mjs): così sono identici in anteprima, Apple Wallet e Google Wallet.
 */

/** Proposte pronte; il negoziante può comunque scriverne un'altra. */
export const SUGGESTED_EMOJI = [
  "☕", "🥐", "🍕", "🍔", "🍦", "🍰", "🍺", "🍷",
  "✂️", "💈", "💇‍♀️", "💅", "💄", "💆‍♀️", "🧵", "👗",
  "🌸", "🌿", "🐾", "💪", "🚗", "📚", "💎", "🔥",
];

/** Nome del file Twemoji: codici esadecimali; il selettore FE0F resta solo nelle sequenze con ZWJ. */
export function emojiCode(emoji: string) {
  const text = emoji.includes("\u200d") ? emoji : emoji.replace(/\ufe0f/g, "");
  return Array.from(text, (char) => char.codePointAt(0)!.toString(16)).join("-");
}

export const emojiUrl = (emoji: string) => `/emoji/${emojiCode(emoji)}.svg`;

/** L'ultimo simbolo scritto, intero anche se composto da più caratteri (💇‍♀️, 🇮🇹). */
export function lastSymbol(value: string) {
  return Array.from(new Intl.Segmenter("it", { granularity: "grapheme" }).segment(value.trim())).at(-1)?.segment ?? "";
}
