/**
 * Tek giriş sistemi: e-posta bağlantısıyla şifresiz giriş, imzalı çerez oturumu.
 * Roller: kullanıcı (herkes), bilirkişi (onaylı bilirkişi kaydı olan), yönetici (ADMIN_EMAILS).
 */
import "server-only";
import { cookies } from "next/headers";
import { insert, select, signToken, update, verifyToken } from "./store";
import { displayName } from "./experts";

export const SESSION_COOKIE = "pr_oturum";
export const SESSION_DAYS = 60;

export type User = {
  id: string;
  email: string;
  name: string | null;
  role: "kullanici" | "admin";
  notify: "aninda" | "haftalik" | "kapali";
  created_at: string;
};

export function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

export function loginToken(email: string, next: string) {
  return signToken(JSON.stringify({ e: email, n: next, x: Date.now() + 30 * 60_000 }));
}

export function readLoginToken(t: string): { email: string; next: string } | null {
  const raw = verifyToken(t);
  if (!raw) return null;
  try {
    const { e, n, x } = JSON.parse(raw);
    if (Date.now() > x) return null;
    return { email: e, next: typeof n === "string" && n.startsWith("/") ? n : "/hesabim" };
  } catch {
    return null;
  }
}

export async function findOrCreateUser(email: string): Promise<User> {
  const [u] = await select<User>("users", { email });
  const role = adminEmails().includes(email) ? "admin" : "kullanici";
  if (u) {
    if (u.role !== role && role === "admin") await update("users", { id: u.id }, { role });
    return { ...u, role: role === "admin" ? "admin" : u.role };
  }
  return insert("users", { email, name: null, role, notify: "haftalik" }) as unknown as Promise<User>;
}

export async function setSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, signToken(`oturum:${userId}`), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: SESSION_DAYS * 86400, path: "/",
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const c = (await cookies()).get(SESSION_COOKIE)?.value;
  const v = c ? verifyToken(c) : null;
  if (!v?.startsWith("oturum:")) return null;
  const [u] = await select<User>("users", { id: v.slice(7) });
  if (!u) return null;
  return adminEmails().includes(u.email) ? { ...u, role: "admin" } : u;
}

export async function requireAdmin() {
  const u = await currentUser();
  if (u?.role !== "admin") throw new Error("Yetkisiz");
  return u;
}

export function publicName(u: User) {
  return u.name ? displayName(u.name) : u.email.split("@")[0].slice(0, 3) + "…";
}
