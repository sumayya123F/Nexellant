const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const D = __dirname;
const fonts = { 'Audiowide': 'Audiowide', 'Racing Sans One': 'RacingSansOne', 'Cinzel Decorative': 'CinzelDecorative', 'Pacifico': 'Pacifico', 'Bowlby One': 'BowlbyOne', 'Lilita One': 'LilitaOne', 'Bungee': 'Bungee', 'Baloo 2': 'Baloo2', 'Luckiest Guy': 'LuckiestGuy', 'Righteous': 'Righteous', 'Fredoka': 'Fredoka600', 'Cinzel': 'Cinzel', 'Titan One': 'TitanOne', 'Chewy': 'Chewy' };
const ff = Object.entries(fonts).filter(([n, f]) => fs.existsSync(path.join(D, 'fonts', f + '.woff2'))).map(([n, f]) => `@font-face{font-family:'${n}';src:url(data:font/woff2;base64,${fs.readFileSync(path.join(D, 'fonts', f + '.woff2')).toString('base64')}) format('woff2');${n === 'Baloo 2' ? 'font-weight:800;' : (n === 'Cinzel Decorative' || n === 'Cinzel') ? 'font-weight:900;' : n === 'Fredoka' ? 'font-weight:600;' : ''}}`).join('');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 1 });
  await p.setContent(`<html><head><style>${ff} body{margin:0;background:transparent} svg{display:block}</style></head><body><div id="box"></div><script>${fs.readFileSync(path.join(D, 'gen.js'), 'utf8')}</script></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(async () => { await Promise.all(['Lilita One','Bungee','Luckiest Guy','Titan One','Audiowide','Racing Sans One','Pacifico','Bowlby One'].map(f => document.fonts.load(`40px '${f}'`))); await document.fonts.load("800 40px 'Baloo 2'"); await document.fonts.load("900 40px 'Cinzel Decorative'"); await document.fonts.load("900 40px 'Cinzel'"); await document.fonts.load("600 40px 'Fredoka'"); build(); });
  const only = process.argv[2];
  for (const [k, v] of Object.entries(await p.evaluate(() => Object.fromEntries(Object.entries(LOGOS).map(([k, v]) => [k, Object.keys(v)]))))) {
    if (only && only !== k) continue;
    for (const kind of v) {
      await p.evaluate(([k, kind]) => { document.getElementById('box').innerHTML = LOGOS[k][kind]; }, [k, kind]);
      await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      const el = await p.$('#box svg');
      if (kind === 'logo') { await p.setViewportSize({ width: 1100, height: 800 }); }
      await el.screenshot({ path: path.join(D, 'out', `${k}-${kind}.png`), omitBackground: true });
      if (kind === 'icon') { // 2x for crispness: render a 384 version too
        await p.evaluate(() => { const s = document.querySelector('#box svg'); s.setAttribute('width', 384); s.setAttribute('height', 384); });
        await (await p.$('#box svg')).screenshot({ path: path.join(D, 'out', `${k}-icon2x.png`), omitBackground: true });
      }
    }
  }
  await b.close();
})();
