import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-3xl font-bold tracking-tight">Pagina non trovata</h1>
      <p className="mt-2 text-muted">Il link potrebbe essere sbagliato o la tessera non più attiva.</p>
      <Link href="/" className="btn btn-primary mt-6">
        Torna alla home
      </Link>
    </main>
  );
}
