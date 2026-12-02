/**
 * Emlakjet ilan detayı (şartname 3.2): yalnızca JSON-LD'deki Ada, Parsel, Tapu Durumu, İmar Durumu.
 * Açıklama ve fotoğraf alınmaz.
 */
import { getText } from "./lib/http";

export type Detail = { ada: string | null; parsel: string | null; tapu: "mustakil" | "hisseli" | null; imar: string | null };

function prop(html: string, name: string): string | null {
  const re = new RegExp(`"name"\\s*:\\s*"${name}"\\s*,\\s*"value"\\s*:\\s*"([^"]*)"`, "i");
  return html.match(re)?.[1]?.trim() || null;
}

export function parseDetail(html: string): Detail {
  const ada = prop(html, "Ada");
  const parsel = prop(html, "Parsel");
  const tapuRaw = prop(html, "Tapu Durumu");
  const tapu = !tapuRaw ? null : /hisse/i.test(tapuRaw) ? "hisseli" : /müstakil|mustakil/i.test(tapuRaw) ? "mustakil" : null;
  const clean = (s: string | null) => (s && /^\d+$/.test(s.replace(/\s/g, "")) ? s.replace(/\s/g, "") : null);
  return { ada: clean(ada), parsel: clean(parsel), tapu, imar: prop(html, "İmar Durumu") ?? prop(html, "Imar Durumu") };
}

export async function fetchDetail(path: string): Promise<Detail | null> {
  const { status, text } = await getText(`https://www.emlakjet.com${path}`);
  if (status === 404 || status === 410) return null;
  if (status >= 400) throw new Error(`Emlakjet detay ${status}: ${path}`);
  return parseDetail(text);
}
