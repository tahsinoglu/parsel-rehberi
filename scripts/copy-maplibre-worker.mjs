// MapLibre worker dosyasını public/ altına kopyalar (Turbopack worker'ı paketleyemiyor).
import fs from "node:fs";
const src = "node_modules/maplibre-gl/dist/";
const dst = "public/vendor/maplibre/";
fs.mkdirSync(dst, { recursive: true });
for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) if (fs.existsSync(src + f)) fs.copyFileSync(src + f, dst + f);
