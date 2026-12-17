import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { SiteHeader } from "@/components/site-header";
import { currentBusinessId } from "@/lib/auth";

export const metadata: Metadata = { title: "Accedi" };

export default async function LoginPage({ searchParams }: PageProps<"/accedi">) {
  const { from } = await searchParams;
  const target = typeof from === "string" && from.startsWith("/dashboard") ? from : "/dashboard";
  if (await currentBusinessId()) redirect(target);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-14">
        <h1 className="mb-6 text-3xl font-medium">Accedi al pannello</h1>
        <AuthForm mode="login" redirectTo={target} />
      </main>
    </>
  );
}
