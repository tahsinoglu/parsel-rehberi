"use client";
import { ek } from "@/lib/text";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { setSession, useSession } from "./session";
import { Icon, type IconName } from "./Icon";
import { ErrorNote, Success, useSubmit } from "./forms";
import { AREA_BUCKETS, PRICE_BUCKETS } from "@/lib/questions";

type Agg = {
  field: Record<string, { evet: number; hayir: number; bilmiyorum: number; total: number }>;
  sales: { count: number; range: { low: string; high: string; years: string } | null };
  totalContribs: number;
  fillPct: number;
};

function useAgg(village: string) {
  const [agg, setAgg] = useState<Agg | null>(null);
  useEffect(() => {
    fetch(`/api/katki?koy=${village}`).then((r) => r.json()).then((j) => !j.error && setAgg(j)).catch(() => {});
  }, [village]);
  return [agg, setAgg] as const;
}

const ANSWERS = [
  ["evet", "Evet"],
  ["hayir", "Hayır"],
  ["bilmiyorum", "Bilmiyorum"],
] as const;

/** Tek tıkla saha bilgisi soruları; sonuçlar yüzde olarak. */
export function FieldQuestions({ village, villageName, questions }: { village: string; villageName: string; questions: { key: string; q: string; icon: IconName; group?: string }[] }) {
  const [agg, setAgg] = useAgg(village);
  const [mine, setMine] = useState<Record<string, string>>({});
  const [thanks, setThanks] = useState<string | null>(null);

  useEffect(() => {
    try { setMine(JSON.parse(localStorage.getItem(`saha:${village}`) ?? "{}")); } catch {}
  }, [village]);

  async function answer(key: string, a: string) {
    if (mine[key]) return;
    const next = { ...mine, [key]: a };
    setMine(next);
    try { localStorage.setItem(`saha:${village}`, JSON.stringify(next)); } catch {}
    const res = await fetch("/api/katki", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "saha", village, question: key, answer: a }) });
    const j = await res.json().catch(() => null);
    if (j?.ok) {
      setAgg(j);
      setThanks(`Teşekkürler! ${villageName} için ${j.totalContribs}. katkı sizden geldi, saha bilgisi %${j.fillPct} doldu.`);
    }
  }

  return (
    <div>
      {thanks && <div className="mb-4"><Success title={thanks} /></div>}
      <ul className="list-none m-0 p-0 grid gap-3 md:grid-cols-2">
        {questions.map((q, i) => {
          const f = agg?.field[q.key];
          const answered = !!mine[q.key];
          const pct = (n: number) => (f && f.total ? Math.round((n / f.total) * 100) : 0);
          return (
            <li key={q.key} className="card p-4 sm:p-5" data-reveal style={{ ["--d" as string]: `${i * 50}ms` }}>
              <div className="flex items-start gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-[12px] bg-soft text-ink shrink-0"><Icon name={q.icon} /></span>
                <div className="min-w-0 flex-1">
                  {q.group && <div className="tiny muted font-bold">{q.group}</div>}
                  <div className="font-bold leading-snug">{q.q}</div>
                </div>
              </div>
              {!answered ? (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {ANSWERS.map(([k, t]) => (
                    <button key={k} type="button" onClick={() => answer(q.key, k)} className="btn btn-line btn-sm !px-2">{t}</button>
                  ))}
                </div>
              ) : (
                <div className="mt-4 anim-up">
                  <div className="flex h-3 rounded-full overflow-hidden bg-soft">
                    <div className="bg-[var(--g)] transition-[width] duration-1000 ease-[var(--spring)]" style={{ width: `${pct(f?.evet ?? 0)}%` }} />
                    <div className="bg-[var(--r)] transition-[width] duration-1000 ease-[var(--spring)]" style={{ width: `${pct(f?.hayir ?? 0)}%` }} />
                    <div className="bg-[var(--line-2)] transition-[width] duration-1000 ease-[var(--spring)]" style={{ width: `${pct(f?.bilmiyorum ?? 0)}%` }} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 tiny font-semibold">
                    <span><b className="text-[var(--g-ink)]">Evet %{pct(f?.evet ?? 0)}</b></span>
                    <span><b className="text-[var(--r-ink)]">Hayır %{pct(f?.hayir ?? 0)}</b></span>
                    <span className="muted">Bilmiyorum %{pct(f?.bilmiyorum ?? 0)}</span>
                    <span className="muted ml-auto">{f?.total ?? 1} cevap · sizinki: {ANSWERS.find(([k]) => k === mine[q.key])?.[1]}</span>
                  </div>
                </div>
              )}
              {!answered && f && f.total > 0 && <div className="mt-2 tiny muted">{f.total} kişi cevapladı. Sonuçları görmek için cevaplayın.</div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** "Bu köyde arazi aldınız mı?" — isimsiz yıl + m² + fiyat aralığı. 3 kayıttan sonra aralık görünür. */
export function SaleReport({ village, villageName, parcelKey }: { village: string; villageName: string; parcelKey?: string }) {
  const [agg, setAgg] = useAgg(village);
  const { state, submit } = useSubmit("/api/katki");
  const [f, setF] = useState({ year: String(new Date().getFullYear()), areaBucket: "", priceBucket: "" });
  const years = Array.from({ length: 12 }, (_, i) => String(new Date().getFullYear() - i));

  useEffect(() => {
    if (state.status === "ok" && state.data) setAgg(state.data as unknown as Agg);
  }, [state, setAgg]);

  const range = agg?.sales.range;
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
      <div>
        <div className="panel-soft p-5">
          <div className="eyebrow !text-muted">Gerçekleşen satış aralığı</div>
          {range ? (
            <>
              <div className="mt-2 text-[24px] font-extrabold tracking-tight">{range.low} – {range.high}</div>
              <div className="small muted mt-1">{agg!.sales.count} isimsiz kayıt · {range.years}</div>
            </>
          ) : (
            <>
              <div className="mt-2 text-[20px] font-extrabold tracking-tight">Henüz gösterilmiyor</div>
              <p className="small muted mt-1 mb-0">
                Aralık, {villageName} için en az 3 kayıt olunca görünür. Şu an {agg?.sales.count ?? 0} kayıt var. Tek bir kişinin satışı asla ayrı gösterilmez.
              </p>
            </>
          )}
        </div>
        <p className="small muted mt-4">
          <b className="text-ink">Veren alır:</b> kendi satışınızı paylaşınca mevcut aralığı hemen görürsünüz. İlan fiyatları pazarlık öncesi fiyattır; bu kayıtlar gerçekleşen satışa en yakın bilgidir.
        </p>
      </div>
      {state.status === "ok" ? (
        <Success title="Teşekkürler, kaydınız eklendi">
          {range ? `${villageName} için güncel aralık: ${range.low} – ${range.high}.` : `Aralık 3 kayda ulaşınca burada görünecek (şu an ${agg?.sales.count ?? 1}).`}
        </Success>
      ) : (
        <form
          className="card p-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit({ type: "satis", village, parcelKey, ...f });
          }}
        >
          <div className="font-bold text-[18px]">Bu köyde arazi aldınız mı?</div>
          <div className="grid grid-cols-3 gap-2">
            <label className="field col-span-1"><span className="tiny font-bold muted">Yıl</span>
              <select className="select" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })}>{years.map((y) => <option key={y}>{y}</option>)}</select>
            </label>
            <label className="field col-span-2"><span className="tiny font-bold muted">Alan</span>
              <select className="select" required value={f.areaBucket} onChange={(e) => setF({ ...f, areaBucket: e.target.value })}>
                <option value="">Seçin</option>{AREA_BUCKETS.map((b) => <option key={b}>{b}</option>)}
              </select>
            </label>
          </div>
          <label className="field"><span className="tiny font-bold muted">Ödenen fiyat (tapu değeri değil, gerçek ödenen)</span>
            <select className="select" required value={f.priceBucket} onChange={(e) => setF({ ...f, priceBucket: e.target.value })}>
              <option value="">Seçin</option>{PRICE_BUCKETS.map((b) => <option key={b}>{b}</option>)}
            </select>
          </label>
          <p className="tiny muted m-0">İsim, telefon ya da e-posta istemiyoruz. Kayıt yalnızca aralık hesabında kullanılır.</p>
          <ErrorNote message={state.status === "error" ? state.message : undefined} />
          <button className="btn btn-ink w-full" disabled={state.status === "sending"}>{state.status === "sending" ? "Gönderiliyor…" : "İsimsiz paylaş"}</button>
        </form>
      )}
    </div>
  );
}

