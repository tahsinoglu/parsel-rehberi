import { NextResponse, type NextRequest } from "next/server";

/**
 * Yayında kalıcı depo (Supabase) yoksa yazma işlemlerini nazikçe kapatır:
 * Vercel'in geçici diskine yazılan hesap/mesaj/başvuru kaybolacağı için kullanıcıyı yanıltmayalım.
 */
export function proxy(req: NextRequest) {
  const durable = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!durable && process.env.VERCEL && req.method !== "GET") {
    return NextResponse.json({ error: "Bu özellik çok yakında açılıyor. Şimdilik bültene kaydolabilir ya da köyleri inceleyebilirsiniz." }, { status: 503 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/api/:path*"] };
