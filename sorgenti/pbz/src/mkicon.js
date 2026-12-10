const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const out = process.argv[2];
  const html = (size, mask) => `<!doctype html><html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@900&text=%E5%BD%B1&display=block"><style>
  html,body{margin:0;width:${size}px;height:${size}px;background:#0d0f13}
  .bg{position:absolute;inset:0;background:radial-gradient(circle at 30% 25%,#1e232b,#0d0f13 70%)}
  .seal{position:absolute;left:${mask ? 22 : 12}%;top:${mask ? 22 : 12}%;width:${mask ? 56 : 76}%;height:${mask ? 56 : 76}%;background:#c8321f;border-radius:${size * 0.09}px;display:grid;place-items:center;box-shadow:inset 0 0 0 ${size * 0.018}px rgba(255,255,255,.28)}
  .seal span{font-family:"Noto Serif SC";font-weight:900;color:#f8f4ec;font-size:${size * (mask ? 0.40 : 0.54)}px;line-height:1;transform:translateY(-2%)}
  </style></head><body><div class="bg"></div><div class="seal"><span>影</span></div></body></html>`;
  for (const [name, size, mask] of [['icon-512.png', 512, false], ['icon-192.png', 192, false], ['icon-maskable-512.png', 512, true], ['apple-touch-icon.png', 180, false]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(html(size, mask), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const ok = await p.evaluate(() => document.fonts.check('900 40px "Noto Serif SC"', '影'));
    await p.screenshot({ path: out + '/' + name });
    console.log(name, 'font ok:', ok);
    await p.close();
  }
  await b.close();
})();
