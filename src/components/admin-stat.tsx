export function AdminStat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="panel">
      <p className="text-sm leading-tight text-muted">{label}</p>
      <p className="mt-1 text-3xl font-medium tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function BillingBadge({ label, tone }: { label: string; tone: "ok" | "warn" | "bad" }) {
  const cls = { ok: "bg-emerald-50 text-emerald-800", warn: "bg-amber-50 text-amber-800", bad: "bg-red-50 text-red-700" }[tone];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs whitespace-nowrap ${cls}`}>{label}</span>;
}
