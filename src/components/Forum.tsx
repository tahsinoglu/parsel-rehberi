"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "./Icon";
import { ErrorNote } from "./forms";
import { useSession } from "./session";
import { POST_KINDS, timeAgo, type PublicPost } from "@/lib/forum";

const KIND_STYLE: Record<string, string> = { soru: "badge-soft", bilgi: "badge-ucuz", uyari: "badge-ortalama" };

function Composer({ village, parentId, onDone, compact = false }: { village: string; parentId?: string; onDone: () => void; compact?: boolean }) {
  const session = useSession();
  const path = usePathname();
  const [kind, setKind] = useState("soru");
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (session && !session.user)
    return (
      <div className={`rounded-[16px] bg-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${compact ? "mt-2" : ""}`}>
        <span className="small">Yazmak için giriş yapın. Şifre yok; e-postanıza bağlantı gelir.</span>
        <Link href={`/giris?next=${encodeURIComponent(path + "#sohbet")}`} className="btn btn-ink btn-sm shrink-0">Giriş yap</Link>
      </div>
    );
  const needName = session?.user && !session.user.name;
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/forum", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ village, kind, body, parentId, name }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error ?? "Gönderilemedi.");
    setBody("");
    onDone();
  }
  return (
    <form onSubmit={send} className={`card p-4 space-y-3 ${compact ? "mt-2 !rounded-[16px]" : ""}`}>
      {!parentId && (
        <div className="seg" role="group" aria-label="Mesaj türü">
          {Object.entries(POST_KINDS).map(([k, t]) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{t}</button>
          ))}
        </div>
      )}
      {needName && (
        <label className="field"><span className="tiny font-bold muted">Görünen adınız (ör. Ayşe K.)</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></label>
      )}
      <label className="sr-only" htmlFor={`msg-${parentId ?? "yeni"}`}>Mesaj</label>
      <textarea
        id={`msg-${parentId ?? "yeni"}`}
        className="textarea !min-h-[96px]"
        placeholder={parentId ? "Yanıtınız" : kind === "soru" ? "Ör. Köy yolu kışın kapanıyor mu? Yukarı mevkide su var mı?" : kind === "bilgi" ? "Köy hakkında bildiğiniz bir şey" : "Diğerlerinin bilmesi gereken bir durum"}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={1500}
        required
      />
      <ErrorNote message={err ?? undefined} />
      <div className="flex items-center justify-between gap-3">
        <span className="tiny muted">Telefon numarası ve link paylaşılamaz. Satış ilanı yazmayın.</span>
        <button className="btn btn-ink btn-sm shrink-0" disabled={busy || body.trim().length < 10}>{busy ? "Gönderiliyor…" : parentId ? "Yanıtla" : "Paylaş"}</button>
      </div>
    </form>
  );
}

