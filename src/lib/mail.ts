import "server-only";
import { siteConfig } from "./config";

/** E-posta gönderimi: Resend (ücretsiz katman). Anahtar yoksa konsola yazar. */
export async function sendMail(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM || "Parsel Rehberi <bulten@parselrehberi.com>";
  if (!key) {
    console.log(`[e-posta: RESEND_API_KEY yok, gönderilmedi] → ${subject}\n${html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 400)}`);
    return { sent: false };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from, to, subject, html }),
  });
  if (!res.ok) throw new Error(`E-posta gönderilemedi (${res.status})`);
  return { sent: true };
}

export function mailLayout(title: string, body: string) {
  return `<!doctype html><html lang="tr"><body style="margin:0;background:#f4f6f3;font-family:-apple-system,Segoe UI,Arial,sans-serif;color:#16231c">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<div style="font-weight:800;font-size:18px">Parsel <i style="font-family:Georgia,serif;color:#9a5512">Rehberi</i></div>
<div style="background:#fff;border:1px solid #dfe5e1;border-radius:18px;padding:24px;margin-top:16px">
<h1 style="font-size:22px;margin:0 0 12px">${title}</h1>${body}</div>
<p style="font-size:12px;color:#5d6d64;margin-top:16px">${siteConfig.url}</p></div></body></html>`;
}

export function mailButton(href: string, text: string) {
  return `<p style="margin:20px 0"><a href="${href}" style="background:#16231c;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:700;display:inline-block">${text}</a></p>`;
}
