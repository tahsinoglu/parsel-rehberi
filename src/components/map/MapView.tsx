"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
type GeoJSONSource = maplibregl.GeoJSONSource;
type MLMap = maplibregl.Map;
type LngLatBoundsLike = maplibregl.LngLatBoundsLike;

if (typeof window !== "undefined") maplibregl.setWorkerUrl("/vendor/maplibre/maplibre-gl-worker.mjs");
import { useEffect, useRef, useState } from "react";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";

export type BoundaryProps = { slug: string; name: string; color: string };
import type { MapConfig } from "@/lib/config";
import type { NeighborProps, ParcelProps } from "@/lib/geojson";
import { BAND_COLOR, buildStyle } from "./basemap";

export type VillagePoint = { slug: string; name: string; lat: number; lon: number; color: string; title?: string };

type Props = {
  config: MapConfig;
  base?: "uydu" | "sade";
  villages?: VillagePoint[];
  /** Köy sınırları (OSM). properties: slug, name, color */
  boundaries?: FeatureCollection<Polygon | MultiPolygon, BoundaryProps>;
  /** Açılışta köy sınırına sığdır */
  fitBoundary?: boolean;
  parcels?: FeatureCollection<Polygon, ParcelProps>;
  neighbors?: FeatureCollection<Polygon, NeighborProps>;
  selectedKey?: string | null;
  selectedVillage?: string | null;
  showNeighbors?: boolean;
  /** Başlangıç görünümü */
  bounds?: [number, number, number, number];
  center?: [number, number];
  zoom?: number;
  interactive?: boolean;
  onSelectParcel?: (key: string) => void;
  onSelectNeighbor?: (key: string) => void;
  onSelectVillage?: (slug: string) => void;
  className?: string;
  /** Seçili öğeye uçarken panel için ayrılacak boşluk */
  padding?: { top: number; bottom: number; left: number; right: number };
};

const EMPTY: FeatureCollection<Polygon> = { type: "FeatureCollection", features: [] };

function bboxOfFeature(coords: number[][][]): [number, number, number, number] {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const r of coords) for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return [a, b, c, d];
}