function PostView({ p, village, onChange, isReply = false }: { p: PublicPost; village: string; onChange: () => void; isReply?: boolean }) {
  const [replying, setReplying] = useState(false);
  const [voted, setVoted] = useState(false);
  const [reported, setReported] = useState(false);
  const session = useSession();
  return (
    <div className={isReply ? "pl-4 border-l-2 border-line" : ""}>
      <div className="flex items-start gap-3">
        <span className={`grid place-items-center ${isReply ? "w-8 h-8 text-[13px]" : "w-10 h-10"} rounded-full ${p.expert ? "bg-[var(--accent-soft)] text-accent-ink" : "bg-soft text-ink"} font-extrabold shrink-0`}>{p.author.charAt(0)}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <b className="text-[15px]">{p.author}</b>
            {p.expert && <span className="badge badge-accent !text-[11px]"><Icon name="shield" size={11} /> Köy bilirkişisi</span>}
            {!isReply && <span className={`badge ${KIND_STYLE[p.kind] ?? "badge-soft"} !text-[11px]`}>{POST_KINDS[p.kind]}</span>}
            <span className="tiny muted">{timeAgo(p.createdAt)}</span>
          </div>
          <p className="mt-1 mb-0 whitespace-pre-line text-[15.5px] leading-relaxed">{p.body}</p>
          <div className="mt-1.5 flex items-center gap-4 tiny font-bold muted">
            {!isReply && <button type="button" onClick={() => setReplying((r) => !r)} className="hover:text-ink min-h-[36px]">Yanıtla</button>}
            <button
              type="button"
              disabled={voted}
              onClick={async () => {
                if (!session?.user) return;
                setVoted(true);
                await fetch("/api/forum/oy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: p.id }) });
              }}
              className="hover:text-ink min-h-[36px] inline-flex items-center gap-1 disabled:text-[var(--g-ink)]"
              title={session?.user ? "Faydalı" : "Oy vermek için giriş yapın"}
            >
              <Icon name="heart" size={13} /> {p.votes + (voted ? 1 : 0) || ""} Faydalı
            </button>
            <button
              type="button"
              disabled={reported}
              onClick={async () => {
                setReported(true);
                await fetch("/api/forum/rapor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: p.id, reason: "uygunsuz" }) });
              }}
              className="hover:text-[var(--r-ink)] min-h-[36px]"
            >
              {reported ? "Bildirildi" : "Bildir"}
            </button>
          </div>
          {replying && <Composer village={village} parentId={p.id} compact onDone={() => { setReplying(false); onChange(); }} />}
        </div>
      </div>
      {p.replies && p.replies.length > 0 && (
        <div className="mt-3 ml-5 space-y-3">
          {p.replies.map((r) => <PostView key={r.id} p={r} village={village} onChange={onChange} isReply />)}
        </div>
      )}
    </div>
  );
}

/** Köy sayfasındaki sohbet bölümü */
export function VillageForum({ village, villageName }: { village: string; villageName: string }) {
  const [posts, setPosts] = useState<PublicPost[] | null>(null);
  const [filter, setFilter] = useState("");
  const load = useCallback(() => {
    fetch(`/api/forum?koy=${village}`).then((r) => r.json()).then((j) => setPosts(j.posts ?? [])).catch(() => setPosts([]));
  }, [village]);
  useEffect(load, [load]);
  const shown = (posts ?? []).filter((p) => !filter || p.kind === filter).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
      <div>
        {posts === null ? (
          <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="skeleton h-[90px]" />)}</div>
        ) : posts.length ? (
          <>
            <div className="seg mb-4" role="group" aria-label="Filtre">
              {[["", "Tümü"], ...Object.entries(POST_KINDS)].map(([k, t]) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                  {t} <span className="tiny opacity-70">{(posts ?? []).filter((p) => !k || p.kind === k).length}</span>
                </button>
              ))}
            </div>
            <ul className="list-none m-0 p-0 space-y-5">
              {shown.map((p) => <li key={p.id} className="anim-up"><PostView p={p} village={village} onChange={load} /></li>)}
            </ul>
          </>
        ) : (
          <div className="rounded-[18px] border-[1.5px] border-dashed border-line p-6 text-center">
            <div className="font-bold">{villageName} sohbeti henüz boş</div>
            <p className="small muted mt-1 mb-0">İlk soruyu siz sorun; köyü takip edenlere ve bilirkişilere bildirim gider.</p>
          </div>
        )}
      </div>
      <div className="lg:sticky lg:top-[calc(var(--header-h)+70px)]">
        <Composer village={village} onDone={load} />
      </div>
    </div>
  );
}

/** /forum: tüm köylerden son mesajlar */
export function LatestPosts({ names }: { names: Record<string, string> }) {
  const [posts, setPosts] = useState<PublicPost[] | null>(null);
  useEffect(() => {
    fetch("/api/forum").then((r) => r.json()).then((j) => setPosts(j.posts ?? [])).catch(() => setPosts([]));
  }, []);
  if (posts === null) return <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-[90px]" />)}</div>;
  if (!posts.length) return <p className="muted">Henüz mesaj yok. Bir köy sayfasına gidip ilk soruyu sorabilirsiniz.</p>;
  return (
    <ul className="list-none m-0 p-0 space-y-3">
      {posts.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).map((p) => (
        <li key={p.id}>
          <Link href={`/kocaeli/kandira/${p.village}#sohbet`} transitionTypes={["nav-forward"]} className="card card-hover block p-4 no-underline">
            <div className="flex flex-wrap items-center gap-2 tiny font-bold">
              <span className="text-accent-ink">{names[p.village] ?? p.village}</span>
              <span className={`badge ${KIND_STYLE[p.kind] ?? "badge-soft"} !text-[11px]`}>{POST_KINDS[p.kind]}</span>
              {p.expert && <span className="badge badge-accent !text-[11px]">Köy bilirkişisi</span>}
              <span className="muted font-semibold">{p.author} · {timeAgo(p.createdAt)}</span>
            </div>
            <p className="m-0 mt-1.5 line-clamp-2">{p.body}</p>
            {p.replies && p.replies.length > 0 && <div className="tiny muted mt-1.5">{p.replies.length} yanıt</div>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
