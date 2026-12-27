/* PROTOTYPE, throwaway: phone-size screenshots and a play check of ../prototype-look-2.html (run build.mjs first).
   node shot.cjs OUT_DIR 'name|query|script run in the page|wait ms' ...   all shots at once; SIDE=1 for a phone on its side
   node shot.cjs check THEME                                               taps, a hold and a finished grid, through real touches
   In a script every name of engine.js is in reach: solve(), act({type: 'turn', cell: 7}), ui.pace = 30 (freezes a turn midway). */
const {chromium} = require('playwright'), path = require('path');
const url = 'file://' + path.join(__dirname, '../prototype-look-2.html') + '?', [out, ...rest] = process.argv.slice(2);
const viewport = process.env.SIDE ? {width: 844, height: 390} : {width: 390, height: 844};
(async () => {
  const b = await chromium.launch();
  const open = async qs => { const p = await b.newPage({viewport, deviceScaleFactor: 2, hasTouch: true}); p.on('pageerror', e => { console.log('ERR', e.message); process.exitCode = 1; }); await p.goto(url + qs); await p.waitForFunction(() => window.__proto?.ready, null, {timeout: 60000}); return p; };
  const say = (what, ok) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) process.exitCode = 1; };
  if (out !== 'check') await Promise.all(rest.map(async a => { const [name, qs, js, wait] = a.split('|'), p = await open(qs); if (js) await p.evaluate(js); await p.waitForTimeout(Number(wait) || 600); await p.screenshot({path: path.join(out, name + '.png')}); console.log(name, 'baked in', await p.evaluate(() => window.__bakeMs), 'ms'); }));
  else {
    const th = `theme=${rest[0] || 'foundry'}&grid=13`, at = (p, i) => p.evaluate(i => { const l = __proto.layout(), r = document.getElementById('gCanvas').getBoundingClientRect(), n = s.grid.n; return [r.left + l.x0 + (i % n + .5) * l.cs, r.top + l.y0 + (Math.floor(i / n) + .5) * l.cs]; }, i);
    await Promise.all([
      (async () => { const p = await open(th + '&seed=4'); await p.evaluate(() => solve()); await p.waitForFunction(() => s.cores === 1 && s.grid.number === 14 && ready, null, {timeout: 60000}); say('Solve cracks the core and the next grid starts', true); })(),
      (async () => {
        const p = await open(th), [free, lock, m] = await p.evaluate(() => { const c = s.grid.cells, f = c.findIndex(c => !c.lock && !c.black); return [f, c.findIndex(c => c.lock), c[f].m]; });
        await p.touchscreen.tap(...await at(p, free)); say('a tap turns a tile', await p.evaluate(([i, m]) => s.grid.cells[i].m === rotN(m, 1), [free, m]));
        await p.mouse.move(...await at(p, lock)); await p.mouse.down(); await p.waitForFunction(i => !s.grid.cells[i].lock, lock, {timeout: 20000}); await p.mouse.up(); say('a hold breaks a lock', await p.evaluate(() => s.breakers === 2));
        await p.evaluate(i => { for (let k = 0; k < 7; k++) act({type: 'turn', cell: i}); }, free); await p.waitForFunction(() => tiles.every(t => !t.busy && !t.owed), null, {timeout: 30000});
        say('after quick taps the picture matches the rules', await p.evaluate(() => tiles.every((t, i) => !t.kind || rotN(CANON[t.kind], t.rot) === s.grid.cells[i].m)));
      })()]);
  }
  await b.close();
})();
