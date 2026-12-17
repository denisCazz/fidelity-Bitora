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
      className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-slate-900"
      onClick={async () => {
        await fetch(endpoint, { method: "POST" });
        router.push(redirectTo);
        router.refresh();
      }}
    >
      <LogOut className="size-4" />
      {label}
    </button>
  );
}
