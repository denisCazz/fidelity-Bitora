"use client";

import { useRef, useState } from "react";
import { SUGGESTED_EMOJI, emojiCode, emojiUrl, lastSymbol } from "@/lib/emoji";

/** Scelta dell'emoji per i timbri: proposte pronte oppure una qualsiasi dalla tastiera. */
export function EmojiPicker({ value, onChange }: { value: string; onChange: (emoji: string) => void }) {
  const custom = value && !SUGGESTED_EMOJI.includes(value) ? value : "";
  const [error, setError] = useState("");
  const latest = useRef("");

  async function type(text: string) {
    const emoji = lastSymbol(text);
    latest.current = emoji;
    setError("");
    if (!emoji) {
      if (custom) onChange("");
      return;
    }
    // Lettere e simboli senza disegno non hanno un file.
    const found = await fetch(emojiUrl(emoji), { method: "HEAD" }).then((res) => res.ok).catch(() => false);
    if (latest.current !== emoji) return;
    if (found) onChange(emoji);
    else setError("Qui serve un'emoji: se ne hai scritta una, questa non è disponibile. Provane un'altra.");
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_EMOJI.map((emoji) => (
          <button
            key={emojiCode(emoji)}
            type="button"
            aria-label={`Timbro ${emoji}`}
            aria-pressed={value === emoji}
            onClick={() => {
              setError("");
              onChange(emoji);
            }}
            className="choice size-12 justify-center rounded-2xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={emojiUrl(emoji)} alt="" width={26} height={26} loading="lazy" />
          </button>
        ))}
      </div>
      <label className="mt-3 flex items-center gap-3">
        <input
          value={custom}
          onChange={(e) => type(e.target.value)}
          placeholder="🙂"
          autoComplete="off"
          className={`input w-16! text-center text-xl ${custom ? "border-cta! bg-cta-soft!" : ""}`}
        />
        <span className="text-sm">Un&apos;altra: tocca il riquadro e scegli dalla tastiera delle emoji.</span>
      </label>
      {error ? <p role="alert" className="mt-2 text-sm text-red-600">{error}</p> : null}
      <p className="mt-2 text-xs text-muted">
        Disegni:{" "}
        <a href="https://github.com/jdecked/twemoji" target="_blank" rel="noreferrer" className="underline">
          Twemoji
        </a>
        , licenza CC BY 4.0.
      </p>
    </div>
  );
}
