"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { ErrorNote, Success } from "@/components/forms";
import { villageKeys } from "@/lib/text";
import type { ExtractedListing } from "@/lib/listing-extract";

type V = { slug: string; name: string };
type Manual = { id: string; village_slug: string; title: string; price_try: number; area_m2: number; ada: string | null; parsel: string | null; url: string | null; created_at: string; source: string };

const EMPTY = { village: "", category: "tarla", title: "", url: "", priceTry: "", areaM2: "", ada: "", parsel: "", tapu: "", imar: "", listingDate: "", kimden: "", takas: false, features: "" };

function matchVillage(raw: string | null, villages: V[]) {
  if (!raw) return "";
  const keys = villageKeys(raw);
  return villages.find((v) => villageKeys(v.name).some((k) => keys.includes(k)))?.slug ?? "";
}

/** Link / ekran görüntüsü / metin → alanlar → kaydet */
export function IlanEkle({ villages, initial }: { villages: V[]; initial: Manual[] }) {
  const sp = useSearchParams();
  const [url, setUrl] = useState(sp.get("url") ?? "");
  const [text, setText] = useState("");
  const [img, setImg] = useState<{ data: string; mediaType: string; preview: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [f, setF] = useState(EMPTY);
  const [saved, setSaved] = useState<string | null>(null);
  const [list, setList] = useState(initial);
  const drop = useRef<HTMLLabelElement>(null);

  function readFile(file: File) {
    if (!file.type.startsWith("image/")) return setErr("Görsel dosyası seçin.");
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result);
      setImg({ data: s.split(",")[1], mediaType: file.type, preview: s });
      setErr(null);
    };
    r.readAsDataURL(file);
  }
  // Panoya kopyalanan ekran görüntüsünü yapıştırma (Ctrl/Cmd+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      const file = item?.getAsFile();
      if (file) readFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  async function read(kind: "url" | "image" | "text") {
    setBusy(kind); setErr(null); setNote(null); setSaved(null);
    const body = kind === "url" ? { url } : kind === "image" ? { image: img } : { text };
    const r = await fetch("/api/admin/ilan-oku", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setErr(j.error ?? "Okunamadı.");
    if (j.needImage) return setNote(j.message);
    const x: ExtractedListing = j.fields;
    setF({
      village: matchVillage(x.village, villages), category: x.category ?? "tarla", title: x.title ?? "", url: kind === "url" ? url : f.url || url,
      priceTry: x.priceTry ? String(x.priceTry) : "", areaM2: x.areaM2 ? String(x.areaM2) : "", ada: x.ada ?? "", parsel: x.parsel ?? "",
      tapu: x.tapu ?? "", imar: x.imar ?? "", listingDate: x.listingDate ?? "", kimden: x.kimden ?? "", takas: !!x.takas, features: (x.features ?? []).join(", "),
    });
    const missing = [!matchVillage(x.village, villages) && "köy", !x.priceTry && "fiyat", !x.areaM2 && "m²", !x.ada && "ada/parsel"].filter(Boolean);
    setNote([j.note, missing.length ? `Kontrol edin: ${missing.join(", ")} okunamadı.` : "Alanlar dolduruldu; kontrol edip kaydedin."].filter(Boolean).join(" "));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy("save"); setErr(null);
    const r = await fetch("/api/admin/ilan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, features: f.features.split(",").map((s) => s.trim()).filter(Boolean), source: img ? "gorsel" : url ? "link" : text ? "metin" : "elle" }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setErr(j.error ?? "Kaydedilemedi.");
    setSaved(j.message);
    setList([{ id: j.id, village_slug: f.village, title: f.title, price_try: +f.priceTry, area_m2: +f.areaM2, ada: f.ada || null, parsel: f.parsel || null, url: f.url || null, created_at: new Date().toISOString(), source: "" }, ...list]);
    setF(EMPTY); setUrl(""); setText(""); setImg(null);
  }

  const set = (k: keyof typeof EMPTY, v: string | boolean) => setF({ ...f, [k]: v });
  const ppm2 = +f.priceTry && +f.areaM2 ? Math.round(+f.priceTry / +f.areaM2) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-start">
      <div className="space-y-4">
        <div className="card card-pad space-y-3">
          <div className="font-bold">1. Kaynak</div>
          <div className="flex gap-2">
            <input className="input" placeholder="İlan linki (Emlakjet otomatik okunur)" value={url} onChange={(e) => setUrl(e.target.value)} />
            <button type="button" className="btn btn-ink btn-sm shrink-0" disabled={!url || !!busy} onClick={() => read("url")}>{busy === "url" ? "Okunuyor…" : "Linki oku"}</button>
          </div>
          <label
            ref={drop}
            onDragOver={(e) => { e.preventDefault(); drop.current?.classList.add("!border-ink"); }}
            onDragLeave={() => drop.current?.classList.remove("!border-ink")}
            onDrop={(e) => { e.preventDefault(); drop.current?.classList.remove("!border-ink"); const file = e.dataTransfer.files[0]; if (file) readFile(file); }}
            className="block rounded-[16px] border-[1.5px] border-dashed border-line p-4 text-center cursor-pointer transition-colors hover:bg-soft"
          >
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img.preview} alt="Yüklenen ekran görüntüsü" className="max-h-[220px] mx-auto rounded-[10px]" />
            ) : (
              <span className="small muted"><Icon name="doc" className="inline mr-1" /> Ekran görüntüsünü sürükleyin, seçin ya da <b>Ctrl/Cmd+V</b> ile yapıştırın</span>
            )}
          </label>
          {img && (
            <div className="flex gap-2">
              <button type="button" className="btn btn-ink btn-sm" disabled={!!busy} onClick={() => read("image")}>{busy === "image" ? "Görsel okunuyor…" : "Görseli oku"}</button>
              <button type="button" className="btn btn-line btn-sm" onClick={() => setImg(null)}>Kaldır</button>
            </div>
          )}
          <details>
            <summary className="small font-bold cursor-pointer">Ya da ilan metnini yapıştırın</summary>
            <textarea className="textarea mt-2" value={text} onChange={(e) => setText(e.target.value)} placeholder="Başlık, fiyat, m², ada/parsel…" />
            <button type="button" className="btn btn-line btn-sm mt-2" disabled={text.length < 10 || !!busy} onClick={() => read("text")}>{busy === "text" ? "Okunuyor…" : "Metni oku"}</button>
          </details>
          {note && <p className="small m-0 rounded-[12px] bg-[var(--accent-soft)] p-3 anim-up">{note}</p>}
          <ErrorNote message={err ?? undefined} />
          <p className="tiny muted m-0">Sahibinden sayfaları otomatik çekilmez; ekran görüntüsü kullanın. İlan fotoğrafı ve açıklaması siteye kopyalanmaz, yalnızca alanlar kaydedilir.</p>
        </div>

        <div className="card card-pad">
          <div className="font-bold">Elle eklenen ilanlar ({list.length})</div>
          {list.length ? (
            <ul className="list-none m-0 p-0 mt-2 divide-y divide-[var(--line)]">
              {list.map((m) => (
                <li key={m.id} className="py-2.5 flex items-center justify-between gap-3 small">
                  <span className="min-w-0">
                    <b>{villages.find((v) => v.slug === m.village_slug)?.name}</b> · {m.area_m2.toLocaleString("tr-TR")} m² · {m.price_try.toLocaleString("tr-TR")} TL{m.ada ? ` · ${m.ada}/${m.parsel}` : ""}
                  </span>
                  <button type="button" className="tiny font-bold muted hover:text-[var(--r-ink)]" onClick={async () => { if (!confirm("Bu ilan silinsin mi?")) return; await fetch(`/api/admin/ilan?id=${m.id}`, { method: "DELETE" }); setList(list.filter((x) => x.id !== m.id)); }}>Sil</button>
                </li>
              ))}
            </ul>
          ) : <p className="small muted mt-2 mb-0">Henüz yok.</p>}
          <p className="tiny muted mt-3 mb-0">Kaydedilenler bir sonraki “Yeniden yayınla” ile sitede görünür.</p>
        </div>
      </div>

      <form onSubmit={save} className="card card-pad space-y-3">
        <div className="flex items-center justify-between"><div className="font-bold">2. Kontrol et ve kaydet</div>{ppm2 && <span className="badge badge-soft tabular">{ppm2.toLocaleString("tr-TR")} TL/m²</span>}</div>
        <div className="grid sm:grid-cols-2 gap-2">
          <label className="field"><span className="tiny font-bold muted">Köy *</span>
            <select className="select" required value={f.village} onChange={(e) => set("village", e.target.value)}><option value="">Seçin</option>{villages.map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}</select>
          </label>
          <label className="field"><span className="tiny font-bold muted">Kategori</span>
            <select className="select" value={f.category} onChange={(e) => set("category", e.target.value)}>{[["tarla", "Tarla"], ["bag-bahce", "Bağ-Bahçe"], ["arsa", "Arsa"], ["arazi", "Arazi"]].map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
          </label>
          <label className="field"><span className="tiny font-bold muted">Fiyat (TL) *</span><input className="input" inputMode="numeric" required value={f.priceTry} onChange={(e) => set("priceTry", e.target.value.replace(/\D/g, ""))} /></label>
          <label className="field"><span className="tiny font-bold muted">Alan (m²) *</span><input className="input" inputMode="numeric" required value={f.areaM2} onChange={(e) => set("areaM2", e.target.value.replace(/\D/g, ""))} /></label>
          <label className="field"><span className="tiny font-bold muted">Ada</span><input className="input" inputMode="numeric" value={f.ada} onChange={(e) => set("ada", e.target.value.replace(/\D/g, ""))} /></label>
          <label className="field"><span className="tiny font-bold muted">Parsel</span><input className="input" inputMode="numeric" value={f.parsel} onChange={(e) => set("parsel", e.target.value.replace(/\D/g, ""))} /></label>
          <label className="field"><span className="tiny font-bold muted">Tapu</span>
            <select className="select" value={f.tapu} onChange={(e) => set("tapu", e.target.value)}><option value="">Bilinmiyor</option><option value="mustakil">Müstakil</option><option value="hisseli">Hisseli</option></select>
          </label>
          <label className="field"><span className="tiny font-bold muted">İmar</span><input className="input" value={f.imar} onChange={(e) => set("imar", e.target.value)} placeholder="Tarla" /></label>
          <label className="field"><span className="tiny font-bold muted">İlan tarihi</span><input type="date" className="input" value={f.listingDate} onChange={(e) => set("listingDate", e.target.value)} /></label>
          <label className="field"><span className="tiny font-bold muted">Kimden</span>
            <select className="select" value={f.kimden} onChange={(e) => set("kimden", e.target.value)}><option value="">Bilinmiyor</option><option value="sahibi">Sahibinden</option><option value="emlakci">Emlakçıdan</option></select>
          </label>
        </div>
        <label className="field"><span className="tiny font-bold muted">Başlık</span><input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} /></label>
        <label className="field"><span className="tiny font-bold muted">Orijinal ilan linki</span><input className="input" value={f.url} onChange={(e) => set("url", e.target.value)} /></label>
        <label className="field"><span className="tiny font-bold muted">Özellikler (virgülle)</span><input className="input" value={f.features} onChange={(e) => set("features", e.target.value)} placeholder="Elektrik Hattı, Yolu Açılmış" /></label>
        <label className="check !text-ink"><input type="checkbox" checked={f.takas} onChange={(e) => set("takas", e.target.checked)} /> Takaslı</label>
        <ErrorNote message={err ?? undefined} />
        {saved && <Success title={saved} />}
        <button className="btn btn-ink w-full" disabled={busy === "save"}>{busy === "save" ? "Kaydediliyor…" : "İlanı kaydet"}</button>
      </form>
    </div>
  );
}
