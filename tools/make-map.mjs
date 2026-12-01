// Builds assets/img/map.svg: a land-only outline (no borders) in a Mercator projection.
// Data: Natural Earth 1:50m land (public domain), read from the world-atlas package.
// Run from a folder where d3-geo, topojson-client and world-atlas are installed:
//   node tools/make-map.mjs <path-to-node_modules-parent> assets/img/map.svg
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(process.argv[2].replace(/\/?$/, '/'));
const { geoMercator, geoPath } = require('d3-geo');
const { feature } = require('topojson-client');

// Map frame. Keep in step with _includes/map.html.
const LON0 = -11, LON1 = 58, LAT0 = 23, LAT1 = 65, W = 2000;
const K = W / (LON1 - LON0);                                   // units per degree of longitude
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
const H = Math.round((merc(LAT1) - merc(LAT0)) * K);

const topo = JSON.parse(readFileSync(require.resolve('world-atlas/land-50m.json')));
const land = feature(topo, topo.objects.land);
const proj = geoMercator().scale(K * 180 / Math.PI).translate([-LON0 * K, merc(LAT1) * K]).clipExtent([[-40, -40], [W + 40, H + 40]]).precision(0.3);

// Collect rings, round to whole units, simplify, write compact relative paths.
const rings = []; let cur = null;
const ctx = { beginPath() {}, moveTo(x, y) { cur = [[x, y]]; rings.push(cur); }, lineTo(x, y) { cur.push([x, y]); }, closePath() {}, arc() {} };
geoPath(proj, ctx)(land);
const area = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let max = 0, idx = -1;
    const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len; if (d > max) { max = d; idx = i; } }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
let d = '';
for (const ring of rings) {
  if (area(ring) < 14) continue;
  const pts = simplify(ring, 1.1).map(([x, y]) => [Math.round(x), Math.round(y)]).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
  if (pts.length < 3) continue;
  d += `M${pts[0][0]} ${pts[0][1]}l`;
  for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1]; d += (i > 1 && dx >= 0 ? ' ' : '') + dx + (dy >= 0 ? ' ' : '') + dy; }
  d += 'z';
}
let grid = '';
for (let lon = 0; lon <= 50; lon += 10) grid += `M${Math.round((lon - LON0) * K)} 0v${H}`;
for (let lat = 30; lat <= 60; lat += 10) grid += `M0 ${Math.round((merc(LAT1) - merc(lat)) * K)}h${W}`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><path fill="#1B2B46" stroke="#34496E" stroke-width="2" stroke-linejoin="round" d="${d}"/><path fill="none" stroke="#fff" stroke-opacity=".055" stroke-width="2" d="${grid}"/></svg>\n`;
writeFileSync(process.argv[3], svg);
console.log(JSON.stringify({ W, H, K, mercTop: merc(LAT1), bytes: svg.length }));
