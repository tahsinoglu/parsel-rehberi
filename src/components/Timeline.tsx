import type { ListingView } from "@/lib/data";
import { dateTr, tl } from "@/lib/format";

type Ev = { at: string; title: string; sub?: string; tone: "ink" | "g" | "r" | "o" | "muted" };

/** İlan geçmişi: aynı parselin tüm ilanları (yeniden ilana çıkmalar dahil). */
export function Timeline({ chain }: { chain: ListingView[] }) {
  const evs: Ev[] = [];
  chain.forEach((l, idx) => {
    const firstPrice = l.history[0]?.price ?? l.priceTry;
    for (const e of l.events) {
      if (e.type === "yeni") evs.push({ at: e.at, title: idx === 0 ? "İlk kez ilana çıktı" : "Yeniden ilana çıktı", sub: tl(firstPrice), tone: "ink" });
      if (e.type === "yeniden_ilana_cikti") evs.push({ at: e.at, title: "Yeniden ilana çıktı", sub: `${tl(firstPrice)} · farklı ilan numarası`, tone: "o" });
      if (e.type === "fiyat_dustu") evs.push({ at: e.at, title: "Fiyat düştü", sub: `${tl(e.oldPrice)} → ${tl(e.newPrice)}`, tone: "g" });
      if (e.type === "fiyat_artti") evs.push({ at: e.at, title: "Fiyat arttı", sub: `${tl(e.oldPrice)} → ${tl(e.newPrice)}`, tone: "r" });
      if (e.type === "ilandan_kalkti") evs.push({ at: e.at, title: "İlandan kalktı", sub: "İki taramada üst üste görünmedi", tone: "muted" });
    }
    if (l.active && idx === chain.length - 1) evs.push({ at: l.lastSeen, title: "Hâlâ satışta", sub: `Son tarama · ${tl(l.priceTry)}`, tone: "ink" });
  });
  evs.sort((a, b) => (a.at < b.at ? -1 : 1));
  const color = { ink: "var(--ink)", g: "var(--g)", r: "var(--r)", o: "var(--o)", muted: "var(--line-2)" };
  return (
    <ol className="list-none m-0 p-0 relative">
      <span className="absolute left-[7px] top-2 bottom-2 w-[2px] bg-[var(--line)]" aria-hidden="true" />
      {evs.map((e, i) => (
        <li key={i} className="relative pl-8 pb-5 last:pb-0" data-reveal style={{ ["--d" as string]: `${i * 80}ms` }}>
          <span className="absolute left-0 top-1 w-4 h-4 rounded-full border-[3px] border-[var(--bg)]" style={{ background: color[e.tone], boxShadow: `0 0 0 2px ${color[e.tone]}` }} />
          <div className="tiny muted font-bold">{dateTr(e.at)}</div>
          <div className="font-bold">{e.title}</div>
          {e.sub && <div className="small muted tabular">{e.sub}</div>}
        </li>
      ))}
    </ol>
  );
}
