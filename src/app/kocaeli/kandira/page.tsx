import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { VillageMosaic, MosaicLegend } from "@/components/VillageMosaic";
import { Icon } from "@/components/Icon";
import { allVillageStats, districtSummary, meta, villages } from "@/lib/data";
import { dateTr, num } from "@/lib/format";

export const metadata: Metadata = {
  title: "Kandıra köyleri: köy köy tarla fiyatları",
  description: "Kandıra’nın köylerinde satılık tarla ilanlarının medyan m² fiyatı, ilan sayısı ve ucuzdan pahalıya sıralama.",
  alternates: { canonical: "/kocaeli/kandira" },
};

export default function KandiraPage() {
  const stats = allVillageStats("tarla");
  const dist = districtSummary("tarla")!;
  const enough = stats.filter((s) => s.enough);
  const cheapest = [...enough].sort((a, b) => a.summary!.median - b.summary!.median).slice(0, 3);
  const most = [...stats].sort((a, b) => b.activeCount - a.activeCount).slice(0, 3);
  return (
    <Page>
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 grid-bg pointer-events-none [mask-image:linear-gradient(to_bottom,#000,transparent)]" />
        <div className="wrap relative py-12 sm:py-16">
          <div className="eyebrow anim-up">Kocaeli · Kandıra</div>
          <h1 className="t-display mt-4 max-w-4xl anim-up" style={{ animationDelay: ".06s" }}>
            {villages.length} köy, <Accent>tek tek</Accent>
          </h1>
          <p className="lead mt-5 max-w-2xl anim-up" style={{ animationDelay: ".12s" }}>
            Her köyün aktif tarla ilanlarından hesaplanan medyan m² fiyatı. Ucuzdan pahalıya sıralı; en az 3 ilanı olmayan köyler sonda. Son tarama: {dateTr(meta.lastScan)}.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3 anim-up" style={{ animationDelay: ".18s" }}>
            <div className="panel-soft p-5"><div className="tiny muted font-bold">İlçe medyanı</div><div className="big-num mt-2">{num(dist.median)} <span className="text-[14px] text-muted">TL/m²</span></div></div>
            <div className="panel-soft p-5"><div className="tiny muted font-bold">En uygun köyler</div><div className="mt-2 font-bold">{cheapest.map((c) => c.name).join(", ")}</div></div>
            <div className="panel-soft p-5"><div className="tiny muted font-bold">En çok ilan</div><div className="mt-2 font-bold">{most.map((c) => `${c.name} (${c.activeCount})`).join(", ")}</div></div>
          </div>
        </div>
      </section>
      <section className="wrap py-12">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <MosaicLegend districtMedian={dist.median} />
          <Link href="/harita" transitionTypes={["nav-forward"]} className="btn btn-ink btn-sm self-start"><Icon name="map" /> Haritada gör</Link>
        </div>
        <div className="mt-6"><VillageMosaic stats={stats} districtMedian={dist.median} /></div>
        <p className="small muted mt-8 max-w-3xl">
          Bu fiyatlar tarla ilanlarıdır; konut imarlı arsa değil. Medyan hesabında hisseli ilanlar, 50 TL/m² altı ve aşırı uç değerler dışarıda bırakılır. Ayrıntı: <Link href="/veri-kaynaklari" className="link">veri kaynakları ve yöntem</Link>.
        </p>
      </section>
    </Page>
  );
}
