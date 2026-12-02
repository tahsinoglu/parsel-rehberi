/** Kural motoru: config/rules.yaml → sonuç listesi. Saf fonksiyon (istemcide de çalışır). */

export type Result = "evet" | "hayir" | "izne_bagli" | "belirsiz";
export type Threshold = { deger: number | null; durum?: string; aciklama: string; kaynak?: string };
export type Cond = {
  tapu?: "mustakil" | "hisseli";
  nitelik_in?: string[];
  yerlesik?: "evet" | "hayir";
  alan_lt?: string; alan_gte?: string; aile_alan_lt?: string; aile_alan_gte?: string;
};
export type Rule = { kosul: Cond; sonuc: Result; not: string; kaynak: string; dogrulandi: boolean };
export type Item = { key: string; baslik: string; aciklama: string; kurallar: Rule[]; varsayilan: Omit<Rule, "kosul"> };
export type RuleSet = { genel_not: string; esikler: Record<string, Threshold>; sonuclar: Item[] };

export type Facts = {
  nitelik?: string | null; // tarla, bahce, dikili, zeytinlik, findiklik, ...
  alan?: number | null;
  tapu?: "mustakil" | "hisseli" | null;
  aileAlan?: number | null;
  yerlesik?: "evet" | "hayir" | "bilmiyorum" | null;
};

export type Evaluated = { key: string; baslik: string; aciklama: string; sonuc: Result; not: string; kaynak: string; dogrulandi: boolean; bekleyenEsik?: string };

/** Koşul: true / false / null (değerlendirilemez: eşik doğrulanmamış ya da bilgi yok) */
function check(c: Cond, f: Facts, rs: RuleSet): { ok: boolean | null; pending?: string } {
  const parts: (boolean | null)[] = [];
  let pending: string | undefined;
  if (c.tapu) parts.push(f.tapu ? f.tapu === c.tapu : null);
  if (c.nitelik_in) parts.push(f.nitelik ? c.nitelik_in.includes(f.nitelik) : null);
  if (c.yerlesik) parts.push(f.yerlesik && f.yerlesik !== "bilmiyorum" ? f.yerlesik === c.yerlesik : null);
  const num = (val: number | null | undefined, key: string | undefined, lt: boolean) => {
    if (!key) return;
    const t = rs.esikler[key];
    if (!t || t.deger == null) { pending = key; parts.push(null); return; }
    if (val == null) { parts.push(null); return; }
    parts.push(lt ? val < t.deger : val >= t.deger);
  };
  num(f.alan, c.alan_lt, true);
  num(f.alan, c.alan_gte, false);
  num(f.aileAlan, c.aile_alan_lt, true);
  num(f.aileAlan, c.aile_alan_gte, false);
  if (parts.some((p) => p === false)) return { ok: false };
  if (parts.some((p) => p === null)) return { ok: null, pending };
  return { ok: true };
}

export function evaluate(rs: RuleSet, f: Facts): Evaluated[] {
  return rs.sonuclar.map((it) => {
    for (const r of it.kurallar) {
      const { ok, pending } = check(r.kosul, f, rs);
      if (ok === true) return { key: it.key, baslik: it.baslik, aciklama: it.aciklama, sonuc: r.sonuc, not: r.not, kaynak: r.kaynak, dogrulandi: r.dogrulandi };
      if (ok === null && pending && r.sonuc === "hayir") {
        // Eşik doğrulanmadığı için "hayır" denemiyor: belirsiz olarak işaretle
        const t = rs.esikler[pending];
        return { key: it.key, baslik: it.baslik, aciklama: it.aciklama, sonuc: "belirsiz", not: `${t.aciklama} henüz doğrulanmadı; bu yüzden kesin bir şey söyleyemiyoruz. ${it.varsayilan.not}`, kaynak: t.kaynak ?? r.kaynak, dogrulandi: false, bekleyenEsik: pending };
      }
    }
    const d = it.varsayilan;
    return { key: it.key, baslik: it.baslik, aciklama: it.aciklama, sonuc: d.sonuc, not: d.not, kaynak: d.kaynak, dogrulandi: d.dogrulandi };
  });
}

export const RESULT_LABEL: Record<Result, string> = { evet: "Evet", hayir: "Hayır", izne_bagli: "İzne bağlı", belirsiz: "Belirsiz" };

export function nitelikKey(n: string | null | undefined): string | null {
  if (!n) return null;
  const s = n.toLocaleLowerCase("tr-TR");
  if (s.includes("zeytin")) return "zeytinlik";
  if (s.includes("fındık")) return "findiklik";
  if (s.includes("bağ") || s.includes("bahçe")) return "bahce";
  if (s.includes("dikili")) return "dikili";
  if (s.includes("tarla")) return "tarla";
  return "diger";
}
