export type CategoryKey = "tarla" | "bag-bahce" | "arsa" | "arazi";
export type Tapu = "mustakil" | "hisseli" | null;

export type Village = {
  slug: string;
  name: string; // görünen ad
  district: string; // "kandira"
  emlakjetNames: string[];
  tkgmName: string | null;
  tkgmId: number | null;
  lat: number;
  lon: number;
  /** true: konum yaklaşık (TKGM/OSM'den henüz alınmadı) */
  approx: boolean;
};

export type ListingEventType = "yeni" | "fiyat_dustu" | "fiyat_artti" | "ilandan_kalkti" | "yeniden_ilana_cikti";

export type ListingEvent = { type: ListingEventType; at: string; oldPrice?: number; newPrice?: number };

export type Listing = {
  id: string; // "ej-18799321"
  source: "emlakjet" | "kullanici";
  sourceId: string;
  url: string;
  title: string;
  village: string; // köy slug
  category: CategoryKey;
  areaM2: number;
  priceTry: number;
  listingDate: string; // yyyy-mm-dd (ilandaki tarih)
  tapu: Tapu;
  imar: string | null;
  ada: string | null;
  parsel: string | null;
  parcelKey: string | null; // "{mahalleId}-{ada}-{parsel}"
  firstSeen: string;
  lastSeen: string;
  active: boolean;
  missCount?: number; // art arda görülmediği tarama sayısı
  flags: string[];
  /** İlan kartındaki altyapı/konum özellikleri (ör. "Parselli", "Elektrik Hattı") */
  features?: string[];
  /** İlan kartı etiketleri (ör. "TAKASLI", "YOLA YAKIN") */
  labels?: string[];
  kimden?: "emlakci" | "sahibi" | null;
  history: { at: string; price: number }[];
  events: ListingEvent[];
  detailFetchedAt?: string | null;
  ornek?: boolean;
};

export type Parcel = {
  key: string;
  mahalleId: number;
  village: string;
  ada: string;
  parsel: string;
  areaM2: number;
  nitelik: string | null;
  mevkii: string | null;
  pafta: string | null;
  /** [lon, lat] halkaları (GeoJSON Polygon coordinates) */
  coordinates: number[][][];
  vertexCount: number;
  neighbors: string[];
  fetchedAt: string;
  ornek?: boolean;
};

export type VillageStatRow = {
  village: string;
  category: CategoryKey;
  period: string; // yyyy-mm
  activeCount: number;
  median: number | null;
  p25: number | null;
  p75: number | null;
  avgDaysOnMarket: number | null;
  stockChangePct: number | null;
};

export type DataMeta = {
  mode: "ornek" | "canli";
  lastScan: string;
  scans: string[];
  district: string;
  note?: string;
};
