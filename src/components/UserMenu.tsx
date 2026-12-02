"use client";
import Link from "next/link";
import { useSession } from "./session";
import { Icon } from "./Icon";

/** Başlıktaki kullanıcı alanı: bildirim zili + hesap ya da "Giriş" */
export function UserMenu() {
  const s = useSession();
  if (!s) return <span className="w-[44px]" aria-hidden="true" />;
  if (!s.user)
    return (
      <Link href="/giris" className="btn btn-ghost btn-sm !px-3 font-bold">Giriş</Link>
    );
  const initial = (s.user.name ?? s.user.email).charAt(0).toLocaleUpperCase("tr-TR");
  return (
    <div className="flex items-center gap-1">
      <Link href="/hesabim#bildirimler" className="btn btn-ghost btn-sm !px-2.5 relative" aria-label={`Bildirimler${s.unread ? `, ${s.unread} okunmamış` : ""}`}>
        <Icon name="bell" size={19} />
        {s.unread > 0 && <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-[#1d1206] text-[11px] font-extrabold grid place-items-center anim-pop">{s.unread > 9 ? "9+" : s.unread}</span>}
      </Link>
      <Link href={s.user.role === "admin" ? "/admin" : "/hesabim"} className="grid place-items-center w-9 h-9 rounded-full bg-ink text-[var(--bg)] font-extrabold text-[14px] no-underline" aria-label="Hesabım" title={s.user.role === "admin" ? "Yönetim paneli" : "Hesabım"}>
        {initial}
      </Link>
    </div>
  );
}