/** "Yeterli ilan yok, haber verelim mi?" alarm kutusu */
export function AlarmBox({ village, villageName, title }: { village?: string; villageName?: string; title?: string }) {
  const { state, submit } = useSubmit("/api/alarm");
  const [email, setEmail] = useState("");
  if (state.status === "ok") return <Success title="Alarm kuruldu, onay bekliyor">{state.message}</Success>;
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); submit({ email, villages: village ? [village] : [] }); }}
      className="rounded-[22px] bg-[var(--accent-soft)] p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="grid place-items-center w-10 h-10 rounded-[12px] bg-accent text-[#1d1206] shrink-0"><Icon name="bell" /></span>
        <div>
          <div className="font-extrabold text-[18px]">{title ?? `${ek(villageName ?? "", "da")} yeni ilan çıkınca haber verelim mi?`}</div>
          <p className="small muted m-0 mt-1">Haftalık taramadan sonra, köy medyanına göre ne kadar ucuz/pahalı olduğunu da yazarak gönderiyoruz. Ücretsiz.</p>
        </div>
      </div>
      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <label className="sr-only" htmlFor={`alarm-${village}`}>E-posta</label>
        <input id={`alarm-${village}`} type="email" required className="input flex-1" placeholder="E-posta adresiniz" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <button className="btn btn-ink" disabled={state.status === "sending"}>Haber ver</button>
      </div>
      <label className="check mt-3"><input type="checkbox" required /> <span>Alarm e-postaları için adresimin işlenmesine izin veriyorum. <Link href="/kvkk" className="link">Aydınlatma metni</Link></span></label>
      <div className="mt-2"><ErrorNote message={state.status === "error" ? state.message : undefined} /></div>
      <Link href={`/alarm${village ? `?koy=${village}` : ""}`} className="tiny font-bold link mt-2 inline-block">Bütçe ve m² ile ayrıntılı alarm kur</Link>
    </form>
  );
}

