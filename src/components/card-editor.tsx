"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, ImageUp, LoaderCircle, Plus, Rocket, Save, Trash2 } from "lucide-react";
import { CardPreview } from "@/components/card-preview";
import { EmojiPicker } from "@/components/emoji-picker";
import { LocationPicker } from "@/components/location-picker";
import { ShapeIcon, StampGrid } from "@/components/stamp-grid";
import {
  MAX_CUSTOM_FIELDS,
  MAX_FRONT_FIELDS,
  STAMP_ICON_LABELS,
  STAMP_ICON_SHAPES,
  STAMP_ICONS,
  stampsValue,
  type CardDesign,
  type CustomField,
} from "@/lib/card-design";

type Props = {
  businessId: string;
  initialName: string;
  initialDesign: CardDesign;
  initialHasLogo: boolean;
  published: boolean;
  publicUrl: string;
  legalComplete: boolean;
};

const PRESETS: { name: string; colors: Pick<CardDesign, "backgroundColor" | "foregroundColor" | "labelColor" | "accentColor"> }[] = [
  { name: "Notte", colors: { backgroundColor: "#0f172a", foregroundColor: "#f8fafc", labelColor: "#7dd3fc", accentColor: "#0ea5e9" } },
  { name: "Caffè", colors: { backgroundColor: "#3b2a20", foregroundColor: "#fdf6ec", labelColor: "#e8c39e", accentColor: "#c08552" } },
  { name: "Cipria", colors: { backgroundColor: "#fbf3f0", foregroundColor: "#3a2c2e", labelColor: "#8f4e56", accentColor: "#8f4e56" } },
  { name: "Bosco", colors: { backgroundColor: "#14532d", foregroundColor: "#f0fdf4", labelColor: "#bbf7d0", accentColor: "#4ade80" } },
  { name: "Carta", colors: { backgroundColor: "#ffffff", foregroundColor: "#111827", labelColor: "#6b7280", accentColor: "#111827" } },
  { name: "Corallo", colors: { backgroundColor: "#ef4444", foregroundColor: "#ffffff", labelColor: "#fee2e2", accentColor: "#7f1d1d" } },
];

