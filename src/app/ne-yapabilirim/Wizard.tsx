"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { RuleResults } from "@/components/RuleResults";
import { evaluate, type Facts, type RuleSet } from "@/lib/rules-engine";

const NITELIK = [
  ["tarla", "Tarla"], ["bahce", "Bahçe / bağ"], ["dikili", "Dikili (meyve)"], ["zeytinlik", "Zeytinlik"], ["findiklik", "Fındıklık"], ["diger", "Diğer / bilmiyorum"],
] as const;

export function Wizard({ rules }: { rules: RuleSet }) {
  const sp = useSearchParams();
  const pre = sp.get("nitelik");
  const [step, setStep] = useState(pre ? 1 : 0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [f, setF] = useState<Facts>({
    nitelik: pre,
    alan: sp.get("alan") ? Number(sp.get("alan")) : null,
    tapu: (sp.get("tapu") as Facts["tapu"]) || null,
    aileAlan: null,
    yerlesik: null,
  });
  const steps = 5;
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };
  const next = () => go(step + 1);

  const Choice = ({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) => (
    <button type="button" onClick={onClick} aria-pressed={on} className={`card text-left px-5 py-4 min-h-[60px] font-bold text-[17px] flex items-center justify-between gap-3 transition-[transform,border-color,background] duration-300 ease-[var(--spring)] hover:-translate-y-0.5 ${on ? "!border-ink !bg-soft" : ""}`}>
      {children}
      <span className={`w-6 h-6 rounded-full border-2 grid place-items-center shrink-0 transition-colors ${on ? "bg-ink border-ink text-[var(--bg)]" : "border-[var(--line-2)]"}`}>{on && <Icon name="check" size={13} strokeWidth={3} />}</span>
    </button>
  );

  let body: React.ReactNode;
  if (step === 0)
    body = (
      <Q n={1} title="Tapudaki nitelik ne?" hint="Tapu senedinde “niteliği” satırında yazar.">
        <div className="grid sm:grid-cols-2 gap-2">
          {NITELIK.map(([k, t]) => <Choice key={k} on={f.nitelik === k} onClick={() => { setF({ ...f, nitelik: k }); setTimeout(next, 180); }}>{t}</Choice>)}
        </div>
      </Q>
    );
  else if (step === 1)
    body = (
      <Q n={2} title="Parsel kaç m²?" hint="Tapudaki yüzölçümü. Hisseliyse parselin tamamı.">
        <form onSubmit={(e) => { e.preventDefault(); next(); }} className="flex gap-2">
          <label htmlFor="alan" className="sr-only">Alan (m²)</label>
          <input id="alan" inputMode="numeric" autoFocus className="input !min-h-[56px] !text-[20px] !font-bold" placeholder="ör. 2500" value={f.alan ?? ""} onChange={(e) => setF({ ...f, alan: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null })} />
          <button className="btn btn-ink btn-lg">İleri</button>
        </form>
        <button type="button" onClick={() => { setF({ ...f, alan: null }); next(); }} className="tiny link mt-3">Bilmiyorum, geç</button>
      </Q>
    );
  else if (step === 2)
    body = (
      <Q n={3} title="Tapu müstakil mi, hisseli mi?" hint="Hisseli tapu: tarlanın tamamı değil, bir payı sizin.">
        <div className="grid sm:grid-cols-2 gap-2">
          <Choice on={f.tapu === "mustakil"} onClick={() => { setF({ ...f, tapu: "mustakil" }); setTimeout(next, 180); }}>Müstakil</Choice>
          <Choice on={f.tapu === "hisseli"} onClick={() => { setF({ ...f, tapu: "hisseli" }); setTimeout(next, 180); }}>Hisseli</Choice>
        </div>
      </Q>
    );
  else if (step === 3)
    body = (
      <Q n={4} title="Ailenizin Kandıra’daki toplam arazisi ne kadar?" hint="Bazı izinlerde ailenin ilçedeki toplam arazisi dikkate alınabilir.">
        <form onSubmit={(e) => { e.preventDefault(); next(); }} className="flex gap-2">
          <label htmlFor="aile" className="sr-only">Toplam arazi (m²)</label>
          <input id="aile" inputMode="numeric" className="input !min-h-[56px] !text-[20px] !font-bold" placeholder="ör. 10000" value={f.aileAlan ?? ""} onChange={(e) => setF({ ...f, aileAlan: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null })} />
          <button className="btn btn-ink btn-lg">İleri</button>
        </form>
        <button type="button" onClick={() => { setF({ ...f, aileAlan: null }); next(); }} className="tiny link mt-3">Sadece bu parsel / bilmiyorum</button>
      </Q>
    );
  else if (step === 4)
    body = (
      <Q n={5} title="Parsel köy yerleşik alanı içinde mi?" hint="Köyün evlerinin bulunduğu, sınırı belirlenmiş alan. Muhtarlık ya da belediye söyleyebilir.">
        <div className="grid sm:grid-cols-3 gap-2">
          {(["evet", "hayir", "bilmiyorum"] as const).map((k) => (
            <Choice key={k} on={f.yerlesik === k} onClick={() => { setF({ ...f, yerlesik: k }); setTimeout(next, 180); }}>{k === "evet" ? "Evet" : k === "hayir" ? "Hayır" : "Bilmiyorum"}</Choice>
          ))}
        </div>
      </Q>
    );
  else
    body = (
      <div>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="t-2">Sonuç</h2>
          <button type="button" onClick={() => go(0)} className="btn btn-line btn-sm"><Icon name="arrowLeft" /> Baştan başla</button>
        </div>
        <p className="small muted mt-2">
          {NITELIK.find(([k]) => k === f.nitelik)?.[1] ?? "Nitelik belirtilmedi"} · {f.alan ? `${f.alan.toLocaleString("tr-TR")} m²` : "alan bilinmiyor"} · {f.tapu === "hisseli" ? "hisseli" : f.tapu === "mustakil" ? "müstakil" : "tapu tipi bilinmiyor"} · yerleşik alan: {f.yerlesik ?? "bilinmiyor"}
        </p>
        <div className="mt-6"><RuleResults items={evaluate(rules, f)} note={rules.genel_not} /></div>
        <div className="mt-8 grid sm:grid-cols-2 gap-3">
          <Link href="/rehber/tarim-arazisine-konteyner-tiny-house" className="card card-hover p-5 no-underline"><b>Konteyner ve tiny house</b><p className="small muted m-0 mt-1">Tarım arazisine konur mu? Rehber yazısı</p></Link>
          <Link href="/rehber/bag-evi-sartlari" className="card card-hover p-5 no-underline"><b>Bağ evi şartları</b><p className="small muted m-0 mt-1">Hangi belgeler, hangi kurumlar?</p></Link>
        </div>
      </div>
    );

  return (
    <div>
      {step < steps && (
        <div className="mb-8">
          <div className="flex justify-between tiny font-bold muted mb-2"><span>Soru {step + 1} / {steps}</span>{step > 0 && <button type="button" onClick={() => go(step - 1)} className="link-arrow tiny"><Icon name="arrowLeft" size={14} /> Geri</button>}</div>
          <div className="h-2 rounded-full bg-soft overflow-hidden"><div className="h-full bg-accent rounded-full transition-[width] duration-700 ease-[var(--spring)]" style={{ width: `${((step + 1) / steps) * 100}%` }} /></div>
        </div>
      )}
      <div key={step} style={{ animation: `${dir > 0 ? "wz-in" : "wz-back"} .55s var(--spring) both` }}>{body}</div>
      <style>{`@keyframes wz-in{from{opacity:0;transform:translateX(40px);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}@keyframes wz-back{from{opacity:0;transform:translateX(-40px);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}`}</style>
    </div>
  );
}

function Q({ n, title, hint, children }: { n: number; title: string; hint: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="serif-accent text-accent-ink text-[34px] leading-none">{n}.</span>
      <h2 className="t-2 mt-2">{title}</h2>
      <p className="muted mt-2 mb-6">{hint}</p>
      {children}
    </div>
  );
}
