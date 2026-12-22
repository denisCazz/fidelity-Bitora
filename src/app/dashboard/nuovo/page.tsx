import type { Metadata } from "next";
import { NewBusinessForm } from "@/components/new-business-form";

export const metadata: Metadata = { title: "Nuovo negozio" };

export default function NewBusinessPage() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Nuovo negozio</h1>
        <p className="mt-1 text-muted">
          Ogni negozio ha la sua tessera, il suo QR e i suoi clienti. Ne sarai titolare e potrai passare da uno all&apos;altro
          dal menu in alto.
        </p>
      </div>
      <NewBusinessForm />
    </div>
  );
}
