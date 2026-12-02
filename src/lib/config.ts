/** Ortam değişkenlerinden okunan ayarlar. Ayrıntı: .env.example */

const env = (k: string) => process.env[k]?.trim() || undefined;

export type SatelliteProvider = "maptiler" | "mapbox" | "esri";

export const siteConfig = {
  name: "Parsel Rehberi",
  url: env("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000",
  whatsappChannel: env("NEXT_PUBLIC_WHATSAPP_CHANNEL_URL") ?? null,
  contactEmail: env("NEXT_PUBLIC_CONTACT_EMAIL") ?? null,
  sponsorsEnabled: env("SPONSORS_ENABLED") === "true",
};

/**
 * Parsel çizgileri herkese açık gösterilsin mi?
 * TKGM izni alınmadan yayında `false` kalmalı. Ayarlanmamışsa: geliştirmede açık, üretimde kapalı.
 */
export const PUBLIC_PARCEL_GEOMETRY =
  process.env.NEXT_PUBLIC_PARCEL_GEOMETRY != null
    ? process.env.NEXT_PUBLIC_PARCEL_GEOMETRY === "true"
    : process.env.NODE_ENV !== "production";

export function mapConfig() {
  const provider = (env("NEXT_PUBLIC_MAP_SATELLITE_PROVIDER") ?? env("MAP_SATELLITE_PROVIDER") ?? "esri") as SatelliteProvider;
  return {
    provider,
    maptilerKey: env("NEXT_PUBLIC_MAPTILER_KEY") ?? null,
    mapboxToken: env("NEXT_PUBLIC_MAPBOX_TOKEN") ?? null,
    parcelGeometry: PUBLIC_PARCEL_GEOMETRY,
  };
}
export type MapConfig = ReturnType<typeof mapConfig>;

export function tkgmParcelUrl(mahalleId: number, ada: string, parsel: string) {
  // TKGM Parsel Sorgu uygulamasında doğrudan parsel açma
  return `https://parselsorgu.tkgm.gov.tr/#ara/idari/${mahalleId}/${ada}/${parsel}/1`;
}

export function googleSatUrl(lat: number, lon: number) {
  return `https://www.google.com/maps/@?api=1&map_action=map&center=${lat.toFixed(6)},${lon.toFixed(6)}&zoom=17&basemap=satellite`;
}
