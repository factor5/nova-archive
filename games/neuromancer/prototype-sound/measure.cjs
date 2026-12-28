// node measure.cjs : each sound's length, making time, loudness, peak and brightness. It cannot say how it sounds.
const fs = require('fs'), src = ['kit', 'network', 'foundry', 'biomech'].map(f => fs.readFileSync(`${__dirname}/${f}.js`, 'utf8')).join('\n');
const {themes, make, loud, room, SR, VARIANTS} = new Function(src + ';return {themes:[network,foundry,biomech],make,loud,room,SR,VARIANTS}')();
for (const t of themes) {
  let ms = 0; console.log('\n' + t.id);
  for (const n of Object.keys(t.make)) for (const v of VARIANTS[n] ? [0, VARIANTS[n] - 1] : [0]) {
    const a = performance.now(), b = make(t, n, v, 1.6), d = performance.now() - a; ms += d;
    let p = 0, bad = 0, zc = 0, last = 0; b.forEach((x, i) => { if (!isFinite(x)) bad++; p = Math.max(p, Math.abs(x)); if (x * b[i - 1] < 0) zc++; if (Math.abs(x) > .01) last = i; });
    console.log(`${n}${v || ''}`.padEnd(10), (b.length / SR).toFixed(2) + 's', 'heard', (last / SR).toFixed(2), 'loud', loud(b).toFixed(3), 'peak', p.toFixed(2), 'zc/s', String(Math.round(zc / b.length * SR)).padStart(5), d.toFixed(0) + 'ms', bad ? 'BAD ' + bad : '');
  }
  console.log('total ms', ms.toFixed(0), 'room', room(t.room)[0].length / SR);
}
