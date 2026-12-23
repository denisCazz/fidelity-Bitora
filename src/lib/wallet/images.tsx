import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BY_BITORA, type CardDesign } from "@/lib/card-design";
import { emojiDataUrl } from "@/lib/emoji-file";
import { StampGrid } from "@/components/stamp-grid";

const fontFile = (name: string) => readFile(join(process.cwd(), "public/fonts", name));
let fontsPromise: Promise<Buffer[]> | null = null;

/** Font Outfit per le immagini generate (pass, anteprime social). */
export async function loadFonts() {
  fontsPromise ??= Promise.all([fontFile("Outfit-Medium.ttf"), fontFile("Outfit-Regular.ttf")]);
  const [medium, regular] = await fontsPromise;
  return [
    { name: "Outfit", data: medium, weight: 500 as const, style: "normal" as const },
    { name: "Outfit", data: regular, weight: 400 as const, style: "normal" as const },
  ];
}

async function toPng(element: React.ReactElement, width: number, height: number) {
  const response = new ImageResponse(element, { width, height, fonts: await loadFonts() });
  return Buffer.from(await response.arrayBuffer());
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

function IconArt({ design, size, logo }: { design: CardDesign; size: number; logo: string | null }) {
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        background: design.backgroundColor,
        color: design.foregroundColor,
        fontFamily: "Outfit",
        fontWeight: 500,
        fontSize: size * 0.42,
      }}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" width={size} height={size} style={{ objectFit: "contain" }} />
      ) : (
        initials(design.title)
      )}
    </div>
  );
}

function LogoArt({ logo, scale }: { logo: string; scale: number }) {
  return (
    <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} alt="" height={50 * scale} style={{ objectFit: "contain", maxWidth: 160 * scale }} />
    </div>
  );
}

function StripArt({ design, stamps, scale, emojiSrc }: { design: CardDesign; stamps: number; scale: number; emojiSrc: string | null }) {
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        background: design.backgroundColor,
        fontFamily: "Outfit",
      }}
    >
      <StampGrid design={design} stamps={stamps} scale={scale} emojiSrc={emojiSrc} />
      <div
        style={{
          position: "absolute",
          right: 10 * scale,
          bottom: 6 * scale,
          fontSize: 10 * scale,
          color: design.foregroundColor,
          opacity: 0.7,
        }}
      >
        {BY_BITORA}
      </div>
    </div>
  );
}

/**
 * Immagini del pass: icona, logo (se caricato) e strip con i timbri e "by Bitora".
 * `logo` è un data URL (PNG o JPEG) o null.
 */
export async function renderPassImages(design: CardDesign, stamps: number, logo: string | null) {
  const emojiSrc = await emojiDataUrl(design.stampEmoji);
  const jobs: Promise<[string, Buffer]>[] = [
    toPng(<IconArt design={design} size={29} logo={logo} />, 29, 29).then((b) => ["icon.png", b]),
    toPng(<IconArt design={design} size={58} logo={logo} />, 58, 58).then((b) => ["icon@2x.png", b]),
    toPng(<IconArt design={design} size={87} logo={logo} />, 87, 87).then((b) => ["icon@3x.png", b]),
    toPng(<StripArt design={design} stamps={stamps} scale={1} emojiSrc={emojiSrc} />, 375, 144).then((b) => ["strip.png", b]),
    toPng(<StripArt design={design} stamps={stamps} scale={2} emojiSrc={emojiSrc} />, 750, 288).then((b) => ["strip@2x.png", b]),
    toPng(<StripArt design={design} stamps={stamps} scale={3} emojiSrc={emojiSrc} />, 1125, 432).then((b) => ["strip@3x.png", b]),
  ];
  if (logo) {
    jobs.push(
      toPng(<LogoArt logo={logo} scale={1} />, 160, 50).then((b) => ["logo.png", b]),
      toPng(<LogoArt logo={logo} scale={3} />, 480, 150).then((b) => ["logo@3x.png", b]),
    );
  }
  return Object.fromEntries(await Promise.all(jobs)) as Record<string, Buffer>;
}

/** Icona quadrata (logo del negozio o iniziali) di dimensione libera, PNG. */
export function renderIconPng(design: CardDesign, size: number, logo: string | null) {
  return toPng(<IconArt design={design} size={size} logo={logo} />, size, size);
}

/** Fascia con i timbri e "by Bitora" di dimensione libera, PNG. */
export async function renderStripPng(design: CardDesign, stamps: number, width: number, height: number) {
  const emojiSrc = await emojiDataUrl(design.stampEmoji);
  return toPng(<StripArt design={design} stamps={stamps} scale={height / 144} emojiSrc={emojiSrc} />, width, height);
}