/** Takip: giriş yapmış kullanıcıda sunucuya kaydedilir; değilse giriş sayfasına yönlendirir (girişten sonra takibe alınır). */
export function FollowButton({ id, label }: { id: string; label: string }) {
  const session = useSession();
  const router = useRouter();
  const path = usePathname();
  const on = !!session?.follows.includes(id);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    if (!session?.user) return router.push(`/giris?next=${encodeURIComponent(path)}&takip=${id}`);
    setBusy(true);
    const next = on ? session.follows.filter((x) => x !== id) : [...session.follows, id];
    setSession({ ...session, follows: next });
    const r = await fetch("/api/takip", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ target: id }) });
    if (!r.ok) setSession(session);
    setBusy(false);
  }
  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={on} title={on ? `${label} takipte: gelişmeler bildirim olarak gelir` : `${label} için bildirim al`} className={`btn btn-sm ${on ? "btn-ink" : "btn-line"}`}>
      <Icon name="star" className={`transition-transform duration-500 ease-[var(--spring)] ${on ? "scale-110 rotate-[72deg]" : ""}`} />
      {on ? "Takipte" : "Takip et"}
    </button>
  );
}

export function ShareButtons({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener" className="btn btn-line btn-sm">
        <Icon name="whatsapp" /> WhatsApp’ta paylaş
      </a>
      <button
        type="button"
        className="btn btn-line btn-sm"
        onClick={async () => {
          try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
        }}
      >
        <Icon name={copied ? "check" : "copy"} /> {copied ? "Kopyalandı" : "Linki kopyala"}
      </button>
    </div>
  );
}

/** Parsel sayfası: tek tık bildirimler */
export function ListingFlags({ listingId }: { listingId: string }) {
  const { state, submit } = useSubmit("/api/katki");
  const [kind, setKind] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const items: [string, string, IconName][] = [
    ["satildi", "Bu parsel satıldı", "check"],
    ["fiyat_degisti", "Fiyatı değişti", "tag"],
    ["yol_elektrik", "Yol / elektrik", "road"],
    ["hatali", "Bilgi hatalı", "info"],
  ];
  if (state.status === "ok") return <Success title="Teşekkürler!">{state.message}</Success>;
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {items.map(([k, t, ic]) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`btn btn-sm ${kind === k ? "btn-ink" : "btn-line"} !justify-start`}>
            <Icon name={ic} /> {t}
          </button>
        ))}
      </div>
      <div className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--spring)] ${kind ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="overflow-hidden" inert={!kind}>
          <form className="pt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); if (kind) submit({ type: "bildirim", listingId, kind, note }); }}>
            <label className="sr-only" htmlFor="not">Not</label>
            <textarea id="not" className="textarea !min-h-[84px]" placeholder="İsterseniz kısa bir not ekleyin (ör. “Geçen ay satıldı, komşusuyum”)" value={note} onChange={(e) => setNote(e.target.value)} />
            <ErrorNote message={state.status === "error" ? state.message : undefined} />
            <button className="btn btn-ink btn-sm" disabled={state.status === "sending"}>Gönder</button>
          </form>
        </div>
      </div>
    </div>
  );
}
