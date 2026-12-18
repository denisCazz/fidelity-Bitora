/**
 * Video dimostrativo: scene realizzate con Higgsfield e registrazioni reali dell'app
 * (esempio: Sartoria Kristina, Carmagnola).
 */
export function DemoVideo({ title = "Guarda come funziona", text }: { title?: string; text?: string }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-2xl font-medium sm:text-3xl">{title}</h2>
        <p className="mt-1 text-muted">
          {text ?? "35 secondi: il cliente inquadra il QR, riceve la tessera, in cassa si dà il timbro."}
        </p>
      </div>
      <div className="overflow-hidden rounded-3xl bg-brand shadow-xl ring-1 ring-black/5">
        <video
          className="aspect-video w-full"
          controls
          muted
          playsInline
          preload="metadata"
          poster="/demo/fidelity-demo-poster.jpg"
        >
          <source src="/demo/fidelity-demo.mp4" type="video/mp4" />
        </video>
      </div>
    </section>
  );
}
