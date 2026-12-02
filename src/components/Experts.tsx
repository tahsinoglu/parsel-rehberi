"use client";
import { ek } from "@/lib/text";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { ErrorNote, Success, useSubmit } from "./forms";
import { useSession } from "./session";
import { AVAILABILITY, COMPLAINT_REASONS, RELATIONS, TOPICS, type PublicExpert } from "@/lib/experts";

/** Erişilebilir, animasyonlu modal (native <dialog>) */
function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="modal"
      aria-label={title}
    >
      <div className="modal-body">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-[21px] font-extrabold tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm !px-2.5 -mr-2 -mt-1" aria-label="Kapat"><Icon name="x" size={20} /></button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </dialog>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="grid place-items-center w-12 h-12 rounded-full bg-[var(--accent-soft)] text-accent-ink font-extrabold text-[18px] shrink-0 serif-accent">
      {name.charAt(0)}
    </span>
  );
}

function ExpertCard({ e, villageName }: { e: PublicExpert; villageName: string }) {
  const [step, setStep] = useState<"kapali" | "uyari" | "acik">("kapali");
  const [num, setNum] = useState<{ phone: string; tel: string; whatsapp: string | null } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [voted, setVoted] = useState(false);
  const [report, setReport] = useState(false);

  async function reveal() {
    setErr(null);
    const r = await fetch("/api/bilirkisi/numara", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: e.id, ack: true }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(j.error ?? "Numara alınamadı.");
    setNum(j);
    setStep("acik");
  }

  return (
    <li className="card p-5 flex flex-col" data-reveal>
      <div className="flex items-start gap-3">
        <Avatar name={e.name} />
        <div className="min-w-0">
          <div className="font-extrabold text-[18px] leading-tight">{e.name}</div>
          <div className="small muted font-semibold">{e.relation}{e.available ? ` · ${e.available}` : ""}</div>
        </div>
        {e.helpful > 0 && <span className="ml-auto badge badge-ucuz shrink-0" title="Faydalı bulan kişi sayısı"><Icon name="heart" size={12} /> {e.helpful}</span>}
      </div>
      {e.topics.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">{e.topics.map((t) => <span key={t} className="badge badge-soft">{t}</span>)}</div>
      )}
      {e.note && <p className="small mt-3 mb-0 text-ink-2">“{e.note}”</p>}

      <div className="mt-auto pt-4">
        {step !== "acik" ? (
          <button type="button" onClick={() => setStep("uyari")} className="btn btn-ink btn-sm w-full">
            <Icon name="question" /> Ücretsiz danış
          </button>
        ) : (
          num && (
            <div className="anim-pop rounded-[14px] bg-soft p-3">
              <div className="tiny muted font-bold">{e.name}</div>
              <a href={`tel:${num.tel}`} className="block text-[22px] font-extrabold tracking-tight tabular no-underline">{num.phone}</a>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a href={`tel:${num.tel}`} className="btn btn-ink btn-sm">Ara</a>
                {num.whatsapp ? (
                  <a href={`${num.whatsapp}?text=${encodeURIComponent(`Merhaba, Parsel Rehberi'nden ${villageName} hakkında bilgi almak için yazıyorum.`)}`} target="_blank" rel="noopener" className="btn btn-line btn-sm"><Icon name="whatsapp" /> WhatsApp</a>
                ) : <span />}
              </div>
            </div>
          )
        )}
        <div className="mt-2 flex items-center justify-between tiny">
          <button type="button" disabled={voted} onClick={() => { setVoted(true); fetch("/api/bilirkisi/faydali", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: e.id }) }); }} className="font-bold muted hover:text-ink min-h-[36px] disabled:text-[var(--g-ink)]">
            {voted ? "Teşekkürler!" : "Faydalı oldu"}
          </button>
          <button type="button" onClick={() => setReport(true)} className="font-bold muted hover:text-[var(--r-ink)] min-h-[36px] inline-flex items-center gap-1">
            <Icon name="shield" size={13} /> Bildir
          </button>
        </div>
      </div>

      <Modal open={step === "uyari"} onClose={() => setStep((s) => (s === "uyari" ? "kapali" : s))} title="Aramadan önce kısa bir not">
        <ul className="list-none m-0 p-0 space-y-3 small">
          <li className="flex gap-3"><span className="text-[var(--g-ink)] mt-0.5"><Icon name="check" strokeWidth={2.4} /></span><span><b>{e.name}</b> {ek(villageName, "ı")} bilen bir gönüllü. Size <b>ücretsiz</b> bilgi veriyor; karşılığında bir şey beklemiyor.</span></li>
          <li className="flex gap-3"><span className="text-accent-ink mt-0.5"><Icon name="shield" /></span><span>Bilirkişilerimiz <b>arazi satmaz, aracılık yapmaz, ücret ya da komisyon istemez</b>. Böyle bir teklifle karşılaşırsanız “Bildir” ile bize haber verin.</span></li>
          <li className="flex gap-3"><span className="muted mt-0.5"><Icon name="clock" /></span><span>{e.available ? <>Uygun zamanı: <b>{e.available}</b>. </> : null}Kısa ve saygılı olun; yol, su, sınır gibi somut sorular en çok işe yarar.</span></li>
        </ul>
        <ErrorNote message={err ?? undefined} />
        <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <button type="button" onClick={() => setStep("kapali")} className="btn btn-line">Vazgeç</button>
          <button type="button" onClick={reveal} className="btn btn-ink">Anladım, numarayı göster</button>
        </div>
      </Modal>

      <ReportModal open={report} onClose={() => setReport(false)} expertId={e.id} name={e.name} />
    </li>
  );
}

