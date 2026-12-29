// node measure.cjs [theme ...] : each sound's length, loudness, peak and making time; then, for each moment, which themes lie closest to
// each other in tone, on a phone's small speaker. It cannot say how a sound sounds; only the author's ear can.
const fs = require('fs'), src = ['kit', 'network', 'foundry', 'biomech', 'simple', 'seven'].map(f => fs.readFileSync(`${__dirname}/${f}.js`, 'utf8')).join('\n');
const {themes, make, loud, room, filt, SR, VARIANTS} = new Function(src + ';return {themes:[network,foundry,neon,glass,biomech,synapse,coolant,plague,hollow,station],make,loud,room,filt,SR,VARIANTS}')();
const only = process.argv.slice(2), NAMES = Object.keys(themes[0].simple).filter(n => n !== 'spin');
for (const t of themes) { const miss = NAMES.filter(n => !t.simple[n]); if (miss.length) console.log('MISSING', t.id, miss.join()); }
for (const t of themes) {
  if (only.length && !only.includes(t.id)) continue;
  let ms = 0; console.log('\n' + t.id);
  for (const n of NAMES) for (const v of VARIANTS[n] ? [0, VARIANTS[n] - 1] : [0]) {
    const a = performance.now(), b = make(t, n, v, 1.5, true), d = performance.now() - a; ms += d;
    let p = 0, bad = 0, hot = 0, last = 0; b.forEach((x, i) => { if (!isFinite(x)) bad++; p = Math.max(p, Math.abs(x)); if (Math.abs(x) > .01) last = i; if (Math.abs(x) > .75) hot++; });
    console.log(`${n}${v || ''}`.padEnd(10), (b.length / SR).toFixed(2) + 's', 'heard', (last / SR).toFixed(2), 'loud', loud(b).toFixed(3), 'peak', p.toFixed(2), d.toFixed(0) + 'ms', hot > b.length * .03 ? 'SQUASHED ' + (hot / b.length * 100).toFixed(0) + '%' : '', bad ? 'BAD ' + bad : '');
  }
  console.log('total ms', ms.toFixed(0), 'room', (room(t.room)[0].length / SR).toFixed(2));
}
/* Tone in 14 bands and 6 slices of time, in dB, level removed: a rough picture of what the ear compares. */
const BANDS = Array.from({length: 14}, (_, i) => 230 * Math.pow(1.36, i));
function picture(b) {
  const T = 6, n = Math.min(b.length, SR * 1.5), out = [];
  for (const f of BANDS) { const x = b.slice(0, n); filt(x, 'bp', f, 3); for (let s = 0; s < T; s++) { let e = 0; const a = Math.floor(n * (s / T) ** 1.5), z = Math.floor(n * ((s + 1) / T) ** 1.5); for (let i = a; i < z; i++) e += x[i] * x[i]; out.push(10 * Math.log10(e / (z - a) + 1e-7)); } }
  const m = Math.max(...out); return out.map(v => Math.max(-40, v - m));
}
console.log('\nclosest pairs (smaller = more alike)');
for (const n of ['release', 'lock', 'join', 'crack', 'grid', 'brk', 'creep', 'arm', 'burn', 'beat']) {
  const ps = themes.map(t => picture(make(t, n, n === 'join' ? 4 : 0, 1.5, true))), prs = [];
  for (let i = 0; i < 10; i++) for (let j = 0; j < i; j++) prs.push([Math.sqrt(ps[i].reduce((s, v, k) => s + (v - ps[j][k]) ** 2, 0) / ps[i].length), themes[j].id + '/' + themes[i].id]);
  prs.sort((a, b) => a[0] - b[0]); console.log(n.padEnd(8), prs.slice(0, 5).map(([d, p]) => d.toFixed(1) + ' ' + p).join('  '), ' median', prs[22][0].toFixed(1));
}
