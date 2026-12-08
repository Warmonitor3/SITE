// Builds the small locator maps beside the example reports on the home page, from Natural Earth
// 1:10m countries (public domain) in the world-atlas package. Crimea is drawn as part of Ukraine.
//
//   node tools/make-locators.mjs <folder-that-holds-node_modules>
//
// Writes _includes/locator-<id>.svg. The maps are inline SVG, so their text uses the site fonts
// and colours from assets/css/site.css. To add a map, add an entry to MAPS and name its id in
// _data/examples.yml. Places are given as [longitude, latitude].
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(process.argv[2].replace(/\/?$/, '/'));
const { geoMercator, geoPath, geoCentroid } = require('d3-geo');
const { feature, merge } = require('topojson-client');

const W = 1200, H = 800;
const MAPS = [
  { id: 'hostomel', centre: [31.0, 50.75], span: 8.4, focus: 'Ukraine',
    alt: 'Locator map of northern Ukraine, showing Hostomel airport just north-west of Kyiv, with Belarus to the north.',
    countries: [['Belarus', 28.4, 52.15], ['Ukraine', 33.0, 49.35], ['Russia', 34.5, 52.2]],
    places: [
      { name: 'Hostomel airport', at: [30.192, 50.604], focus: true, dx: -16, dy: -18, anchor: 'end' },
      { name: 'Kyiv', at: [30.523, 50.450], capital: true, dx: 18, dy: 10 },
      { name: 'Chornobyl', at: [30.222, 51.276], dx: 16, dy: 9 },
      { name: 'Bila Tserkva', at: [30.131, 49.797], dx: 16, dy: 9 },
    ], water: [] },
  { id: 'mariupol', centre: [36.1, 46.55], span: 8.6, focus: 'Ukraine',
    alt: 'Locator map of south-eastern Ukraine, showing Mariupol on the Sea of Azov, between Donetsk and Crimea.',
    countries: [['Ukraine', 33.6, 48.15], ['Russia', 39.55, 47.75]],
    places: [
      { name: 'Mariupol', at: [37.543, 47.097], focus: true, dx: 18, dy: 30 },
      { name: 'Donetsk', at: [37.803, 48.016], dx: 16, dy: 9 },
      { name: 'Zaporizhzhia', at: [35.140, 47.839], dx: 16, dy: 9 },
      { name: 'Berdiansk', at: [36.789, 46.755], dx: -16, dy: 26, anchor: 'end' },
      { name: 'Crimea', at: [34.25, 45.35], label: true },
    ], water: [['Sea of Azov', 36.35, 46.0], ['Black Sea', 32.4, 44.75]], scale: 'right' },
  { id: 'hormuz', centre: [55.4, 25.6], span: 19.5, focus: null,
    alt: 'Locator map of the Gulf, showing the Strait of Hormuz between Iran and Oman.',
    countries: [['Iran', 55.2, 30.4], ['Saudi Arabia', 47.4, 23.4], ['Oman', 56.9, 20.9], ['UAE', 54.0, 23.45]],
    places: [
      { name: 'Strait of Hormuz', at: [56.45, 26.55], focus: true, dx: 18, dy: -16 },
    ], water: [['The Gulf', 51.3, 27.15], ['Gulf of Oman', 59.4, 24.35], ['Arabian Sea', 61.6, 20.9]] },
];

const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-10m.json')));
const geoms = topo.objects.countries.geometries;
const russia = geoms.find(g => g.properties.name === 'Russia');
const polys = g => g.type === 'Polygon' ? [g.arcs] : g.arcs;
const isCrimea = arcs => { const c = geoCentroid(feature(topo, { type: 'Polygon', arcs })); return c[0] > 32 && c[0] < 37 && c[1] > 44 && c[1] < 46.5; };
const crimea = polys(russia).filter(isCrimea);
if (!crimea.length) throw new Error('Crimea polygon not found');
const shapes = geoms.map(g => {
  const name = g.properties.name;
  if (name === 'Russia') return { name, shape: feature(topo, { type: 'MultiPolygon', arcs: polys(g).filter(a => !isCrimea(a)) }) };
  if (name === 'Ukraine') return { name, shape: merge(topo, [g, ...crimea.map(arcs => ({ type: 'Polygon', arcs }))]) };
  return { name, shape: feature(topo, g) };
});

