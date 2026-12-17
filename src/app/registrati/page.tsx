import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { SiteHeader } from "@/components/site-header";
import { issueFormToken, turnstileSiteKey } from "@/lib/anti-spam";
import { currentBusinessId } from "@/lib/auth";

export const metadata: Metadata = { title: "Crea la tua tessera" };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  if (await currentBusinessId()) redirect("/dashboard");
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-14">
        <h1 className="text-3xl font-medium">Crea la tessera della tua attività</h1>
        <p className="mt-2 mb-6 text-muted">Dopo la registrazione configuri grafica e regole, poi stampi il QR.</p>
        <AuthForm mode="register" formToken={issueFormToken()} captchaSiteKey={turnstileSiteKey()} />
      </main>
    </>
  );
}
