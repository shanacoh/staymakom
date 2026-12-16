import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Carte de Tel Aviv affichée dans le panneau latéral : l'appartement choisi en rouge, centré,
// les autres appartements de la sélection en gris pour situer les uns par rapport aux autres.
// Deux appartements du même immeuble partagent une pastille (ex. « 02 · 09 »).
// Un clic sur une pastille grise passe à cet appartement (onSelect).

export type MapAppartement = {
  ref: string;
  lat: number;
  lng: number;
};

const shortRef = (ref: string) => ref.replace(/^TLV-/, "");

type Props = {
  appartements: MapAppartement[];
  selectedRef: string;
  onSelect: (ref: string) => void;
};

export default function AppartementsMap({ appartements, selectedRef, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const selected = appartements.find((a) => a.ref === selectedRef);
    if (!containerRef.current || !selected) return;

    const map = L.map(containerRef.current, { scrollWheelZoom: true, zoomControl: true }).setView(
      [selected.lat, selected.lng],
      15,
    );

    // Fond Esri « World Street Map » : gratuit sans clé, noms de rues en alphabet latin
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

    const isSelected = (group: MapAppartement[]) => group.some((a) => a.ref === selectedRef);
    const labels = groups.map((group) => group.map((a) => shortRef(a.ref)).join(" · "));

    // Pastille : le petit triangle reste sur l'adresse, la bulle peut être décalée de dx pixels
    const makeIcon = (label: string, active: boolean, dx: number) => {
      const color = active ? "#ad1414" : "#8a8a8a";
      const font = active ? "13px" : "11px";
      const padding = active ? "7px 11px" : "5px 8px";
      return L.divIcon({
        className: "",
        html: `<div style="transform:translate(-50%,-100%);display:inline-flex;flex-direction:column;align-items:center;cursor:pointer;">
          <span style="transform:translateX(${dx}px);background:${color};color:#fff;font:600 ${font}/1 Inter,sans-serif;padding:${padding};border-radius:999px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);white-space:nowrap;">${label}</span>
          <span style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid ${color};margin-top:-1px;"></span>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
    };

    const markers = groups.map((group, i) => {
      const active = isSelected(group);
      const marker = L.marker([group[0].lat, group[0].lng], {
        icon: makeIcon(labels[i], active, 0),
        zIndexOffset: active ? 1000 : 0,
      }).addTo(map);
      if (!active) marker.on("click", () => onSelectRef.current(group[0].ref));
      return marker;
    });

    // Écarte horizontalement les bulles grises qui chevauchent une autre (recalculé à chaque zoom)
    const layout = () => {
      const placed: { left: number; right: number; top: number; bottom: number }[] = [];
      const order = markers
        .map((_, i) => i)
        .sort((a, b) => Number(isSelected(groups[b])) - Number(isSelected(groups[a])));
      order.forEach((i) => {
        const pt = map.latLngToContainerPoint(markers[i].getLatLng());
        const active = isSelected(groups[i]);
        const width = (active ? 26 : 20) + labels[i].length * (active ? 8 : 7);
        const top = pt.y - (active ? 40 : 32);
        const bottom = pt.y - 8;
        let dx = 0;
        if (!active) {
          for (const shift of [0, 1, -1, 2, -2, 3, -3]) {
            dx = shift * (width / 2 + 6);
            const left = pt.x + dx - width / 2;
            const right = left + width;
            if (!placed.some((b) => left < b.right && right > b.left && top < b.bottom && bottom > b.top)) break;
          }
        }
        placed.push({ left: pt.x + dx - width / 2, right: pt.x + dx + width / 2, top, bottom });
        markers[i].setIcon(makeIcon(labels[i], active, dx));
      });
    };

    layout();
    map.on("zoomend", layout);

    // Le panneau s'ouvre en glissant : on recale la carte une fois l'animation finie
    const timer = window.setTimeout(() => {
      map.invalidateSize();
      map.setView([selected.lat, selected.lng], 15);
      layout();
    }, 450);

    return () => {
      window.clearTimeout(timer);
      map.remove();
    };
  }, [appartements, selectedRef]);

  return <div ref={containerRef} className="w-full h-full z-0" />;
}
