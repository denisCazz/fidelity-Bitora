import type { Metadata } from "next";
import { LegalFooter } from "@/components/legal-footer";
import { NewPasswordForm } from "@/components/password-forms";
import { PublicHeader } from "@/components/public-header";

export const metadata: Metadata = { title: "Nuova password", robots: { index: false }, referrer: "no-referrer" };

export default function NewPasswordPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-md space-y-6 px-4 py-10 sm:py-14">
        <div>
          <h1 className="title-section">Scegli una nuova password</h1>
          <p className="mt-2 text-muted">Appena salvata entri nel pannello. Gli altri dispositivi collegati dovranno accedere di nuovo.</p>
        </div>
        <NewPasswordForm />
      </main>
      <LegalFooter />
    </>
  );
}
