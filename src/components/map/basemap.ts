import type { StyleSpecification } from "maplibre-gl";
import type { MapConfig } from "@/lib/config";

/** Uydu + sade altlık. Sağlayıcı ortam değişkeniyle seçilir (bkz. DECISIONS.md, ticari kullanım). */
export function buildStyle(cfg: MapConfig): StyleSpecification {
  let sat: { tiles: string[]; attribution: string; tileSize: number; maxzoom: number };
  let street: { tiles: string[]; attribution: string; tileSize: number; maxzoom: number };
  const osm = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları';

  if (cfg.provider === "maptiler" && cfg.maptilerKey) {
    sat = {
      tiles: [`https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${cfg.maptilerKey}`],
      attribution: '© <a href="https://www.maptiler.com/copyright/">MapTiler</a> ' + osm,
      tileSize: 256, maxzoom: 20,
    };
    street = {
      tiles: [`https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=${cfg.maptilerKey}`],
      attribution: '© <a href="https://www.maptiler.com/copyright/">MapTiler</a> ' + osm,
      tileSize: 256, maxzoom: 20,
    };
  } else if (cfg.provider === "mapbox" && cfg.mapboxToken) {
    sat = {
      tiles: [`https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/tiles/256/{z}/{x}/{y}?access_token=${cfg.mapboxToken}`],
      attribution: '© <a href="https://www.mapbox.com/about/maps/">Mapbox</a> ' + osm,
      tileSize: 256, maxzoom: 20,
    };
    street = {
      tiles: [`https://api.mapbox.com/styles/v1/mapbox/outdoors-v12/tiles/256/{z}/{x}/{y}?access_token=${cfg.mapboxToken}`],
      attribution: '© <a href="https://www.mapbox.com/about/maps/">Mapbox</a> ' + osm,
      tileSize: 256, maxzoom: 20,
    };
  } else {
    // Esri World Imagery: yalnızca geliştirme için
    sat = {
      tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
      attribution: "Uydu: Esri, Maxar, Earthstar Geographics (yalnızca geliştirme)",
      tileSize: 256, maxzoom: 19,
    };
    street = { tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], attribution: osm, tileSize: 256, maxzoom: 19 };
  }

  return {
    version: 8,
    sources: {
      sat: { type: "raster", ...sat },
      street: { type: "raster", ...street },
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#1d2a22" } },
      { id: "sat", type: "raster", source: "sat", paint: { "raster-fade-duration": 250 } },
      { id: "street", type: "raster", source: "street", layout: { visibility: "none" }, paint: { "raster-fade-duration": 250 } },
    ],
  };
}

export const BAND_COLOR: Record<string, string> = { ucuz: "#3fbf6b", ortalama: "#f0a030", pahali: "#e5484d", yok: "#9aa6a0" };
