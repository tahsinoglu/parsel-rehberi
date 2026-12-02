import { RESULT_LABEL, type Evaluated } from "@/lib/rules-engine";
import { Icon } from "./Icon";

const STYLE: Record<string, string> = { evet: "badge-ucuz", hayir: "badge-pahali", izne_bagli: "badge-ortalama", belirsiz: "badge-soft" };

export function RuleResults({ items, note, compact = false }: { items: Evaluated[]; note: string; compact?: boolean }) {
  return (
    <div>
      <ul className="list-none m-0 p-0 divide-y divide-[var(--line)] border-y border-line">
        {items.map((r, i) => (
          <li key={r.key} className="py-4 grid gap-2 sm:grid-cols-[200px_1fr] anim-up" style={{ animationDelay: `${i * 40}ms` }}>
            <div className="flex sm:flex-col items-center sm:items-start justify-between gap-2">
              <span className="font-bold">{r.baslik}</span>
              <span className={`badge ${STYLE[r.sonuc]} !text-[13px]`}>{RESULT_LABEL[r.sonuc]}</span>
            </div>
            <div>
              <p className="m-0 small">{r.not}</p>
              {!compact && (
                <p className="m-0 mt-1.5 tiny muted flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>Kaynak: {r.kaynak}</span>
                  {!r.dogrulandi && <span className="badge badge-sample !text-[11px]">Bu kural henüz doğrulanmadı</span>}
                  <span>· Bilgi amaçlıdır</span>
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 small flex gap-2 items-start"><Icon name="info" className="shrink-0 mt-0.5 text-accent-ink" /> {note}</p>
    </div>
  );
}
