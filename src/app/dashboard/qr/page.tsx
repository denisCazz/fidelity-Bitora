import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { Download } from "lucide-react";
import { BitoraBadge } from "@/components/bitora-badge";
import { PrintButton } from "@/components/print-button";
import { publicCardUrl } from "@/lib/business";
import { appUrl } from "@/lib/config";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "QR da stampare" };
export const dynamic = "force-dynamic";

export default async function QrPosterPage() {
  const { business, role } = await requireStaff();
  if (business.status !== "published") {
    return (
      <div className="panel mx-auto max-w-xl text-center">
        <h1 className="text-2xl font-medium">Il QR è pronto appena pubblichi la tessera</h1>
        <p className="mt-2 text-muted">
          {role === "owner"
            ? "Completa la configurazione e premi «Pubblica e crea il QR»."
            : "Il titolare del negozio deve ancora pubblicare la tessera."}
        </p>
        {role === "owner" ? (
          <Link href="/dashboard/tessera" className="btn btn-primary mt-6">
            Configura la tessera
          </Link>
        ) : null}
      </div>
    );
  }

  const url = publicCardUrl(appUrl(), business.slug);
  const qrSvg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  const { design } = business;

  return (
    <div className="space-y-6">
      <style>{`@page { size: A4 portrait; margin: 0; } @media print { main { padding: 0 !important; max-width: none !important; } }`}</style>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-medium">QR da appendere in negozio</h1>
          <p className="mt-1 text-muted">Stampa il poster in A4, oppure scarica solo il QR per i tuoi materiali.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PrintButton />
          <a href="/api/dashboard/qr?format=png" className="btn btn-ghost">
            <Download className="size-4" />
            PNG
          </a>
          <a href="/api/dashboard/qr?format=svg" className="btn btn-ghost">
            <Download className="size-4" />
            SVG
          </a>
        </div>
      </div>

      <article
        className="mx-auto flex aspect-[210/297] w-full max-w-[640px] flex-col items-center justify-between overflow-hidden rounded-2xl p-[7%] text-center shadow-xl print:h-[297mm] print:w-[210mm] print:max-w-none print:rounded-none print:shadow-none"
        style={{ background: design.backgroundColor, color: design.foregroundColor, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      >
        <header className="flex flex-col items-center gap-3">
          {business.hasLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/logo/${business.id}`} alt={business.name} className="max-h-24 max-w-[60%] object-contain" />
          ) : (
            <p className="text-[clamp(1.5rem,5vw,2.6rem)] font-medium">{design.title}</p>
          )}
          <p className="text-[clamp(0.8rem,2vw,1rem)] font-medium uppercase tracking-[0.25em]" style={{ color: design.labelColor }}>
            Tessera fedeltà
          </p>
        </header>

        <div className="flex flex-col items-center gap-5">
          <h2 className="text-[clamp(1.6rem,5.5vw,3rem)] leading-tight font-medium">
            Inquadra il QR
            <br />e ottieni la tua tessera
          </h2>
          <div className="w-[58%] rounded-2xl bg-white p-[3%] shadow-lg">
            <div className="[&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          </div>
          <p className="text-[clamp(0.95rem,2.6vw,1.35rem)]">
            Al {design.goal}° timbro ricevi <strong>{design.reward}</strong>
          </p>
        </div>

        <footer className="flex w-full flex-col items-center gap-3">
          <ol className="grid w-full grid-cols-3 gap-3 text-[clamp(0.7rem,1.8vw,0.9rem)]">
            {["Inquadra con la fotocamera", "Accedi con la tua email", "Aggiungi al Wallet"].map((step, index) => (
              <li key={step} className="flex flex-col items-center gap-1">
                <span
                  className="grid size-7 place-items-center rounded-full text-sm font-medium"
                  style={{ background: design.accentColor, color: design.backgroundColor }}
                >
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="text-[clamp(0.65rem,1.6vw,0.8rem)] opacity-80">{url.replace(/^https?:\/\//, "")}</p>
          <p className="text-[clamp(0.7rem,1.8vw,0.9rem)] opacity-80">
            by <span className="font-medium">Bitora</span>
          </p>
        </footer>
      </article>
      <div className="no-print text-center">
        <BitoraBadge />
      </div>
    </div>
  );
}
