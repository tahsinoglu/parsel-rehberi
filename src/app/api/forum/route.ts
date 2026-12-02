import { NextResponse } from "next/server";
import { currentUser, publicName } from "@/lib/auth";
import { insert, rateLimit, select, update } from "@/lib/store";
import { getVillage } from "@/lib/data";
import { POST_KINDS, checkPostBody, type PublicPost } from "@/lib/forum";
import { notifyFollowers } from "@/lib/notify";
import { displayName } from "@/lib/experts";
import { ek } from "@/lib/text";

type Row = { id: string; village_slug: string; user_id: string; author: string; is_expert: boolean; kind: string; body: string; parent_id: string | null; status: string; created_at: string };

async function toPublic(rows: Row[]): Promise<PublicPost[]> {
  const votes = await select<{ post_id: string }>("post_votes");
  const pub = (r: Row): PublicPost => ({
    id: r.id, village: r.village_slug, author: r.author, expert: !!r.is_expert, kind: r.kind, body: r.body, parentId: r.parent_id,
    createdAt: r.created_at, votes: votes.filter((v) => v.post_id === r.id).length,
  });
  const top = rows.filter((r) => !r.parent_id).map(pub);
  for (const t of top) t.replies = rows.filter((r) => r.parent_id === t.id).map(pub).sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  return top;
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const slug = sp.get("koy");
  const rows = (await select<Row>("posts", slug ? { village_slug: slug, status: "yayinda" } : { status: "yayinda" }));
  const posts = await toPublic(rows);
  return NextResponse.json({ posts: slug ? posts : posts.slice(0, 40) }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Yazmak için giriş yapın." }, { status: 401 });
  if (!rateLimit("forum:" + u.id, 5, 600_000)) return NextResponse.json({ error: "Kısa sürede çok fazla mesaj. Biraz bekleyin." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const v = getVillage(String(b.village ?? ""));
  if (!v) return NextResponse.json({ error: "Köy bulunamadı" }, { status: 404 });
  const body = String(b.body ?? "").trim();
  const err = checkPostBody(body);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const kind = b.kind in POST_KINDS ? b.kind : "soru";
  // İlk mesajda görünen ad
  let user = u;
  if (!u.name) {
    const name = String(b.name ?? "").trim();
    if (name.length < 2) return NextResponse.json({ error: "Görünen adınızı yazın.", needName: true }, { status: 400 });
    await update("users", { id: u.id }, { name: name.slice(0, 60) });
    user = { ...u, name: name.slice(0, 60) };
  }
  let parent: Row | undefined;
  if (b.parentId) {
    [parent] = await select<Row>("posts", { id: String(b.parentId) });
    if (!parent || parent.village_slug !== v.slug) return NextResponse.json({ error: "Yanıtlanan mesaj bulunamadı." }, { status: 404 });
  }
  const experts = await select<{ user_id: string; village_slug: string; status: string }>("experts", { user_id: u.id, village_slug: v.slug, status: "onayli" });
  const row = await insert("posts", {
    village_slug: v.slug, user_id: u.id, author: user.name ? displayName(user.name) : publicName(user), is_expert: experts.length > 0,
    kind, body, parent_id: parent?.id ?? null, status: "yayinda",
  });
  const url = `/kocaeli/kandira/${v.slug}#sohbet`;
  await notifyFollowers([`koy:${v.slug}`], { type: "yorum", title: `${ek(v.name, "da")} yeni ${parent ? "yanıt" : POST_KINDS[kind].toLocaleLowerCase("tr-TR")}`, body: body.slice(0, 160), url }, u.id);
  if (parent && parent.user_id !== u.id) await insert("notifications", { user_id: parent.user_id, type: "yorum", title: "Mesajınıza yanıt geldi", body: body.slice(0, 160), url, read: false, emailed: false });
  return NextResponse.json({ ok: true, id: row.id });
}