export function CardEditor({ businessId, initialName, initialDesign, initialHasLogo, published, publicUrl, legalComplete }: Props) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [design, setDesign] = useState(initialDesign);
  const [logoVersion, setLogoVersion] = useState(initialHasLogo ? 1 : 0);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const previewStamps = Math.min(3, design.goal);

  // Le conferme spariscono da sole; gli errori restano.
  useEffect(() => {
    if (notice?.kind !== "ok") return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const logoUrl = logoVersion ? `/api/logo/${businessId}?v=${logoVersion}` : null;
  const frontCount = design.customFields.filter((field) => field.placement === "front").length;

  function update<K extends keyof CardDesign>(key: K, value: CardDesign[K]) {
    setDesign((current) => ({ ...current, [key]: value }));
    setDirty(true);
  }

  function updateField(id: string, patch: Partial<CustomField>) {
    update(
      "customFields",
      design.customFields.map((field) => (field.id === id ? { ...field, ...patch } : field)),
    );
  }

  async function save() {
    setSaving(true);
    setNotice(null);
    const res = await fetch("/api/dashboard/design", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, design }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setSaving(false);
    if (!res.ok) {
      setNotice({ kind: "error", text: data.error ?? "Salvataggio non riuscito" });
      return false;
    }
    setDirty(false);
    setNotice({ kind: "ok", text: published ? "Salvato. Le tessere nel Wallet si aggiornano." : "Salvato." });
    router.refresh();
    return true;
  }

  async function setPublished(value: boolean) {
    if (value && dirty && !(await save())) return;
    const res = await fetch("/api/dashboard/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: value }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setNotice({ kind: "error", text: data.error ?? "Operazione non riuscita" });
      if (!legalComplete) document.getElementById("dati-legali")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (value) router.push("/dashboard/qr");
    router.refresh();
  }

  async function uploadLogo(file: File) {
    const form = new FormData();
    form.set("logo", file);
    setUploading(true);
    setNotice(null);
    const res = await fetch("/api/dashboard/logo", { method: "POST", body: form }).catch(() => null);
    setUploading(false);
    if (!res) {
      setNotice({ kind: "error", text: "Connessione non riuscita. Riprova." });
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setNotice({ kind: "error", text: data.error ?? "Caricamento non riuscito" });
      return;
    }
    setLogoVersion(Date.now());
    setNotice({ kind: "ok", text: "Logo caricato." });
  }

  async function removeLogo() {
    await fetch("/api/dashboard/logo", { method: "DELETE" });
    setLogoVersion(0);
  }

  return (
    <div className="grid gap-8 pb-20 lg:grid-cols-[1fr_380px] lg:pb-0">
      <div className="min-w-0 space-y-6">
        <Section title="Attività">
          <Field label="Nome dell'attività (compare come mittente della tessera)">
            <input className="input" value={name} maxLength={120} onChange={(e) => { setName(e.target.value); setDirty(true); }} />
          </Field>
          <Field label="Frase di benvenuto sulla pagina di iscrizione">
            <input className="input" value={design.tagline} maxLength={160} onChange={(e) => update("tagline", e.target.value)} />
          </Field>
        </Section>

        <Section title="Grafica">
          {/* Telefono: la tessera resta in vista mentre si scelgono colori e simboli. */}
          <div className="card-live sticky top-16 z-10 -mx-2 rounded-2xl px-4 pt-2.5 pb-3 shadow-lg ring-1 ring-black/10 lg:hidden" style={{ background: design.backgroundColor, color: design.foregroundColor }}>
            <div className="mb-2 flex items-center justify-between gap-3">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="" className="h-6 max-w-[120px] object-contain" />
              ) : (
                <span className="truncate font-medium">{design.title}</span>
              )}
              <span className="shrink-0 text-xs font-medium" style={{ color: design.labelColor }}>
                {design.stampsLabel} {stampsValue(previewStamps, design.goal)}
              </span>
            </div>
            <StampGrid design={design} stamps={previewStamps} scale={0.62} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Titolo sulla tessera (se non carichi un logo)">
              <input className="input" value={design.title} maxLength={24} onChange={(e) => update("title", e.target.value)} />
            </Field>
            <div>
              <span className="mb-1 block text-sm font-medium">Logo (PNG o JPEG, max 1 MB)</span>
              <div className="flex flex-wrap items-center gap-2">
                <label className={`btn btn-ghost cursor-pointer text-sm ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                  {uploading ? <LoaderCircle className="size-4 animate-spin" /> : <ImageUp className="size-4" />}
                  {uploading ? "Carico…" : logoUrl ? "Cambia logo" : "Carica logo"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadLogo(file);
                      e.target.value = "";
                    }}
                  />
                </label>
                {logoUrl ? (
                  <button type="button" onClick={removeLogo} className="text-sm text-muted hover:text-red-600">
                    Rimuovi
                  </button>
                ) : null}
              </div>
              <span className="mt-1 block text-xs text-muted">Meglio orizzontale con sfondo trasparente.</span>
            </div>
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium">Combinazioni pronte</span>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setDesign((current) => ({ ...current, ...preset.colors }));
                    setDirty(true);
                  }}
                  aria-pressed={(Object.keys(preset.colors) as (keyof typeof preset.colors)[]).every((key) => preset.colors[key] === design[key])}
                  className="choice gap-2 rounded-full py-1.5 pr-4 pl-1.5 text-sm"
                >
                  <span className="size-6 rounded-full ring-1 ring-black/10" style={{ background: `linear-gradient(135deg, ${preset.colors.backgroundColor} 50%, ${preset.colors.accentColor} 50%)` }} />
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Color label="Sfondo" value={design.backgroundColor} onChange={(v) => update("backgroundColor", v)} />
            <Color label="Testo" value={design.foregroundColor} onChange={(v) => update("foregroundColor", v)} />
            <Color label="Etichette" value={design.labelColor} onChange={(v) => update("labelColor", v)} />
            <Color label="Timbri" value={design.accentColor} onChange={(v) => update("accentColor", v)} />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium">Simbolo del timbro</span>
            <div className="flex flex-wrap gap-2">
              {STAMP_ICONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => {
                    setDesign((current) => ({ ...current, stampIcon: icon, stampEmoji: "" }));
                    setDirty(true);
                  }}
                  aria-pressed={!design.stampEmoji && design.stampIcon === icon}
                  className="choice gap-1.5 rounded-full px-3 py-2 text-sm"
                >
                  <ShapeIcon shapes={STAMP_ICON_SHAPES[icon]} size={18} color="currentColor" />
                  {STAMP_ICON_LABELS[icon]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium">Oppure un&apos;emoji</span>
            <EmojiPicker value={design.stampEmoji} onChange={(emoji) => update("stampEmoji", emoji)} />
          </div>
        </Section>

        <Section title="Regole">
          <div className="grid gap-4 sm:grid-cols-[9rem_1fr_9rem]">
            <Field label="Timbri per premio">
              <input type="number" min={2} max={20} className="input" value={design.goal} onChange={(e) => update("goal", Math.max(2, Math.min(20, Number(e.target.value) || 2)))} />
            </Field>
            <Field label="Premio">
              <input className="input" value={design.reward} maxLength={80} placeholder="Es. un caffè omaggio" onChange={(e) => update("reward", e.target.value)} />
            </Field>
            <Field label="Nome dei timbri">
              <input className="input" value={design.stampsLabel} maxLength={16} onChange={(e) => update("stampsLabel", e.target.value)} />
            </Field>
          </div>
          <Field label="Come funziona (retro della tessera; vuoto = testo automatico)">
            <textarea className="input min-h-20" value={design.rules} maxLength={300} onChange={(e) => update("rules", e.target.value)} />
          </Field>
        </Section>

        <Section title="Campi personalizzati">
          <p className="text-sm text-muted">
            Aggiungi informazioni alla tessera: sul fronte (max {MAX_FRONT_FIELDS}) o sul retro. Es. «Orari», «Sconto soci», «Codice
            promo».
          </p>
          <div className="space-y-3">
            {design.customFields.map((field) => (
              <div key={field.id} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[10rem_1fr_8rem_auto] sm:items-center">
                <input className="input" placeholder="Etichetta" maxLength={30} value={field.label} onChange={(e) => updateField(field.id, { label: e.target.value })} />
                <input className="input" placeholder="Valore" maxLength={200} value={field.value} onChange={(e) => updateField(field.id, { value: e.target.value })} />
                <select
                  className="input"
                  value={field.placement}
                  onChange={(e) => updateField(field.id, { placement: e.target.value as CustomField["placement"] })}
                >
                  <option value="back">Retro</option>
                  <option value="front" disabled={field.placement !== "front" && frontCount >= MAX_FRONT_FIELDS}>
                    Fronte
                  </option>
                </select>
                <button
                  type="button"
                  aria-label="Elimina campo"
                  className="justify-self-end p-2 text-muted hover:text-red-600"
                  onClick={() => update("customFields", design.customFields.filter((item) => item.id !== field.id))}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
          {design.customFields.length < MAX_CUSTOM_FIELDS ? (
            <button
              type="button"
              className="btn btn-ghost text-sm"
              onClick={() =>
                update("customFields", [
                  ...design.customFields,
                  { id: crypto.randomUUID().slice(0, 8), label: "", value: "", placement: "back" },
                ])
              }
            >
              <Plus className="size-4" />
              Aggiungi campo
            </button>
          ) : null}
        </Section>

        <Section title="Dati chiesti ai clienti">
          <p className="text-sm text-muted">Email, nome e cognome sono sempre richiesti. L&apos;email serve per accedere.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Telefono">
              <ModeSelect value={design.signupFields.phone} onChange={(v) => update("signupFields", { ...design.signupFields, phone: v })} />
            </Field>
            <Field label="Data di nascita">
              <ModeSelect value={design.signupFields.birthday} onChange={(v) => update("signupFields", { ...design.signupFields, birthday: v })} />
            </Field>
          </div>
        </Section>

        <Section title="Contatti e posizione">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Indirizzo">
              <input className="input" value={design.address} maxLength={160} placeholder="Via, numero civico, comune" onChange={(e) => update("address", e.target.value)} />
            </Field>
            <Field label="Telefono">
              <input className="input" value={design.phone} maxLength={40} onChange={(e) => update("phone", e.target.value)} />
            </Field>
            <Field label="Sito web">
              <input className="input" value={design.website} maxLength={200} placeholder="https://" onChange={(e) => update("website", e.target.value)} />
            </Field>
            <Field label="Instagram">
              <input className="input" value={design.instagram} maxLength={60} placeholder="@nomeprofilo" onChange={(e) => update("instagram", e.target.value)} />
            </Field>
          </div>
          <LocationPicker
            address={design.address}
            latitude={design.latitude}
            longitude={design.longitude}
            onChange={(latitude, longitude) => {
              setDesign((current) => ({ ...current, latitude, longitude }));
              setDirty(true);
            }}
          />
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={design.listed} onChange={(e) => update("listed", e.target.checked)} />
            <span>
              Mostra il negozio nell&apos;<Link href="/attivita" className="underline" target="_blank">elenco pubblico delle attività</Link>{" "}
              (nome, logo, indirizzo e premio), così ti trova anche chi non ti conosce ancora.
            </span>
          </label>
        </Section>

        <Section title="Invito a tornare">
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <Field label="Dopo giorni (0 = mai)">
              <input type="number" min={0} max={365} className="input" value={design.refillDays} onChange={(e) => update("refillDays", Math.max(0, Math.min(365, Number(e.target.value) || 0)))} />
            </Field>
            <Field label="Messaggio ({nome} = nome del cliente)">
              <input className="input" value={design.refillMessage} maxLength={200} onChange={(e) => update("refillMessage", e.target.value)} />
            </Field>
          </div>
          <p className="text-xs text-muted">Notifica automatica sul telefono, una volta dopo ogni visita, tra le 9 e le 20.</p>
        </Section>

        <Section title="Auguri di compleanno">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0"
              checked={design.birthdayEnabled}
              onChange={(e) => {
                const on = e.target.checked;
                setDesign((current) => ({
                  ...current,
                  birthdayEnabled: on,
                  // Per fare gli auguri serve la data di nascita: la chiediamo (facoltativa).
                  signupFields:
                    on && current.signupFields.birthday === "off"
                      ? { ...current.signupFields, birthday: "optional" }
                      : current.signupFields,
                }));
                setDirty(true);
              }}
            />
            <span>Manda gli auguri ai clienti il giorno del loro compleanno</span>
          </label>
          {design.birthdayEnabled ? (
            <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
              <Field label="Messaggio ({nome} = nome del cliente)">
                <input className="input" value={design.birthdayMessage} maxLength={200} onChange={(e) => update("birthdayMessage", e.target.value)} />
              </Field>
              <Field label="Timbri in regalo">
                <select className="input" value={design.birthdayStamps} onChange={(e) => update("birthdayStamps", Number(e.target.value))}>
                  <option value={0}>Nessuno</option>
                  <option value={1}>1 timbro</option>
                  <option value={2}>2 timbri</option>
                  <option value={3}>3 timbri</option>
                </select>
              </Field>
            </div>
          ) : null}
          <p className="text-xs text-muted">
            Notifica sul telefono la mattina del compleanno, una volta all&apos;anno, solo ai clienti che hanno lasciato la data di
            nascita e accettato di ricevere le novità del negozio.
          </p>
        </Section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <div className="card-live">
          <CardPreview design={design} logoUrl={logoUrl} stamps={previewStamps} />
        </div>
        <p className="text-center text-xs text-muted">Anteprima: così apparirà nel Wallet. «by Bitora» è sempre presente.</p>
        {notice ? (
          <p role="status" className={`bar-in hidden rounded-xl px-4 py-3 text-sm lg:block ${notice.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
            {notice.text}
          </p>
        ) : null}
        <button type="button" onClick={save} disabled={saving} className="btn btn-dark w-full">
          <Save className="size-4" />
          {saving ? "Salvo…" : dirty ? "Salva modifiche" : "Salvato"}
        </button>
        {published ? (
          <div className="panel space-y-2 text-sm">
            <p>
              Tessera pubblicata:{" "}
              <a href={publicUrl} target="_blank" rel="noreferrer" className="break-all text-cta underline">
                {publicUrl}
              </a>
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/qr" className="btn btn-primary text-sm">
                Stampa il QR
              </Link>
              <button
                type="button"
                className="btn btn-ghost text-sm"
                onClick={() => {
                  if (confirm("Rimettere la tessera in bozza? I nuovi clienti non potranno iscriversi finché non la ripubblichi.")) {
                    setPublished(false);
                  }
                }}
              >
                Metti in bozza
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <button type="button" onClick={() => setPublished(true)} disabled={saving} className="btn btn-primary w-full">
              <Rocket className="size-4" />
              Ho finito: pubblica e crea il QR
            </button>
            {!legalComplete ? (
              <p className="text-center text-xs text-amber-700">
                Prima compila i <a href="#dati-legali" className="underline">dati legali</a> in alto.
              </p>
            ) : null}
          </div>
        )}
      </aside>

      {/* Telefono: salvataggio sempre a portata di mano, sopra la barra del pannello. */}
      {dirty || saving || notice ? (
        <div className="bar-in no-print fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-3 rounded-2xl bg-brand py-2 pr-2 pl-4 text-white shadow-xl lg:hidden">
          <p role="status" className={`min-w-0 flex-1 text-sm ${notice?.kind === "error" ? "text-red-200" : ""}`}>
            {notice ? notice.text : "Modifiche da salvare"}
          </p>
          {dirty || saving ? (
            <button type="button" onClick={save} disabled={saving} className="btn shrink-0 bg-white py-2! text-sm text-brand">
              {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
              {saving ? "Salvo…" : "Salva"}
            </button>
          ) : notice?.kind === "ok" ? (
            <Check className="m-2 size-5 shrink-0 text-emerald-300" />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel space-y-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <span className="flex items-center gap-2 rounded-xl border border-line bg-white p-1.5">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="size-8 cursor-pointer rounded border-0 bg-transparent p-0" />
        <span className="font-mono text-xs uppercase">{value}</span>
      </span>
    </label>
  );
}

function ModeSelect({ value, onChange }: { value: "required" | "optional" | "off"; onChange: (value: "required" | "optional" | "off") => void }) {
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value as "required" | "optional" | "off")}>
      <option value="off">Non chiedere</option>
      <option value="optional">Facoltativo</option>
      <option value="required">Obbligatorio</option>
    </select>
  );
}
