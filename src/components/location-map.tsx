"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Props = { latitude: number; longitude: number; onMove: (latitude: number, longitude: number) => void };

const PIN = L.divIcon({
  className: "",
  iconSize: [32, 40],
  iconAnchor: [16, 40],
  html: `<svg viewBox="0 0 32 40" width="32" height="40" aria-hidden="true"><path d="M16 0a16 16 0 0 0-16 16c0 11 16 24 16 24s16-13 16-24A16 16 0 0 0 16 0Z" fill="#0369a1"/><circle cx="16" cy="16" r="6" fill="#fff"/></svg>`,
});

/** Mappa OpenStreetMap con un segnaposto da trascinare (o da spostare toccando la mappa). */
export default function LocationMap({ latitude, longitude, onMove }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const view = useRef<{ map: L.Map; marker: L.Marker } | null>(null);
  const move = useRef(onMove);

  useEffect(() => {
    move.current = onMove;
  }, [onMove]);

  useEffect(() => {
    if (!container.current) return;
    const map = L.map(container.current, { scrollWheelZoom: false }).setView([0, 0], 17);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const marker = L.marker([0, 0], { icon: PIN, draggable: true, title: "Posizione del negozio" }).addTo(map);
    const report = (point: L.LatLng) => {
      const { lat, lng } = point.wrap();
      move.current(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
    };
    marker.on("dragend", () => report(marker.getLatLng()));
    map.on("click", (event) => report(event.latlng));
    view.current = { map, marker };
    return () => {
      map.remove();
      view.current = null;
    };
  }, []);

  useEffect(() => {
    view.current?.marker.setLatLng([latitude, longitude]);
    view.current?.map.panTo([latitude, longitude]);
  }, [latitude, longitude]);

  // z-0: i livelli interni di Leaflet non coprono menu e barre del pannello.
  return <div ref={container} role="application" aria-label="Mappa della posizione del negozio" className="relative z-0 h-72 w-full overflow-hidden rounded-xl border border-line" />;
}
