import Link from "next/link";
import { Store, UserRound } from "lucide-react";

const TARGETS = {
  login: { cliente: "/tessere", azienda: "/accedi" },
  register: { cliente: "/registrati?tipo=cliente", azienda: "/registrati" },
} as const;

/** Scelta in cima ad accesso e registrazione: cliente o azienda. */
export function AccessSwitch({ mode, active }: { mode: keyof typeof TARGETS; active: "cliente" | "azienda" }) {
  const options = [
    { key: "cliente", icon: UserRound, label: "Sono un cliente" },
    { key: "azienda", icon: Store, label: "Ho un'attività" },
  ] as const;
  return (
    <nav aria-label="Tipo di account" className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1">
      {options.map((option) => (
        <Link
          key={option.key}
          href={TARGETS[mode][option.key]}
          aria-current={option.key === active ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-3 text-center leading-tight font-semibold text-slate-600 hover:text-slate-900 aria-[current=page]:bg-white aria-[current=page]:text-slate-900 aria-[current=page]:shadow-sm min-[400px]:flex-row min-[400px]:gap-2"
        >
          <option.icon className="size-5 shrink-0" />
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
