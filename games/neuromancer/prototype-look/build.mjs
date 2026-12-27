/* PROTOTYPE, throwaway: puts the real rules (sim/), the engine's shell.css and the game's frame.css into page.src.html, so
   ../prototype-look.html is one self-contained file. Run: node games/neuromancer/prototype-look/build.mjs */
import fs from 'node:fs';
const at = p => new URL(p, import.meta.url), read = p => fs.readFileSync(at(p), 'utf8');
const strip = s => s.replace(/^import .*$/gm, '').replace(/^export \{.*$/gm, '').replace(/^export (?=const|function)/gm, '');
const names = s => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
const wrap = (name, src, head = '', more = '') => `const ${name}=(()=>{${head}\n${strip(src)}\nreturn {${names(src).join(',')}${more}}})();\n`;
const r = read('../sim/rng.js'), g = read('../sim/grid.js'), i = read('../sim/index.js');
const sim = wrap('RNG', r) + 'const TUNE=' + read('../sim/tuning.js').replace(/^[\s\S]*?export default /, '') +
  wrap('GRID', g.replace('export const N=1,E=2,S=4,W=8;', 'const N=1,E=2,S=4,W=8;'), 'const {rng}=RNG;') +
  wrap('SIM', i, 'const T=TUNE,{stream}=RNG,{makeGrid,gridSeed,live,touches,solved,creepPick,rot1}=GRID;', ',tuning:T');
const out = read('page.src.html').replace('/*SHELL_CSS*/', () => read('../../engine/shell.css') + read('../frame.css')).replace('/*SIM*/', () => sim);
fs.writeFileSync(at('../prototype-look.html'), out);
console.log('prototype-look.html', Math.round(out.length / 1024) + ' KB');
