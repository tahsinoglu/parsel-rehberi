/**
 * Derleme öncesi: yönetim panelinden elle eklenen ilanları Supabase'ten data/manual-listings.json'a çeker.
 * Supabase tanımlı değilse dosyaya dokunmaz. (package.json "build" bunu next build'den önce çalıştırır.)
 */
import { createClient } from "@supabase/supabase-js";
import { writeJson } from "./lib/files";

async function main() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log("pull-db: Supabase yok, data/manual-listings.json olduğu gibi kullanılacak.");
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await sb.from("manual_listings").select("*").eq("status", "yayinda");
  if (error) return console.log("pull-db: okunamadı:", error.message);
  writeJson("data/manual-listings.json", data ?? []);
  console.log(`pull-db: ${data?.length ?? 0} elle eklenmiş ilan.`);
}
main();