const nice = km => [1000, 500, 200, 100, 50, 20, 10].find(n => n <= km) || 10;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

for (const m of MAPS) {
  const pxPerDeg = W / m.span;
  const proj = geoMercator().center(m.centre).scale(pxPerDeg * 180 / Math.PI).translate([W / 2, H / 2]).clipExtent([[-10, -10], [W + 10, H + 10]]).precision(0.2);
  const path = geoPath(proj).digits(1);
  const P = ([lon, lat]) => proj([lon, lat]).map(v => Math.round(v * 10) / 10);
  let land = '', focus = '';
  // A shape that d3 reads as wound the wrong way covers the whole sphere and would flood the sea.
  const geoArea = require('d3-geo').geoArea;
  for (const s of shapes) {
    if (geoArea(s.shape) > 2 * Math.PI) continue;
    const d = path(s.shape);
    if (!d) continue;
    if (s.name === m.focus) focus = d; else land += d;
  }
  const out = [];
  out.push(`<svg class="lm" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(m.alt)}">`);
  out.push(`<rect class="lm-sea" width="${W}" height="${H}"/>`);
  out.push(`<path class="lm-land" d="${land}"/>`);
  if (focus) out.push(`<path class="lm-focus" d="${focus}"/>`);
  for (const [name, lon, lat] of m.water) { const [x, y] = P([lon, lat]); out.push(`<text class="lm-water" x="${x}" y="${y}" text-anchor="middle">${esc(name)}</text>`); }
  for (const [name, lon, lat] of m.countries) { const [x, y] = P([lon, lat]); out.push(`<text class="lm-country" x="${x}" y="${y}" text-anchor="middle">${esc(name)}</text>`); }
  for (const p of m.places) {
    const [x, y] = P(p.at);
    if (p.label) { out.push(`<text class="lm-region" x="${x}" y="${y}" text-anchor="middle">${esc(p.name)}</text>`); continue; }
    if (p.focus) out.push(`<circle class="lm-ring" cx="${x}" cy="${y}" r="22"/><circle class="lm-pt lm-pt--focus" cx="${x}" cy="${y}" r="9"/>`);
    else if (p.capital) out.push(`<rect class="lm-pt" x="${x - 7}" y="${y - 7}" width="14" height="14"/>`);
    else out.push(`<circle class="lm-pt" cx="${x}" cy="${y}" r="6.5"/>`);
    out.push(`<text class="lm-place${p.focus ? ' lm-place--focus' : ''}" x="${x + (p.dx || 0)}" y="${y + (p.dy || 0)}" text-anchor="${p.anchor || 'start'}">${esc(p.name)}</text>`);
  }
  // Scale bar, bottom left, or bottom right where the map sets scale: 'right'. Kilometres per pixel at the map's centre latitude.
  const kmPerPx = 111.32 * Math.cos(m.centre[1] * Math.PI / 180) / pxPerDeg;
  const km = nice(170 * kmPerPx), len = Math.round(km / kmPerPx);
  const sx = m.scale === 'right' ? W - 40 - len - 90 : 40;
  out.push(`<g class="lm-scale" transform="translate(${sx} ${H - 40})"><path d="M0 -10V0H${len}V-10"/><text x="${len + 12}" y="0">${km} km</text></g>`);
  out.push('</svg>');
  const svg = out.join('\n') + '\n';
  writeFileSync(`_includes/locator-${m.id}.svg`, `{%- comment -%} Made by tools/make-locators.mjs. Do not edit by hand. {%- endcomment -%}\n` + svg);
  console.log(m.id, svg.length);
}
