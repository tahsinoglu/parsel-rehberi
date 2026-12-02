"use client";
import { useEffect, useState } from "react";

export type Session = { user: { email: string; name: string | null; role: string } | null; follows: string[]; unread: number };

let cache: Session | null = null;
let pending: Promise<Session> | null = null;
const subs = new Set<(s: Session) => void>();

export function loadSession(force = false): Promise<Session> {
  if (cache && !force) return Promise.resolve(cache);
  if (!pending || force)
    pending = fetch("/api/takip", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => (cache = { user: j.user ?? null, follows: j.follows ?? [], unread: j.unread ?? 0 }))
      .catch(() => (cache = { user: null, follows: [], unread: 0 }))
      .finally(() => { subs.forEach((f) => f(cache!)); pending = null; });
  return pending;
}

export function setSession(s: Session) {
  cache = s;
  subs.forEach((f) => f(s));
}

/** Oturum bilgisi (kullanıcı, takipler, okunmamış bildirim) — tüm bileşenler arasında paylaşılır */
export function useSession() {
  const [s, setS] = useState<Session | null>(cache);
  useEffect(() => {
    subs.add(setS);
    loadSession();
    return () => { subs.delete(setS); };
  }, []);
  return s;
}
