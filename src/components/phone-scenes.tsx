import { CardPreview } from "@/components/card-preview";
import { QrCode } from "@/components/qr-code";
import { ShapeIcon } from "@/components/stamp-grid";
import { STAMP_ICON_SHAPES } from "@/lib/card-design";
import type { Trade } from "@/lib/trades";

/** Scene del telefono, nell'ordine in cui le vive il cliente. Senza stato: le usa anche il video per i social. */

const QR = "https://fidelity.bitora.it";

export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-[580px] w-[282px] shrink-0 rounded-[46px] bg-black p-[9px] shadow-[0_40px_70px_-25px_rgba(0,0,0,0.55)]">
      <div className="relative h-full w-full overflow-hidden rounded-[38px] bg-white">
        {children}
        <div className="absolute top-2.5 left-1/2 z-20 h-[22px] w-[78px] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  );
}

/** Notifica come la mostra il telefono per una tessera nel Wallet. */
export function WalletNotification({ trade, text, when = "adesso", className = "" }: { trade: Trade; text: string; when?: string; className?: string }) {
  return (
    <div className={`flex items-start gap-2.5 rounded-[18px] bg-white/95 p-3 text-left text-slate-900 shadow-lg ${className}`}>
      <span className="grid size-9 shrink-0 place-items-center rounded-[10px]" style={{ background: trade.ink }}>
        <ShapeIcon shapes={STAMP_ICON_SHAPES[trade.design.stampIcon]} size={20} color={trade.ground} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2 text-[13px] leading-5">
          <span className="truncate font-semibold">{trade.design.title}</span>
          <span className="shrink-0 text-slate-500">{when}</span>
        </div>
        <p className="text-[13px] leading-[1.3]">{text}</p>
      </div>
    </div>
  );
}

function MiniCard({ trade, stamps }: { trade: Trade; stamps: number }) {
  return (
    <div className="h-[330px] w-[236px]">
      <div className="w-[340px] origin-top-left scale-[0.694]">
        <CardPreview design={trade.design} logoUrl={null} stamps={stamps} customerName={trade.customer} qrValue={QR} />
      </div>
    </div>
  );
}

export function SceneScan({ trade }: { trade: Trade }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[linear-gradient(#57534e_0_62%,#292524_62%)]">
      <div className="demo-zoom relative">
        <div className="flex w-[176px] flex-col items-center gap-3 rounded-md px-4 pt-5 pb-4 text-center shadow-2xl" style={{ background: trade.ground, color: trade.ink }}>
          <p className="text-[15px] leading-tight font-bold">{trade.design.title}</p>
          <div className="rounded-lg bg-white p-2">
            <QrCode value={QR} className="size-[112px]" />
          </div>
          <p className="text-[12px] leading-tight font-medium">Inquadra e ottieni la tua tessera</p>
        </div>
        <div className="demo-target absolute -inset-3 rounded-2xl border-[3px] border-yellow-300" />
      </div>
      <p className="demo-pop absolute bottom-24 rounded-full bg-yellow-300 px-4 py-2 text-[13px] font-medium text-black">fidelity.bitora.it</p>
      <div className="absolute bottom-6 size-14 rounded-full border-4 border-white/80 p-1">
        <div className="size-full rounded-full bg-white" />
      </div>
    </div>
  );
}

export function SceneWallet({ trade }: { trade: Trade }) {
  return (
    <div className="absolute inset-0 bg-slate-100 px-[14px] pt-12">
      <div className="flex items-center justify-between text-[15px] text-[#0067d6]">
        <span>Annulla</span>
        <span className="demo-press rounded-full px-2 py-1 font-semibold">Aggiungi</span>
      </div>
      <div className="demo-rise mt-5">
        <MiniCard trade={trade} stamps={0} />
      </div>
      <p className="demo-pop mt-4 text-center text-[14px] font-medium text-slate-700">È nel Wallet. Nessuna app scaricata.</p>
    </div>
  );
}

export function SceneStamp({ trade }: { trade: Trade }) {
  return (
    <div className="absolute inset-0 bg-black px-[14px] pt-[104px]">
      <div className="relative">
        <MiniCard trade={trade} stamps={trade.stamps} />
        <div className="demo-swap absolute inset-0">
          <MiniCard trade={trade} stamps={trade.stamps + 1} />
        </div>
      </div>
      <WalletNotification trade={trade} text={`TIMBRI: ${trade.stamps + 1}/${trade.design.goal}`} className="demo-drop absolute inset-x-2.5 top-10" />
    </div>
  );
}

export function SceneReturn({ trade }: { trade: Trade }) {
  return (
    <div className="absolute inset-0 px-2.5 pt-16 text-center text-white" style={{ background: `linear-gradient(160deg, ${trade.ink} 30%, ${trade.ground} 130%)` }}>
      <p className="text-[15px] font-medium opacity-90">martedì 14 aprile</p>
      <p className="text-[68px] leading-none font-semibold tracking-tight">10:24</p>
      <WalletNotification trade={trade} text={trade.comeBack} className="demo-drop mt-24" />
    </div>
  );
}

export const SCENES = [
  { title: "Inquadra il QR", text: "Il poster è alla cassa. Basta la fotocamera.", Scene: SceneScan },
  { title: "Salva la tessera", text: "Finisce nel Wallet, senza scaricare app.", Scene: SceneWallet },
  { title: "Riceve il timbro", text: "Lo dai tu dal telefono, la notifica arriva subito.", Scene: SceneStamp },
  { title: "Torna da te", text: "Se non passa da un po', la tessera lo invita.", Scene: SceneReturn },
] as const;
