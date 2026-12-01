// Builds the two maps from Natural Earth 1:50m data (public domain), read from the world-atlas package.
//   _includes/theatre-map.html   the wide home page map, with labels
//   assets/img/map-wide.svg      the same wide map as a file, for the banner on the other pages
//   assets/img/map.svg           the smaller framed map used by the share image
//
// Run from the repository root, giving a folder where d3-geo, topojson-client and world-atlas are installed:
//   node tools/make-map.mjs <folder-that-holds-node_modules>
//
// What the maps show. No national borders are drawn. Three areas are filled:
//   Ukraine      its internationally recognised territory. The source data draws Crimea as part of
//                Russia, so this script moves that polygon to Ukraine.
//   Europe       the European countries in view, plus Turkey and the South Caucasus. Not Russia or Belarus.
//   Middle East  Egypt, the Levant, Iraq, Iran and the Arabian Peninsula.
// Change the lists below to change the areas.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(process.argv[2].replace(/\/?$/, '/'));
const { geoMercator, geoPath, geoCentroid } = require('d3-geo');
const { feature, merge } = require('topojson-client');

const EUROPE = ['Albania', 'Andorra', 'Armenia', 'Austria', 'Azerbaijan', 'Belgium', 'Bosnia and Herz.', 'Bulgaria', 'Croatia', 'Cyprus', 'N. Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Faeroe Is.', 'Finland', 'France', 'Georgia', 'Germany', 'Greece', 'Guernsey', 'Hungary', 'Iceland', 'Ireland', 'Isle of Man', 'Italy', 'Jersey', 'Kosovo', 'Latvia', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Macedonia', 'Malta', 'Moldova', 'Monaco', 'Montenegro', 'Netherlands', 'Norway', 'Poland', 'Portugal', 'Romania', 'San Marino', 'Serbia', 'Slovakia', 'Slovenia', 'Spain', 'Sweden', 'Switzerland', 'Turkey', 'United Kingdom', 'Vatican', 'Åland'];
const MIDDLE_EAST = ['Bahrain', 'Egypt', 'Iran', 'Iraq', 'Israel', 'Jordan', 'Kuwait', 'Lebanon', 'Oman', 'Palestine', 'Qatar', 'Saudi Arabia', 'Syria', 'United Arab Emirates', 'Yemen'];

// Labels on the home page map. side: which side of the dot the name sits. minor: hidden on small screens.
const CITIES = [
  { name: 'London', lat: 51.51, lon: -0.13, side: 'l' }, { name: 'Paris', lat: 48.86, lon: 2.35, minor: true }, { name: 'Berlin', lat: 52.52, lon: 13.4 },
  { name: 'Warsaw', lat: 52.23, lon: 21.01, side: 'a', minor: true }, { name: 'Rome', lat: 41.9, lon: 12.5, side: 'l', minor: true }, { name: 'Kyiv', lat: 50.45, lon: 30.52, on: 'ua', minor: true },
  { name: 'Moscow', lat: 55.75, lon: 37.62 }, { name: 'Ankara', lat: 39.93, lon: 32.86 }, { name: 'Baghdad', lat: 33.31, lon: 44.37, minor: true },
  { name: 'Tehran', lat: 35.69, lon: 51.39, side: 'l' }, { name: 'Cairo', lat: 30.04, lon: 31.24, side: 'l' },
];
// Sea and area names are centred on these points.
const SEAS = [
  { name: 'North Sea', lat: 56.1, lon: 3.1 }, { name: 'Baltic<br>Sea', lat: 56.7, lon: 19.3, minor: true }, { name: 'Black Sea', lat: 43.3, lon: 34.4 },
  { name: 'Mediterranean Sea', lat: 35.2, lon: 18.4 },
];
const REGIONS = [
  { name: 'Ukraine', cls: 'ua', lat: 48.95, lon: 32.9 }, { name: 'Europe', cls: 'eu', lat: 47.2, lon: 14.2 }, { name: 'Middle East', cls: 'me', lat: 29.0, lon: 43.2 },
];

const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-50m.json')));
const landTopo = JSON.parse(readFileSync(require.resolve('world-atlas/land-50m.json')));
const geoms = topo.objects.countries.geometries;
const byName = n => geoms.filter(g => n.includes(g.properties.name));
const russia = geoms.find(g => g.properties.name === 'Russia');
const crimea = russia.arcs.map(arcs => ({ type: 'Polygon', arcs })).find(g => { const c = geoCentroid(feature(topo, g)); return c[0] > 32 && c[0] < 37 && c[1] > 44 && c[1] < 46.5; });
if (!crimea) throw new Error('Crimea polygon not found in the source data');
const shapes = {
  land: feature(landTopo, landTopo.objects.land),
  eu: merge(topo, byName(EUROPE)),
  me: merge(topo, byName(MIDDLE_EAST)),
  ua: merge(topo, [geoms.find(g => g.properties.name === 'Ukraine'), crimea]),
};

const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;

function frame({ lon0, lon1, lat0, lat1, W, dropWestOf }) {
  const K = W / (lon1 - lon0), H = Math.round((merc(lat1) - merc(lat0)) * K);
  const proj = geoMercator().scale(K * 180 / Math.PI).translate([-lon0 * K, merc(lat1) * K]).clipExtent([[-40, -40], [W + 40, H + 40]]).precision(0.3);
  const xOf = lon => (lon - lon0) * K;
  const area = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const simplify = (pts, tol) => {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    // A ring can start and end on the same point. Split it at the point furthest from the start,
    // or the whole ring would collapse.
    let far = 0, farD = -1;
    for (let i = 1; i < pts.length - 1; i++) { const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d > farD) { farD = d; far = i; } }
    keep[far] = 1;
    const stack = [[0, far], [far, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop(); let max = 0, idx = -1;
      const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len; if (d > max) { max = d; idx = i; } }
      if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  };
  const path = shape => {
    const rings = []; let cur = null;
    geoPath(proj, { beginPath() {}, moveTo(x, y) { cur = [[x, y]]; rings.push(cur); }, lineTo(x, y) { cur.push([x, y]); }, closePath() {}, arc() {} })(shape);
    let d = '';
    for (const ring of rings) {
      if (area(ring) < 14) continue;
      if (dropWestOf !== undefined && Math.max(...ring.map(p => p[0])) < xOf(dropWestOf)) continue;   // islands and coasts west of the view
      const pts = simplify(ring, 1.1).map(([x, y]) => [Math.round(x), Math.round(y)]).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
      if (pts.length < 3) continue;
      d += `M${pts[0][0]} ${pts[0][1]}l`;
      for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1]; d += (i > 1 && dx >= 0 ? ' ' : '') + dx + (dy >= 0 ? ' ' : '') + dy; }
      d += 'z';
    }
    return d;
  };
  const grid = fromLon => {
    let g = '';
    for (let lon = Math.ceil(fromLon / 10) * 10; lon < lon1; lon += 10) g += `M${Math.round(xOf(lon))} 0v${H}`;
    for (let lat = Math.ceil(lat0 / 10) * 10; lat < lat1; lat += 10) g += `M${Math.round(xOf(fromLon))} ${Math.round((merc(lat1) - merc(lat)) * K)}H${W}`;
    return g;
  };
  const pct = ({ lat, lon }) => `left:${((lon - lon0) / (lon1 - lon0) * 100).toFixed(2)}%;top:${((merc(lat1) - merc(lat)) / (merc(lat1) - merc(lat0)) * 100).toFixed(2)}%`;
  return { W, H, path, grid, pct, paths: Object.fromEntries(Object.entries(shapes).map(([k, s]) => [k, path(s)])) };
}

