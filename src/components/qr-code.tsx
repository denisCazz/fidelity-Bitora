import QRCode from "qrcode";

/**
 * QR in SVG calcolato in modo sincrono: funziona sia nel server sia nel browser
 * (anteprima nell'editor), senza HTML iniettato.
 */
export function QrCode({ value, className = "", color = "#000" }: { value: string; className?: string; color?: string }) {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const cells: string[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (qr.modules.get(x, y)) cells.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} shapeRendering="crispEdges" role="img" aria-label="Codice QR">
      <path d={cells.join("")} fill={color} />
    </svg>
  );
}
