import "server-only";
import { insert, select } from "./store";
import { mailButton, mailLayout, sendMail } from "./mail";
import { siteConfig } from "./config";
import type { User } from "./auth";

export type Note = { type: "yeni_ilan" | "fiyat_dustu" | "ilandan_kalkti" | "yorum" | "bilirkisi" | "duyuru"; title: string; body: string; url: string };

/**
 * Bir köy/parsel takipçilerine bildirim: site içi her zaman; e-posta yalnızca "anında" tercih edenlere
 * (haftalık özet, haftalık taramadan sonra scripts/bildirim.ts ile gider).
 */
export async function notifyFollowers(targets: string[], note: Note, exceptUserId?: string) {
  const follows = (await Promise.all(targets.map((t) => select<{ user_id: string; target: string }>("follows", { target: t })))).flat();
  const userIds = [...new Set(follows.map((f) => f.user_id))].filter((id) => id !== exceptUserId);
  for (const id of userIds) {
    await insert("notifications", { user_id: id, ...note, read: false, emailed: false });
    const [u] = await select<User>("users", { id });
    if (u?.notify === "aninda") {
      await sendMail(u.email, note.title, mailLayout(note.title, `<p>${note.body}</p>${mailButton(siteConfig.url + note.url, "Görüntüle")}<p style="font-size:12px;color:#5d6d64">Bildirim ayarlarınızı hesabınızdan değiştirebilirsiniz.</p>`)).catch(() => {});
    }
  }
  return userIds.length;
}
