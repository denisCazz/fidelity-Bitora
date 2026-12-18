"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

export function LogoutButton({ endpoint = "/api/auth/logout", redirectTo = "/", label = "Esci" }: {
  endpoint?: string;
  redirectTo?: string;
  label?: string;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label={label}
      className="inline-flex shrink-0 items-center gap-1.5 p-1 text-sm text-muted hover:text-slate-900"
      onClick={async () => {
        await fetch(endpoint, { method: "POST" });
        router.push(redirectTo);
        router.refresh();
      }}
    >
      <LogOut className="size-4" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
