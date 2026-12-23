import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/password-forms";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";

export const metadata: Metadata = { title: "Password dimenticata", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-md space-y-6 px-4 py-10 sm:py-14">
        <div>
          <h1 className="title-section">Password dimenticata</h1>
          <p className="mt-2 text-muted">Scrivi l&apos;email con cui entri nel pannello: ti mandiamo un link per sceglierne una nuova.</p>
        </div>
        <ForgotPasswordForm />
      </main>
      <LegalFooter />
    </>
  );
}