export function MapView(props: Props) {
  const {
    config, base = "uydu", villages = [], boundaries, fitBoundary = false, parcels, neighbors, selectedKey, selectedVillage, showNeighbors = true,
    bounds, center, zoom, interactive = true, className, padding,
  } = props;
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const cb = useRef(props);
  cb.current = props;
  const villageMarkers = useRef<Map<string, maplibregl.Marker>>(new Map());
  const labelMarkers = useRef<maplibregl.Marker[]>([]);

  // Haritayı bir kez kur
  useEffect(() => {
    if (!el.current) return;
    const map = new maplibregl.Map({
      container: el.current,
      style: buildStyle(config),
      bounds: bounds as LngLatBoundsLike | undefined,
      center: bounds ? undefined : center,
      zoom: bounds ? undefined : zoom ?? 12,
      fitBoundsOptions: { padding: 30 },
      interactive,
      attributionControl: { compact: true },
      maxZoom: 19,
      dragRotate: false,
      pitchWithRotate: false,
      cooperativeGestures: false,
    });
    mapRef.current = map;
    if (interactive) {
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      map.touchZoomRotate.disableRotation();
    }

    // Katmanlar stil yüklendikten sonra eklenir
    map.on("load", () => {
      map.addSource("boundaries", { type: "geojson", data: EMPTY, promoteId: "slug" });
      map.addLayer({
        id: "b-fill", type: "fill", source: "boundaries",
        paint: {
          "fill-color": ["get", "color"],
          "fill-opacity": ["interpolate", ["linear"], ["zoom"], 10, ["case", ["boolean", ["feature-state", "sel"], false], 0.18, ["boolean", ["feature-state", "hover"], false], 0.42, 0.3], 14, ["case", ["boolean", ["feature-state", "hover"], false], 0.12, 0.04]],
        },
      });
      map.addLayer({
        id: "b-line", type: "line", source: "boundaries",
        paint: {
          "line-color": ["case", ["boolean", ["feature-state", "sel"], false], "#ffffff", ["get", "color"]],
          "line-width": ["case", ["boolean", ["feature-state", "sel"], false], 3, 1.2],
          "line-opacity": 0.9,
        },
      });
      let hoverB: string | number | null = null;
      map.on("mousemove", "b-fill", (e) => {
        if (map.queryRenderedFeatures(e.point, { layers: ["p-fill", "nb-fill"] }).length) return;
        const f = e.features?.[0];
        if (!f) return;
        if (cb.current.onSelectVillage) map.getCanvas().style.cursor = "pointer";
        if (hoverB != null) map.setFeatureState({ source: "boundaries", id: hoverB }, { hover: false });
        hoverB = f.id ?? null;
        if (hoverB != null) map.setFeatureState({ source: "boundaries", id: hoverB }, { hover: true });
      });
      map.on("mouseleave", "b-fill", () => {
        map.getCanvas().style.cursor = "";
        if (hoverB != null) map.setFeatureState({ source: "boundaries", id: hoverB }, { hover: false });
        hoverB = null;
      });
      map.addSource("neighbors", { type: "geojson", data: EMPTY });
      map.addSource("parcels", { type: "geojson", data: EMPTY, promoteId: "key" });
      map.addSource("selected", { type: "geojson", data: EMPTY });

      map.addLayer({ id: "nb-fill", type: "fill", source: "neighbors", paint: { "fill-color": "#ffffff", "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.22, 0.04] } });
      map.addLayer({ id: "nb-line", type: "line", source: "neighbors", paint: { "line-color": "#ffffff", "line-width": 1.2, "line-opacity": 0.85 } });

      map.addLayer({
        id: "p-fill", type: "fill", source: "parcels",
        paint: {
          "fill-color": ["match", ["get", "band"], "ucuz", BAND_COLOR.ucuz, "ortalama", BAND_COLOR.ortalama, "pahali", BAND_COLOR.pahali, BAND_COLOR.yok],
          "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.7, 0.48],
          "fill-opacity-transition": { duration: 200 },
        },
      });
      map.addLayer({
        id: "p-line", type: "line", source: "parcels", filter: ["!", ["get", "hisseli"]],
        paint: { "line-color": ["match", ["get", "band"], "ucuz", BAND_COLOR.ucuz, "ortalama", BAND_COLOR.ortalama, "pahali", BAND_COLOR.pahali, BAND_COLOR.yok], "line-width": 2 },
      });
      map.addLayer({
        id: "p-line-hisseli", type: "line", source: "parcels", filter: ["get", "hisseli"],
        paint: { "line-color": "#ffffff", "line-width": 2.2, "line-dasharray": [2, 1.5] },
      });
      // Seçili parsel: kalın kırmızı çizgi (beyaz hale ile uydu üzerinde okunur)
      map.addLayer({ id: "sel-halo", type: "line", source: "selected", paint: { "line-color": "#ffffff", "line-width": 8, "line-opacity": 0.75, "line-blur": 1 } });
      map.addLayer({ id: "sel-line", type: "line", source: "selected", paint: { "line-color": "#e5484d", "line-width": 4.5 } });

      // Etkileşim
      let hoverP: string | number | null = null;
      let hoverN: string | number | null = null;
      const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 10, maxWidth: "260px" });
      map.on("mousemove", "p-fill", (e) => {
        const f = e.features?.[0];
        if (!f) return;
        map.getCanvas().style.cursor = "pointer";
        if (hoverP != null) map.setFeatureState({ source: "parcels", id: hoverP }, { hover: false });
        hoverP = f.id ?? null;
        if (hoverP != null) map.setFeatureState({ source: "parcels", id: hoverP }, { hover: true });
        const p = f.properties as ParcelProps;
        popup.setLngLat(e.lngLat).setHTML(`<b>${p.label}</b> · ${p.bandLabel}<br><span style="color:#5d6d64">${p.ada}/${p.parsel} · ${Number(p.area).toLocaleString("tr-TR")} m²${p.hisseli ? " · Hisseli" : ""}</span>`).addTo(map);
      });
      map.on("mouseleave", "p-fill", () => {
        map.getCanvas().style.cursor = "";
        if (hoverP != null) map.setFeatureState({ source: "parcels", id: hoverP }, { hover: false });
        hoverP = null;
        popup.remove();
      });
      map.on("mousemove", "nb-fill", (e) => {
        if (map.queryRenderedFeatures(e.point, { layers: ["p-fill"] }).length) return;
        const f = e.features?.[0];
        if (!f) return;
        map.getCanvas().style.cursor = "pointer";
        if (hoverN != null) map.setFeatureState({ source: "neighbors", id: hoverN }, { hover: false });
        hoverN = f.id ?? null;
        if (hoverN != null) map.setFeatureState({ source: "neighbors", id: hoverN }, { hover: true });
        const p = f.properties as NeighborProps;
        popup.setLngLat(e.lngLat).setHTML(`<b>${p.ada}/${p.parsel}</b> · ${p.nitelik} · ${Number(p.area).toLocaleString("tr-TR")} m²`).addTo(map);
      });
      map.on("mouseleave", "nb-fill", () => {
        map.getCanvas().style.cursor = "";
        if (hoverN != null) map.setFeatureState({ source: "neighbors", id: hoverN }, { hover: false });
        hoverN = null;
        popup.remove();
      });
      map.on("click", (e) => {
        const hit = map.queryRenderedFeatures(e.point, { layers: ["p-fill"] })[0];
        if (hit) return cb.current.onSelectParcel?.((hit.properties as ParcelProps).key);
        const nb = map.queryRenderedFeatures(e.point, { layers: ["nb-fill"] })[0];
        if (nb) return cb.current.onSelectNeighbor?.((nb.properties as NeighborProps).key);
        const b = map.queryRenderedFeatures(e.point, { layers: ["b-fill"] })[0];
        if (b) cb.current.onSelectVillage?.((b.properties as BoundaryProps).slug);
      });
      setReady(true);
    });

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Altlık değişimi
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setLayoutProperty("sat", "visibility", base === "uydu" ? "visible" : "none");
    map.setLayoutProperty("street", "visibility", base === "sade" ? "visible" : "none");
    map.setPaintProperty("nb-line", "line-color", base === "uydu" ? "#ffffff" : "#16231c");
    map.setPaintProperty("nb-line", "line-opacity", base === "uydu" ? 0.85 : 0.45);
  }, [base, ready]);

  // Parseller
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("parcels") as GeoJSONSource).setData(parcels ?? EMPTY);
    // m² fiyat etiketleri (zoom ≥ 15) — HTML ile, metinli (renk tek başına anlam taşımasın)
    labelMarkers.current.forEach((m) => m.remove());
    labelMarkers.current = [];
    for (const f of parcels?.features ?? []) {
      const [a, b, c, d] = bboxOfFeature(f.geometry.coordinates);
      const div = document.createElement("div");
      div.className = "map-label";
      div.innerHTML = `${f.properties.label}<small>${f.properties.bandLabel.toLocaleLowerCase("tr-TR")}</small>`;
      labelMarkers.current.push(new maplibregl.Marker({ element: div }).setLngLat([(a + c) / 2, (b + d) / 2]));
    }
    const sync = () => {
      const show = map.getZoom() >= 15;
      for (const m of labelMarkers.current) {
        const on = !!(m as unknown as { _map?: unknown })._map;
        if (show && !on) m.addTo(map);
        if (!show && on) m.remove();
      }
    };
    sync();
    map.on("zoomend", sync);
    return () => { map.off("zoomend", sync); };
  }, [parcels, ready]);

  // Komşular
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("neighbors") as GeoJSONSource).setData(neighbors ?? EMPTY);
    map.setLayoutProperty("nb-fill", "visibility", showNeighbors ? "visible" : "none");
    map.setLayoutProperty("nb-line", "visibility", showNeighbors ? "visible" : "none");
  }, [neighbors, showNeighbors, ready]);

  // Köy sınırları
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("boundaries") as GeoJSONSource).setData((boundaries ?? EMPTY) as FeatureCollection);
    if (fitBoundary && boundaries?.features.length) {
      const coords = boundaries.features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)).flat();
      map.fitBounds(bboxOfFeature(coords), { padding: 30, duration: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundaries, ready]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !boundaries) return;
    for (const f of boundaries.features) map.setFeatureState({ source: "boundaries", id: f.properties.slug }, { sel: f.properties.slug === selectedVillage });
  }, [boundaries, selectedVillage, ready]);

  // Köy noktaları (HTML; düşük zoom'da)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    villageMarkers.current.forEach((m) => m.remove());
    villageMarkers.current.clear();
    for (const v of villages) {
      const div = document.createElement("button");
      div.type = "button";
      div.className = "village-label";
      div.setAttribute("aria-label", `${v.name}${v.title ? ", " + v.title : ""}`);
      div.innerHTML = `<span class="vdot" style="background:${v.color}"></span><span class="vname">${v.name}${v.title ? ` · ${v.title}` : ""}</span>`;
      div.addEventListener("click", (e) => { e.stopPropagation(); cb.current.onSelectVillage?.(v.slug); });
      const m = new maplibregl.Marker({ element: div, anchor: "top" }).setLngLat([v.lon, v.lat]).addTo(map);
      villageMarkers.current.set(v.slug, m);
    }
    const sync = () => {
      const z = map.getZoom();
      villageMarkers.current.forEach((m, slug) => {
        const e = m.getElement();
        const sel = slug === cb.current.selectedVillage;
        e.style.opacity = z < 13.2 || (sel && z < 14) ? "1" : "0";
        e.style.pointerEvents = z < 13.2 ? "auto" : "none";
        e.style.transition = "opacity .35s";
        e.classList.toggle("on", sel);
        const name = e.querySelector(".vname") as HTMLElement;
        name.style.display = z >= 10.6 || sel ? "" : "none";
      });
    };
    sync();
    map.on("zoom", sync);
    return () => { map.off("zoom", sync); };
  }, [villages, ready, selectedVillage]);

  // Seçili parsel: kırmızı sınır + yumuşak uçuş
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource("selected") as GeoJSONSource;
    const all = [...(cb.current.parcels?.features ?? []), ...(cb.current.neighbors?.features ?? [])] as FeatureCollection<Polygon>["features"];
    const f = selectedKey ? all.find((x) => (x.properties as { key: string }).key === selectedKey) : null;
    src.setData(f ? { type: "FeatureCollection", features: [f] } : EMPTY);
    if (f) {
      const [a, b, c, d] = bboxOfFeature(f.geometry.coordinates);
      map.fitBounds([a, b, c, d], { padding: padding ?? 80, maxZoom: 17.2, duration: 1400, essential: true, curve: 1.5 } as maplibregl.FitBoundsOptions);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey, ready]);

  // Seçili köye uç (parsel seçili değilken)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || selectedKey || !selectedVillage) return;
    const v = cb.current.villages?.find((x) => x.slug === selectedVillage);
    const vp = cb.current.parcels?.features.filter((x) => x.properties.village === selectedVillage) ?? [];
    if (vp.length) {
      let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
      for (const f of vp) { const [x1, y1, x2, y2] = bboxOfFeature(f.geometry.coordinates); a = Math.min(a, x1); b = Math.min(b, y1); c = Math.max(c, x2); d = Math.max(d, y2); }
      map.fitBounds([a, b, c, d], { padding: padding ?? 60, maxZoom: 15.5, duration: 1500, essential: true } as maplibregl.FitBoundsOptions);
    } else if (cb.current.boundaries?.features.some((f) => f.properties.slug === selectedVillage)) {
      const f = cb.current.boundaries.features.find((x) => x.properties.slug === selectedVillage)!;
      const rings = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).flat();
      map.fitBounds(bboxOfFeature(rings), { padding: padding ?? 60, maxZoom: 15, duration: 1500, essential: true } as maplibregl.FitBoundsOptions);
    } else if (v) {
      map.flyTo({ center: [v.lon, v.lat], zoom: 13.4, duration: 1500, essential: true, padding });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVillage, selectedKey, ready]);

  return (
    <div className={className ?? "w-full h-full"}>
      <div ref={el} className="w-full h-full" />
    </div>
  );
}