function ReportModal({ open, onClose, expertId, name }: { open: boolean; onClose: () => void; expertId: string; name: string }) {
  const { state, submit } = useSubmit("/api/bilirkisi/sikayet");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  return (
    <Modal open={open} onClose={onClose} title={`${name} hakkında bildir`}>
      {state.status === "ok" ? (
        <Success title="Bildiriminiz alındı">{state.message}</Success>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); submit({ id: expertId, reason, note }); }} className="space-y-2">
          {Object.entries(COMPLAINT_REASONS).map(([k, t]) => (
            <label key={k} className={`flex items-center gap-3 rounded-[12px] border-[1.5px] px-3 py-2.5 min-h-[48px] cursor-pointer transition-colors ${reason === k ? "border-ink bg-soft" : "border-line"}`}>
              <input type="radio" name="neden" value={k} checked={reason === k} onChange={() => setReason(k)} className="w-[18px] h-[18px] accent-[var(--ink)]" />
              <span className="small font-semibold">{t}</span>
            </label>
          ))}
          <label className="sr-only" htmlFor={`not-${expertId}`}>Not</label>
          <textarea id={`not-${expertId}`} className="textarea !min-h-[80px] mt-1" placeholder="İsterseniz kısaca ne olduğunu yazın" value={note} onChange={(e) => setNote(e.target.value)} />
          <p className="tiny muted m-0">Bildirimler isimsizdir. Aracılık ya da ücret talebiyle ilgili iki bildirimde kişi otomatik olarak listeden kaldırılır ve incelenir.</p>
          <ErrorNote message={state.status === "error" ? state.message : undefined} />
          <button className="btn btn-ink w-full" disabled={!reason || state.status === "sending"}>Gönder</button>
        </form>
      )}
    </Modal>
  );
}

/** "Bu köyü biliyorum, bana ücretsiz danışabilirler" başvuru formu */
export function ExpertApply({ village, villageName, compact = false }: { village: string; villageName: string; compact?: boolean }) {
  const session = useSession();
  const [open, setOpen] = useState(false);
  const { state, submit } = useSubmit("/api/bilirkisi");
  const [f, setF] = useState({ name: "", phone: "", whatsapp: true, relation: "", topics: [] as string[], available: "", note: "", pledge: false, consent: false });
  const toggle = (t: string) => setF({ ...f, topics: f.topics.includes(t) ? f.topics.filter((x) => x !== t) : [...f.topics, t] });
  return (
    <>
      <button
        type="button"
        onClick={() => (session && !session.user ? (location.href = `/giris?next=${encodeURIComponent(location.pathname + "#bilirkisi")}`) : setOpen(true))}
        className={`btn ${compact ? "btn-line btn-sm" : "btn-accent"} !whitespace-normal text-left max-sm:w-full`}
      >
        <Icon name="pen" /> Bu köyü biliyorum, bana danışabilirler
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`${villageName} için gönüllü bilirkişi olun`}>
        {state.status === "ok" ? (
          <Success title="Başvurunuz alındı">{state.message}</Success>
        ) : (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit({ village, ...f }); }}>
            <p className="small muted m-0">Toprak arayanlar size yol, su, sınır ve köy hayatı hakkında birkaç soru sorabilir. Ücretsizdir, istediğiniz an çıkabilirsiniz.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="field"><span className="label">Adınız soyadınız</span><input required className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /><span className="tiny muted">Sitede “Ahmet Y.” gibi görünür.</span></label>
              <label className="field"><span className="label">Telefon</span><input required inputMode="tel" className="input" placeholder="0532 123 45 67" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /><label className="check !text-[13px]"><input type="checkbox" checked={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.checked })} /> WhatsApp’tan da yazılabilir</label></label>
            </div>
            <fieldset className="m-0 p-0 border-0">
              <legend className="label">Köyle bağınız</legend>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(RELATIONS).map(([k, t]) => (
                  <button key={k} type="button" aria-pressed={f.relation === k} onClick={() => setF({ ...f, relation: k })} className={`badge !text-[13.5px] !py-2 !px-3 transition-colors ${f.relation === k ? "!bg-ink !text-[var(--bg)]" : "badge-soft"}`}>{t}</button>
                ))}
              </div>
            </fieldset>
            <fieldset className="m-0 p-0 border-0">
              <legend className="label">Hangi konularda yardımcı olabilirsiniz?</legend>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(TOPICS).map(([k, t]) => (
                  <button key={k} type="button" aria-pressed={f.topics.includes(k)} onClick={() => toggle(k)} className={`badge !text-[13.5px] !py-2 !px-3 transition-colors ${f.topics.includes(k) ? "!bg-ink !text-[var(--bg)]" : "badge-soft"}`}>{t}</button>
                ))}
              </div>
            </fieldset>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="field"><span className="label">Ne zaman aranabilirsiniz?</span>
                <select className="select" value={f.available} onChange={(e) => setF({ ...f, available: e.target.value })}>
                  <option value="">Fark etmez</option>
                  {Object.entries(AVAILABILITY).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                </select>
              </label>
              <label className="field"><span className="label">Kısa bir not (isteğe bağlı)</span><input className="input" maxLength={200} placeholder="ör. Yukarı mahalleyi iyi bilirim" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
            </div>
            <div className="rounded-[14px] bg-[var(--accent-soft)] p-3 space-y-2">
              <label className="check !text-ink"><input type="checkbox" checked={f.pledge} onChange={(e) => setF({ ...f, pledge: e.target.checked })} /> <span><b>Emlakçılık yapmayacağım:</b> arayanlara arazi satmaya, aracılık yapmaya çalışmayacak, ücret ya da komisyon istemeyeceğim. Aksi bildirilirse listeden çıkarılırım.</span></label>
              <label className="check !text-ink"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /> <span>Adımın kısaltmasının ve telefonumun bu sayfada, uyarıyı onaylayan ziyaretçilere gösterilmesine açık rıza veriyorum. <Link href="/kvkk" className="link">Aydınlatma metni</Link></span></label>
            </div>
            <ErrorNote message={state.status === "error" ? state.message : undefined} />
            <button className="btn btn-ink w-full" disabled={state.status === "sending"}>{state.status === "sending" ? "Gönderiliyor…" : "Başvuruyu gönder"}</button>
          </form>
        )}
      </Modal>
    </>
  );
}

