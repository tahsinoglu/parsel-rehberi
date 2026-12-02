"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { insert, remove, select, update, type Table } from "@/lib/store";
import { getVillage } from "@/lib/data";
import { notifyFollowers } from "@/lib/notify";
import { AVAILABILITY, RELATIONS, TOPICS, normalizePhone } from "@/lib/experts";
import { ek } from "@/lib/text";

const back = () => revalidatePath("/admin");

/** Basit durum değişiklikleri */
const QUICK: Record<string, { table: Table; patch: Record<string, unknown> }> = {
  islendi: { table: "link_checks", patch: { status: "islendi" } },
  cozuldu: { table: "listing_flags", patch: { resolved: true } },
  dogrulandi: { table: "sale_reports", patch: { verified: true } },
  sikayet_kapat: { table: "expert_complaints", patch: { resolved: true } },
  mesaj_gizle: { table: "posts", patch: { status: "gizli" } },
  mesaj_yayinla: { table: "posts", patch: { status: "yayinda" } },
  rapor_kapat: { table: "post_reports", patch: { resolved: true } },
};

export async function act(form: FormData) {
  await requireAdmin();
  const a = QUICK[String(form.get("action"))];
  const id = String(form.get("id") ?? "");
  if (a && id) await update(a.table, { id }, a.patch);
  if (form.get("action") === "mesaj_sil" && id) await remove("posts", { id });
  back();
}

/** Bilirkişi: durum + alan düzenleme */
export async function saveExpert(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id"));
  const [e] = await select<{ id: string; status: string; village_slug: string; name: string }>("experts", { id });
  if (!e) return;
  const status = String(form.get("status") ?? e.status);
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const patch: Record<string, unknown> = {
    name: String(form.get("name") ?? "").slice(0, 40) || e.name,
    relation: String(form.get("relation")) in RELATIONS ? form.get("relation") : undefined,
    available: String(form.get("available")) in AVAILABILITY ? form.get("available") : null,
    note: String(form.get("note") ?? "").slice(0, 200) || null,
    topics: form.getAll("topics").map(String).filter((t) => t in TOPICS),
    status: ["bekliyor", "onayli", "askida", "reddedildi"].includes(status) ? status : e.status,
  };
  if (phone) patch.phone = phone;
  Object.keys(patch).forEach((k) => patch[k] === undefined && delete patch[k]);
  await update("experts", { id }, patch);
  // Yeni onaylanan bilirkişiyi köyü takip edenlere duyur
  if (e.status !== "onayli" && patch.status === "onayli") {
    const v = getVillage(e.village_slug);
    if (v) await notifyFollowers([`koy:${v.slug}`], { type: "bilirkisi", title: `${ek(v.name, "da")} yeni gönüllü bilirkişi`, body: `${patch.name} artık ${ek(v.name, "a")} dair sorularınızı ücretsiz yanıtlıyor.`, url: `/kocaeli/kandira/${v.slug}#bilirkisi` });
  }
  back();
}

/** Köy duyurusu: takipçilere bildirim */
export async function announce(form: FormData) {
  await requireAdmin();
  const v = getVillage(String(form.get("village") ?? ""));
  const title = String(form.get("title") ?? "").trim().slice(0, 120);
  const body = String(form.get("body") ?? "").trim().slice(0, 800);
  if (!v || !title) return;
  const n = await notifyFollowers([`koy:${v.slug}`], { type: "duyuru", title: `${v.name}: ${title}`, body, url: `/kocaeli/kandira/${v.slug}` });
  await insert("announcements", { village_slug: v.slug, title, body, recipients: n });
  back();
}

/** Vercel deploy hook ile yeniden yayın (elle eklenen ilanlar ve yeni veri için) */
export async function redeploy() {
  await requireAdmin();
  const hook = process.env.VERCEL_DEPLOY_HOOK_URL;
  if (hook) await fetch(hook, { method: "POST" });
  back();
}
