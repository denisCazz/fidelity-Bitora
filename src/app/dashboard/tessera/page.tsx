import type { Metadata } from "next";
import { CardEditor } from "@/components/card-editor";
import { LegalForm } from "@/components/legal-form";
import { isLegalComplete } from "@/lib/legal";
import { publicCardUrl } from "@/lib/business";
import { appUrl } from "@/lib/config";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Configura la tessera" };
export const dynamic = "force-dynamic";

export default async function CardDesignPage() {
  const { business } = await requireStaff({ owner: true });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">La tua tessera</h1>
        <p className="mt-1 text-muted">Personalizza grafica, regole e campi. A destra vedi l&apos;anteprima in tempo reale.</p>
      </div>
      <CardEditor
        businessId={business.id}
        initialName={business.name}
        initialDesign={business.design}
        initialHasLogo={business.hasLogo}
        published={business.status === "published"}
        publicUrl={publicCardUrl(appUrl(), business.slug)}
        legalComplete={isLegalComplete(business.legal)}
      />
      <LegalForm initial={business.legal ?? null} slug={business.slug} />
    </div>
  );
}