/** Köy sayfası bölümü */
export function Experts({ village, villageName }: { village: string; villageName: string }) {
  const [list, setList] = useState<PublicExpert[] | null>(null);
  useEffect(() => {
    fetch(`/api/bilirkisi?koy=${village}`).then((r) => r.json()).then((j) => setList(j.experts ?? [])).catch(() => setList([]));
  }, [village]);
  return (
    <div>
      {list === null ? (
        <div className="grid gap-3 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-[200px]" />)}</div>
      ) : list.length ? (
        <ul className="list-none m-0 p-0 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {list.map((e) => <ExpertCard key={e.id} e={e} villageName={villageName} />)}
        </ul>
      ) : (
        <div className="card p-6 sm:p-8 grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="font-extrabold text-[20px]">{villageName} için henüz gönüllü bilirkişi yok</div>
            <p className="muted mt-1 mb-0">Köyde yaşıyor, arazisi olan ya da köyü iyi tanıyan biri misiniz? Arazi bakanlara birkaç soruyla yardımcı olabilirsiniz. Ücretsiz, gönüllü ve istediğiniz an bırakabilirsiniz.</p>
          </div>
          <ExpertApply village={village} villageName={villageName} />
        </div>
      )}
      {list && list.length > 0 && (
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="tiny muted m-0 max-w-xl">Bilirkişiler gönüllüdür, ücret almaz ve aracılık yapmaz. Verdikleri bilgiler kişisel görüştür; resmî işlemler için tapu ve tarım müdürlüğü esastır.</p>
          <ExpertApply village={village} villageName={villageName} compact />
        </div>
      )}
    </div>
  );
}

/** Harita paneli için küçük özet */
export function ExpertsTeaser({ village, villageName }: { village: string; villageName: string }) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    setN(null);
    fetch(`/api/bilirkisi?koy=${village}`).then((r) => r.json()).then((j) => setN((j.experts ?? []).length)).catch(() => setN(0));
  }, [village]);
  return (
    <Link href={`/kocaeli/kandira/${village}#bilirkisi`} transitionTypes={["nav-forward"]} className="mt-4 flex items-center gap-3 rounded-[16px] bg-[var(--accent-soft)] p-3.5 no-underline group">
      <span className="grid place-items-center w-10 h-10 rounded-[12px] bg-accent text-[#1d1206] shrink-0"><Icon name="question" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-[15px]">{n ? `${n} gönüllü köy bilirkişisi` : "Köyü bilen birine sorun"}</span>
        <span className="block tiny muted">{n ? `${ek(villageName, "ı")} bilenlere ücretsiz danışın` : `${ek(villageName, "ı")} biliyor musunuz? Gönüllü olun`}</span>
      </span>
      <Icon name="chevronRight" className="text-muted transition-transform duration-300 group-hover:translate-x-1" />
    </Link>
  );
}
