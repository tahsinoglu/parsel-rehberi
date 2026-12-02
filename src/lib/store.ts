/**
 * Kullanıcı katkıları ve abonelikler için depolama.
 * - SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY varsa: Supabase (ham tablolara yalnızca servis anahtarı erişir).
 * - Yoksa: yerel JSONL dosyaları (.yerel-veri/). Geliştirme içindir; Vercel'de kalıcı değildir.
 * Kişisel veri (e-posta) hiçbir zaman herkese açık uçlardan dönmez.
 */
import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Table =
  | "subscribers" | "alerts" | "field_answers" | "sale_reports" | "listing_flags" | "link_checks" | "contact_messages"
  | "experts" | "expert_complaints" | "expert_reveals" | "expert_votes"
  | "users" | "follows" | "notifications" | "posts" | "post_votes" | "post_reports" | "manual_listings" | "announcements";

let sb: SupabaseClient | null | undefined;
function supa(): SupabaseClient | null {
  if (sb !== undefined) return sb;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  sb = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return sb;
}

export const storeKind = () => (supa() ? "supabase" : "yerel");

const LOCAL_DIR = process.env.VERCEL ? "/tmp/yerel-veri" : path.join(process.cwd(), ".yerel-veri");
function localFile(t: Table) {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  return path.join(LOCAL_DIR, `${t}.jsonl`);
}
function readLocal<T>(t: Table): T[] {
  const f = localFile(t);
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as T);
}
function writeLocalAll<T>(t: Table, rows: T[]) {
  fs.writeFileSync(localFile(t), rows.map((r) => JSON.stringify(r)).join("\n") + (rows.length ? "\n" : ""));
}

export async function insert<T extends Record<string, unknown>>(t: Table, row: T): Promise<T & { id: string; created_at: string }> {
  const full = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row };
  const s = supa();
  if (s) {
    const { error } = await s.from(t).insert(full);
    if (error) throw new Error(error.message);
  } else {
    fs.appendFileSync(localFile(t), JSON.stringify(full) + "\n");
  }
  return full;
}

export async function select<T>(t: Table, match: Record<string, unknown> = {}): Promise<T[]> {
  const s = supa();
  if (s) {
    let q = s.from(t).select("*");
    for (const [k, v] of Object.entries(match)) q = q.eq(k, v as string);
    const { data, error } = await q.order("created_at", { ascending: false }).limit(1000);
    if (error) throw new Error(error.message);
    return (data ?? []) as T[];
  }
  return readLocal<T & Record<string, unknown>>(t)
    .filter((r) => Object.entries(match).every(([k, v]) => r[k] === v))
    .reverse() as T[];
}

export async function update(t: Table, match: Record<string, unknown>, patch: Record<string, unknown>) {
  const s = supa();
  if (s) {
    let q = s.from(t).update(patch);
    for (const [k, v] of Object.entries(match)) q = q.eq(k, v as string);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return;
  }
  const rows = readLocal<Record<string, unknown>>(t).map((r) =>
    Object.entries(match).every(([k, v]) => r[k] === v) ? { ...r, ...patch } : r,
  );
  writeLocalAll(t, rows);
}

export async function remove(t: Table, match: Record<string, unknown>) {
  const s = supa();
  if (s) {
    let q = s.from(t).delete();
    for (const [k, v] of Object.entries(match)) q = q.eq(k, v as string);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return;
  }
  writeLocalAll(t, readLocal<Record<string, unknown>>(t).filter((r) => !Object.entries(match).every(([k, v]) => r[k] === v)));
}

/** Onay / çıkış bağlantıları için imzalı belirteç (e-posta adresini açık taşımaz). */
export function signToken(payload: string) {
  const secret = process.env.TOKEN_SECRET || "gelistirme-gizli-anahtari";
  const body = Buffer.from(payload).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url").slice(0, 22);
  return `${body}.${sig}`;
}
export function verifyToken(token: string): string | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const secret = process.env.TOKEN_SECRET || "gelistirme-gizli-anahtari";
  const good = crypto.createHmac("sha256", secret).update(body).digest("base64url").slice(0, 22);
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  return Buffer.from(body, "base64url").toString();
}

// Basit hız sınırı (bellek içi; tek sunucu için yeterli)
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max = 8, windowMs = 60_000) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length <= max;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
