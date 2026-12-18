"use client";

import { useRouter } from "next/navigation";

type Item = { businessId: string; name: string; role: "owner" | "staff" };

/** Cambia il negozio su cui si lavora o ne crea uno nuovo. */
export function BusinessSwitcher({ items, activeId }: { items: Item[]; activeId: string }) {
  const router = useRouter();
  return (
    <select
      aria-label="Negozio"
      value={activeId}
      className="min-w-0 max-w-[11rem] truncate rounded-full border border-line bg-white px-3 py-1.5 text-sm sm:max-w-xs"
      onChange={async (event) => {
        const value = event.target.value;
        if (value === "__new") {
          router.push("/dashboard/nuovo");
          return;
        }
        await fetch("/api/dashboard/switch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ businessId: value }),
        });
        router.push("/dashboard");
        router.refresh();
      }}
    >
      {items.map((item) => (
        <option key={item.businessId} value={item.businessId}>
          {item.name}
          {item.role === "staff" ? " (staff)" : ""}
        </option>
      ))}
      <option value="__new">+ Nuovo negozio…</option>
    </select>
  );
}
