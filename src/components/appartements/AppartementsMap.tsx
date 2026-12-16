import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Petite carte de Tel Aviv : une pastille rouge par appartement (numéro de la référence).
// Deux appartements à la même adresse partagent une seule pastille (ex. « 02 · 09 »).
// Un clic ouvre une bulle avec le nom, le prix et un lien qui descend jusqu'à la carte de l'appartement.

export type MapAppartement = {
  ref: string;
  nom: string;
  prix?: string;
  lat: number;
  lng: number;
};

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

const shortRef = (ref: string) => ref.replace(/^TLV-/, "");

export function appartementAnchor(ref: string) {
  return `appart-${ref}`;
}

export default function AppartementsMap({ appartements }: { appartements: MapAppartement[] }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || appartements.length === 0) return;

    const map = L.map(containerRef.current, { scrollWheelZoom: false, zoomControl: true, zoomSnap: 0.25 });

    // Fond Esri « World Street Map » : gratuit sans clé, noms de rues en alphabet latin
    // (le fond OpenStreetMap affiche les noms en hébreu).
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Tiles &copy; Esri",
      maxZoom: 19,
    }).addTo(map);

    // Regroupe les appartements à moins de 40 m les uns des autres (même immeuble)
    const groups: MapAppartement[][] = [];
    appartements.forEach((a) => {
      const near = groups.find((g) => L.latLng(g[0].lat, g[0].lng).distanceTo([a.lat, a.lng]) < 40);
      if (near) near.push(a);
      else groups.push([a]);
    });

    const labels = groups.map((group) => group.map((a) => shortRef(a.ref)).join(" · "));

    // Pastille : le petit triangle reste sur l'adresse, la bulle peut être décalée de dx pixels
    const makeIcon = (label: string, dx: number) =>
      L.divIcon({
        className: "",
        html: `<div style="transform:translate(-50%,-100%);display:inline-flex;flex-direction:column;align-items:center;">
          <span style="transform:translateX(${dx}px);background:#ad1414;color:#fff;font:600 12px/1 Inter,sans-serif;padding:6px 9px;border-radius:999px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);white-space:nowrap;">${label}</span>
          <span style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid #ad1414;margin-top:-1px;"></span>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        popupAnchor: [0, -34],
      });

    const markers = groups.map((group, i) => {
      const popup = group
        .map(
          (a) => `<div style="font-family:Inter,sans-serif;margin:2px 0 8px;">
            <div style="font-size:10px;font-weight:600;letter-spacing:.08em;color:#ad1414;">RÉF. ${escapeHtml(a.ref)}</div>
            <div style="font-size:13px;font-weight:700;color:#1A1814;margin:2px 0;">${escapeHtml(a.nom)}</div>
            ${a.prix ? `<div style="font-size:12px;color:#555;margin-bottom:4px;">${escapeHtml(a.prix)}</div>` : ""}
            <a href="#${appartementAnchor(a.ref)}" style="font-size:12px;font-weight:600;color:#ad1414;">Voir les photos ↓</a>
          </div>`,
        )
        .join("");
      return L.marker([group[0].lat, group[0].lng], { icon: makeIcon(labels[i], 0) }).bindPopup(popup).addTo(map);
    });

    // Écarte horizontalement les bulles qui se chevauchent (recalculé à chaque zoom)
    const layout = () => {
      const placed: { left: number; right: number; top: number; bottom: number }[] = [];
      markers.forEach((marker, i) => {
        const pt = map.latLngToContainerPoint(marker.getLatLng());
        const width = 22 + labels[i].length * 7.5;
        const top = pt.y - 36;
        const bottom = pt.y - 8;
        let dx = 0;
        for (const shift of [0, 1, -1, 2, -2, 3, -3]) {
          dx = shift * (width / 2 + 6);
          const left = pt.x + dx - width / 2;
          const right = left + width;
          if (!placed.some((b) => left < b.right && right > b.left && top < b.bottom && bottom > b.top)) break;
        }
        placed.push({ left: pt.x + dx - width / 2, right: pt.x + dx + width / 2, top, bottom });
        marker.setIcon(makeIcon(labels[i], dx));
      });
    };

    map.fitBounds(L.featureGroup(markers).getBounds(), { padding: [36, 36] });
    layout();
    map.on("zoomend", layout);

    return () => {
      map.remove();
    };
  }, [appartements]);

  return <div ref={containerRef} className="w-full h-[380px] md:h-[480px] rounded-[14px] overflow-hidden border border-border/40 z-0" />;
}
