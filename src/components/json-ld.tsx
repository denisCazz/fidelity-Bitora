/** Dati strutturati schema.org (JSON-LD) per motori di ricerca e assistenti AI. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Il contenuto è generato dal server da dati nostri; "<" escapato per sicurezza.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
