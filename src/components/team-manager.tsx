"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2, UserPlus } from "lucide-react";

type Member = { userId: string; name: string; email: string; role: "owner" | "staff"; isMe: boolean };
type Invite = { id: string; email: string; role: "owner" | "staff"; expiresAt: string };

const ROLE_LABEL = { owner: "Titolare", staff: "Cassa" } as const;

export function TeamManager({ members, invites }: { members: Member[]; invites: Invite[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"owner" | "staff">("staff");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string; url?: string } | null>(null);

  async function call(method: string, body: unknown) {
    setBusy(true);
    setNotice(null);
    const res = await fetch("/api/dashboard/members", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; status?: string; url?: string; emailed?: boolean };
    setBusy(false);
    if (!res.ok) {
      setNotice({ kind: "error", text: data.error ?? "Operazione non riuscita" });
      return null;
    }
    router.refresh();
    return data;
  }

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    const data = await call("POST", { email, role });
    if (!data) return;
    setEmail("");
    if (data.status === "added") setNotice({ kind: "ok", text: "Aggiunto: aveva già un account e ora vede questo negozio." });
    else if (data.url) setNotice({ kind: "ok", text: "Invito creato. L'email non è configurata: manda tu questo link.", url: data.url });
    else setNotice({ kind: "ok", text: "Invito inviato via email." });
  }

  return (
    <div className="space-y-6">
      <section className="panel">
        <h2 className="text-xl font-semibold">Persone</h2>
        <ul className="mt-3 divide-y divide-line">
          {members.map((member) => (
            <li key={member.userId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">
                  {member.name}
                  {member.isMe ? <span className="text-muted"> (tu)</span> : null}
                </p>
                <p className="text-sm text-muted">{member.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-sm"
                  value={member.role}
                  disabled={busy}
                  onChange={(e) => call("PATCH", { userId: member.userId, role: e.target.value })}
                >
                  <option value="owner">{ROLE_LABEL.owner}</option>
                  <option value="staff">{ROLE_LABEL.staff}</option>
                </select>
                {!member.isMe ? (
                  <button
                    type="button"
                    aria-label="Rimuovi"
                    disabled={busy}
                    className="p-2 text-muted hover:text-red-600"
                    onClick={() => confirm(`Rimuovere ${member.name} dal negozio?`) && call("DELETE", { userId: member.userId })}
                  >
                    <Trash2 className="size-4" />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
          {invites.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{item.email}</p>
                <p className="text-sm text-muted">
                  Invito in attesa · {ROLE_LABEL[item.role]} · scade il {new Date(item.expiresAt).toLocaleDateString("it-IT")}
                </p>
              </div>
              <button type="button" disabled={busy} className="text-sm text-muted hover:text-red-600" onClick={() => call("DELETE", { inviteId: item.id })}>
                Annulla
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2 className="text-xl font-semibold">Aggiungi una persona</h2>
        <p className="mt-1 text-sm text-muted">
          <strong>Titolare</strong>: configura la tessera, il QR, i messaggi e lo staff. <strong>Cassa</strong>: vede i clienti, dà
          timbri e premi.
        </p>
        <form onSubmit={invite} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@esempio.it" className="input" />
          <select className="input sm:w-40" value={role} onChange={(e) => setRole(e.target.value as "owner" | "staff")}>
            <option value="staff">{ROLE_LABEL.staff}</option>
            <option value="owner">{ROLE_LABEL.owner}</option>
          </select>
          <button type="submit" disabled={busy} className="btn btn-primary shrink-0">
            <UserPlus className="size-4" />
            Invita
          </button>
        </form>
        {notice ? (
          <div className={`mt-3 rounded-xl px-4 py-3 text-sm ${notice.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
            {notice.text}
            {notice.url ? <p className="mt-1 font-mono text-xs break-all">{notice.url}</p> : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
