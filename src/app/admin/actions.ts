"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import { update, type Table } from "@/lib/store";

const COOKIE = "pr_admin";

function sig() {
  const pw = process.env.ADMIN_PASSWORD ?? "";
  return crypto.createHmac("sha256", (process.env.TOKEN_SECRET || "gelistirme") + pw).update("admin").digest("base64url");
}

export async function isAdmin() {
  if (!process.env.ADMIN_PASSWORD) return false;
  return (await cookies()).get(COOKIE)?.value === sig();
}

export async function login(_: unknown, form: FormData) {
  const pw = String(form.get("password") ?? "");
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return { error: "ADMIN_PASSWORD ortam değişkeni tanımlı değil." };
  const a = Buffer.from(crypto.createHash("sha256").update(pw).digest());
  const b = Buffer.from(crypto.createHash("sha256").update(real).digest());
  if (!crypto.timingSafeEqual(a, b)) return { error: "Şifre yanlış." };
  (await cookies()).set(COOKIE, sig(), { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 14, path: "/" });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/admin");
}

const ALLOWED: Record<string, { table: Table; patch: Record<string, unknown> }> = {
  islendi: { table: "link_checks", patch: { status: "islendi" } },
  cozuldu: { table: "listing_flags", patch: { resolved: true } },
  dogrulandi: { table: "sale_reports", patch: { verified: true } },
  bilirkisi_onayla: { table: "experts", patch: { status: "onayli" } },
  bilirkisi_reddet: { table: "experts", patch: { status: "reddedildi" } },
  sikayet_kapat: { table: "expert_complaints", patch: { resolved: true } },
};

export async function act(form: FormData) {
  if (!(await isAdmin())) throw new Error("Yetkisiz");
  const a = ALLOWED[String(form.get("action"))];
  const id = String(form.get("id"));
  if (!a || !id) return;
  await update(a.table, { id }, a.patch);
  redirect("/admin");
}