// 1. Home page map. Wide, with open ocean on the left for the headline. Styled by assets/css/site.css.
const hero = frame({ lon0: -75, lon1: 62, lat0: 21, lat1: 64.2, W: 2740, dropWestOf: -11.8 });
const li = (cls, o, inner) => `<li class="${cls}${o.side === 'l' ? ' tm-l' : ''}${o.side === 'a' ? ' tm-a' : ''}${o.minor ? ' tm-minor' : ''}" style="${hero.pct(o)}">${inner}</li>`;
const html = `{%- comment -%} Made by tools/make-map.mjs. Do not edit by hand. {%- endcomment -%}
<svg class="tm" viewBox="0 0 ${hero.W} ${hero.H}" role="img" aria-label="Map of Europe and the Middle East. Ukraine is highlighted as the centre of our coverage. Europe and the Middle East are shaded.">
<path class="tm-land" d="${hero.paths.land}"/>
<path class="tm-eu" d="${hero.paths.eu}"/>
<path class="tm-me" d="${hero.paths.me}"/>
<path class="tm-ua" d="${hero.paths.ua}"/>
</svg>
<ul class="tm-labels" aria-hidden="true">
${SEAS.map(s => li('tm-sea', s, s.name)).join('\n')}
${REGIONS.map(r => li(`tm-reg tm-reg--${r.cls}`, r, r.name)).join('\n')}
${CITIES.map(c => li(`tm-city${c.on ? ' tm-city--' + c.on : ''}`, c, `<i></i>${c.name}`)).join('\n')}
</ul>
`;
writeFileSync('_includes/theatre-map.html', html);

// The same wide map as a file, for the banner at the top of the other pages.
const wide = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${hero.W} ${hero.H}"><g stroke-linejoin="round" stroke-width="1"><path vector-effect="non-scaling-stroke" fill="#141E33" stroke="#26364F" d="${hero.paths.land}"/><path vector-effect="non-scaling-stroke" fill="#2A4170" stroke="#090F1A" d="${hero.paths.eu}"/><path vector-effect="non-scaling-stroke" fill="#5A4350" stroke="#090F1A" d="${hero.paths.me}"/><path vector-effect="non-scaling-stroke" fill="#F7AC3E" stroke="#090F1A" d="${hero.paths.ua}"/></g></svg>\n`;
writeFileSync('assets/img/map-wide.svg', wide);

// 2. Framed map for the share image. Same areas in quieter tones.
const box = frame({ lon0: -11, lon1: 58, lat0: 23, lat1: 65, W: 2000 });
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box.W} ${box.H}"><g stroke-linejoin="round" stroke-width="2"><path fill="#17243C" stroke="#2C3E5F" d="${box.paths.land}"/><path fill="#22365C" stroke="#0D1524" d="${box.paths.eu}"/><path fill="#3B3344" stroke="#0D1524" d="${box.paths.me}"/><path fill="#4A4032" stroke="#F7AC3E" stroke-opacity=".75" d="${box.paths.ua}"/></g><path fill="none" stroke="#fff" stroke-opacity=".05" stroke-width="2" d="${box.grid(-11)}"/></svg>\n`;
writeFileSync('assets/img/map.svg', svg);
console.log(JSON.stringify({ hero: [hero.W, hero.H, html.length], box: [box.W, box.H, svg.length] }));
