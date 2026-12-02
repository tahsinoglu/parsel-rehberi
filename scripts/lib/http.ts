import { jitter } from "./files";

export const USER_AGENT = process.env.SCRAPER_USER_AGENT || "ParselRehberiBot/0.1 (+haftalik dusuk hacimli tarama; iletisim: site/iletisim)";

let requestCount = 0;
export const requests = () => requestCount;

/** Basit GET: zaman aşımı + 2 tekrar. Robot kontrolü aşmaya yönelik hiçbir şey yapmaz. */
export async function getText(url: string, opts: { accept?: string; retries?: number } = {}): Promise<{ status: number; text: string }> {
  const retries = opts.retries ?? 2;
  for (let i = 0; ; i++) {
    requestCount++;
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 25_000);
      const res = await fetch(url, {
        headers: { "user-agent": USER_AGENT, accept: opts.accept ?? "text/html,application/json;q=0.9", "accept-language": "tr-TR,tr;q=0.9" },
        signal: ctl.signal,
      });
      clearTimeout(t);
      const text = await res.text();
      if (res.status >= 500 && i < retries) { await jitter(1500, 3000); continue; }
      return { status: res.status, text };
    } catch (e) {
      if (i >= retries) throw e;
      await jitter(1500, 3000);
    }
  }
}

export async function getJson<T>(url: string): Promise<T | null> {
  const { status, text } = await getText(url, { accept: "application/json" });
  if (status === 404 || status === 204 || !text.trim()) return null;
  if (status >= 400) throw new Error(`HTTP ${status} ${url}`);
  return JSON.parse(text) as T;
}
