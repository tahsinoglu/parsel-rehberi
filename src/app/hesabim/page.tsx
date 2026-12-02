import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Page } from "@/components/Page";
import { currentUser } from "@/lib/auth";
import { select } from "@/lib/store";
import { getVillage, getParcel, listingForParcel } from "@/lib/data";
import { RELATIONS } from "@/lib/experts";
import { AccountClient, type ExpertRow, type NoteRow } from "./AccountClient";

export const metadata: Metadata = { title: "Hesabım", robots: { index: false } };

export default async function HesabimPage() {
  const u = await currentUser();
  if (!u) redirect("/giris?next=/hesabim");
  const [follows, notes, experts] = await Promise.all([
    select<{ target: string }>("follows", { user_id: u.id }),
    select<NoteRow>("notifications", { user_id: u.id }),
    select<ExpertRow>("experts", { user_id: u.id }),
  ]);
  const followItems = follows.map((f) => {
    const [kind, id] = f.target.split(":");
    if (kind === "koy") return { target: f.target, label: getVillage(id)?.name ?? id, sub: "Köy", href: `/kocaeli/kandira/${id}` };
    const l = listingForParcel(id);
    return { target: f.target, label: l ? `${l.villageName} ${l.ada}/${l.parsel}` : id, sub: getParcel(id) ? "Parsel" : "Parsel (sınır bekleniyor)", href: `/parsel/${id}` };
  });
  return (
    <Page>
      <section className="wrap pt-12 pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="eyebrow">Hesabım</div>
            <h1 className="t-1 mt-2">{u.name ?? u.email}</h1>
            <p className="small muted mt-1 mb-0">{u.email}{u.role === "admin" ? " · yönetici" : ""}{experts.some((e) => e.status === "onayli") ? " · köy bilirkişisi" : ""}</p>
          </div>
          <div className="flex gap-2">
            {u.role === "admin" && <Link href="/admin" className="btn btn-ink btn-sm">Yönetim paneli</Link>}
            <form action="/api/cikis" method="post"><button className="btn btn-line btn-sm">Çıkış</button></form>
          </div>
        </div>
        <AccountClient
          user={{ name: u.name, notify: u.notify }}
          follows={followItems}
          notes={notes.slice(0, 60)}
          experts={experts.map((e) => ({ ...e, villageName: getVillage(e.village_slug)?.name ?? e.village_slug, relationLabel: RELATIONS[e.relation] ?? e.relation }))}
        />
      </section>
    </Page>
  );
}
