"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Icon } from "@/components/Icon";
import { normalizeVillage } from "@/lib/text";

type V = { slug: string; name: string; n: number };

function Inner({ villages }: { villages: V[] }) {
  const sp = useSearchParams();
  const pre = sp.get("koy");
  const [q, setQ] = useState("");
  const list = villages.filter((v) => !q || normalizeVillage(v.name).includes(normalizeVillage(q)));
  const chosen = villages.find((v) => v.slug === pre);
  return (
    <div>
      {chosen && (
        <div className="card p-5 mb-6 anim-pop">
          <div className="eyebrow">Seçili köy</div>
          <div className="text-[24px] font-extrabold mt-1">{chosen.name}{sp.get("p") ? ` · ${sp.get("p")!.replace("-", "/")} parseli` : ""}</div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/kocaeli/kandira/${chosen.slug}#saha`} className="btn btn-accent btn-sm">Saha sorularını cevapla</Link>
            <Link href={`/kocaeli/kandira/${chosen.slug}#satis`} className="btn btn-line btn-sm">Satış fiyatı paylaş</Link>
            <Link href={`/kocaeli/kandira/${chosen.slug}#bilirkisi`} className="btn btn-line btn-sm">Gönüllü bilirkişi ol</Link>
          </div>
        </div>
      )}
      <label htmlFor="koy-ara" className="label">Köy seçin</label>
      <div className="relative mt-2">
        <Icon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input id="koy-ara" className="input !pl-11 !min-h-[54px] !text-[17px]" placeholder="Köy adı yazın" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ul className="list-none m-0 p-0 mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[420px] overflow-y-auto pr-1">
        {list.map((v) => (
          <li key={v.slug}>
            <Link href={`/kocaeli/kandira/${v.slug}#bilirkisi`} className="card card-hover flex items-center justify-between gap-2 px-4 py-3 min-h-[52px] no-underline font-bold">
              <span className="truncate">{v.name}</span>
              <Icon name="chevronRight" size={16} className="text-muted shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function KatkiPicker({ villages }: { villages: V[] }) {
  return (
    <Suspense>
      <Inner villages={villages} />
    </Suspense>
  );
}
