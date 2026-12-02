import Link from "next/link";
import type { ListingView } from "@/lib/data";
import { durationTr, m2, ppm2, tlShort } from "@/lib/format";
import { BandBadge, DropBadge, HisseliBadge } from "./Badges";
import { ParcelShape } from "./ParcelShape";
import { Icon } from "./Icon";

export type CardListing = Pick<
  ListingView,
  "id" | "village" | "villageName" | "ppm2" | "priceTry" | "areaM2" | "band" | "vsMedian" | "tapu" | "priceDropped" | "lastDropPct" | "daysOnMarket" | "relistCount" | "parcelKey" | "ada" | "parsel" | "ornek" | "features" | "labels" | "kimden"
>;

const trTitle = (s: string) => s.toLocaleLowerCase("tr-TR").replace(/^./, (c) => c.toLocaleUpperCase("tr-TR"));

export function listingHref(l: CardListing) {
  return l.parcelKey ? `/parsel/${l.parcelKey}` : `/harita?koy=${l.village}&ilan=${l.id}`;
}

export function ListingCard({ l, coords, showVillage = true, note }: { l: CardListing; coords?: number[][][] | null; showVillage?: boolean; note?: React.ReactNode }) {
  return (
    <Link href={listingHref(l)} transitionTypes={["nav-forward"]} className="card card-hover group block p-5 no-underline">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {showVillage && <div className="eyebrow !text-muted !tracking-[.14em] truncate">{l.villageName}</div>}
          <div className="mt-1 text-[26px] font-extrabold tracking-[-0.03em] tabular nowrap leading-tight">{ppm2(l.ppm2)}</div>
          <div className="small muted font-semibold tabular">
            <span className="nowrap">{tlShort(l.priceTry)}</span> · <span className="nowrap">{m2(l.areaM2)}</span>
          </div>
          {l.features && l.features.length > 0 && <div className="tiny muted mt-1 truncate">{l.features.slice(0, 3).join(" · ")}</div>}
        </div>
        <div className="shrink-0 rounded-[14px] bg-soft p-1 transition-transform duration-500 ease-[var(--spring)] group-hover:rotate-[-4deg] group-hover:scale-105">
          {coords ? (
            <ParcelShape coords={coords} size={58} name={l.parcelKey ? `parsel-${l.parcelKey}` : undefined} dashed={l.tapu === "hisseli"} />
          ) : (
            <div className="w-[58px] h-[58px] grid place-items-center text-muted" title={l.ornek ? "Örnek ilan: parsel bilgisi yok" : l.ada ? "Parsel sınırı henüz alınmadı" : "Konumu belirsiz (ada/parsel yok)"}>
              <Icon name="pin" size={22} />
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <BandBadge band={l.band} vs={l.vsMedian} />
        {l.tapu === "hisseli" && <HisseliBadge />}
        {l.priceDropped && <DropBadge pct={l.lastDropPct} />}
        {l.relistCount > 1 && <span className="badge badge-accent">{l.relistCount}. kez ilanda</span>}
        {l.daysOnMarket <= 7 && <span className="badge badge-ink">Yeni</span>}
        {l.kimden === "sahibi" && <span className="badge badge-soft">Sahibinden</span>}
        {l.labels?.map((x) => <span key={x} className="badge badge-soft">{trTitle(x)}</span>)}
      </div>
      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between tiny muted font-semibold">
        <span className="inline-flex items-center gap-1.5"><Icon name="clock" size={14} /> {durationTr(l.daysOnMarket)} satışta</span>
        {note ?? (l.ada ? <span className="tabular">{l.ada} ada / {l.parsel} parsel</span> : <span>{l.ornek ? "Örnek ilan" : "Konumu belirsiz"}</span>)}
      </div>
    </Link>
  );
}
