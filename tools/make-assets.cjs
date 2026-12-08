// Regenerates the images and the media kit PDF.
//   1. Build and serve the site, for example:  jekyll build && (cd _site && python3 -m http.server 4173)
//   2. node tools/make-assets.cjs http://127.0.0.1:4173
//   3. python3 tools/clean-pdf.py assets/war-monitor-media-kit.pdf
// Needs Playwright with Chromium.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const base = process.argv[2] || 'http://127.0.0.1:4173';

(async () => {
  // Set CHROME to a Chrome or Chromium binary to use that instead of Playwright's own.
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});

  // Share image, 1200 x 630.
  let page = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage();
  await page.goto('file://' + path.join(__dirname, 'share.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'assets/img/share.png') });

  // Icons from favicon.svg.
  const svg = fs.readFileSync(path.join(root, 'assets/img/favicon.svg'), 'utf8');
  const png = async (size, square) => {
    const p = await (await browser.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })).newPage();
    const art = square ? svg.replace('rx="14"', 'rx="0"') : svg;
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${art}`);
    return p.screenshot({ omitBackground: !square });
  };
  fs.writeFileSync(path.join(root, 'assets/img/apple-touch-icon.png'), await png(180, true));
  const sizes = [16, 32, 48];
  const imgs = [];
  for (const s of sizes) imgs.push(await png(s, false));
  const head = Buffer.alloc(6 + 16 * imgs.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4);
  let off = head.length;
  imgs.forEach((b, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(sizes[i], e); head.writeUInt8(sizes[i], e + 1); head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(b.length, e + 8); head.writeUInt32LE(off, e + 12);
    off += b.length;
  });
  fs.writeFileSync(path.join(root, 'favicon.ico'), Buffer.concat([head, ...imgs]));

  // Media kit, one A4 page.
  page = await (await browser.newContext()).newPage();
  await page.goto(base + '/media-kit/', { waitUntil: 'networkidle' });
  // The site font is a variable font. Chromium can only embed those in a PDF as drawn shapes,
  // which some PDF viewers render with stray lines. For the PDF, swap in fixed-weight copies.
  const face = (file, weight, family) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'fonts', file)).toString('base64')}) format("woff2")}`;
  await page.addStyleTag({ content: [
    face('archivo-pdf-300.woff2', 300, 'Archivo PDF'), face('archivo-pdf-400.woff2', 400, 'Archivo PDF'), face('archivo-pdf-500.woff2', 500, 'Archivo PDF'),
    face('archivo-pdf-600.woff2', 600, 'Archivo PDF'), face('archivo-pdf-700.woff2', 700, 'Archivo PDF'),
    // Only the sans-serif text changes. The serif (Newsreader) files are already fixed-weight.
    '.kit{--sans:"Archivo PDF",Arial,sans-serif;font-family:var(--sans)}',
    '.kit *{font-stretch:normal!important}',
  ].join('\n') });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.pdf({ path: path.join(root, 'assets/war-monitor-media-kit.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });

  await browser.close();
  console.log('done');
})();
