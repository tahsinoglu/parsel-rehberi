/** Basit coğrafi hesaplar (metre ↔ derece, alan, kenar orta noktaları). */
const R = 6371008.8;
export const mPerDegLat = 111_320;
export const mPerDegLon = (lat: number) => 111_320 * Math.cos((lat * Math.PI) / 180);

export function offset(lon: number, lat: number, dx: number, dy: number): [number, number] {
  return [lon + dx / mPerDegLon(lat), lat + dy / mPerDegLat];
}

/** Halka alanı (m², küresel yaklaşım) */
export function ringArea(ring: number[][]): number {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    area += ((x2 - x1) * Math.PI) / 180 * (2 + Math.sin((y1 * Math.PI) / 180) + Math.sin((y2 * Math.PI) / 180));
  }
  return Math.abs((area * R * R) / 2);
}

export function centroid(ring: number[][]): [number, number] {
  let x = 0, y = 0;
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) { x += ring[i][0]; y += ring[i][1]; }
  return [x / n, y / n];
}

/** En uzun n kenarın orta noktası, merkezden dışarı `push` metre kaydırılmış. */
export function edgeProbePoints(ring: number[][], n = 6, push = 10): [number, number][] {
  const [cx, cy] = centroid(ring);
  const edges = [] as { len: number; mid: [number, number] }[];
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    const dx = (x2 - x1) * mPerDegLon(cy);
    const dy = (y2 - y1) * mPerDegLat;
    edges.push({ len: Math.hypot(dx, dy), mid: [(x1 + x2) / 2, (y1 + y2) / 2] });
  }
  edges.sort((a, b) => b.len - a.len);
  return edges.slice(0, n).map(({ mid }) => {
    const vx = (mid[0] - cx) * mPerDegLon(cy);
    const vy = (mid[1] - cy) * mPerDegLat;
    const d = Math.hypot(vx, vy) || 1;
    return offset(mid[0], mid[1], (vx / d) * push, (vy / d) * push);
  });
}
