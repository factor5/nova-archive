/* PROTOTYPE, throwaway: puts the real rules (sim/), the engine's shell.css and the game's frame.css into one self-contained page.
   Round 1: page.src.html -> ../prototype-look.html. Round 2: page2.src.html + engine.js + theme-*.js -> ../prototype-look-2.html.
   Run: node games/neuromancer/prototype-look/build.mjs */
import fs from 'node:fs';
const at = p => new URL(p, import.meta.url), read = p => fs.readFileSync(at(p), 'utf8');
const strip = s => s.replace(/^import .*$/gm, '').replace(/^export \{.*$/gm, '').replace(/^export (?=const|function)/gm, '');
const names = s => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
const wrap = (name, src, head = '', more = '') => `const ${name}=(()=>{${head}\n${strip(src)}\nreturn {${names(src).join(',')}${more}}})();\n`;
const r = read('../sim/rng.js'), g = read('../sim/grid.js'), i = read('../sim/index.js');
const sim = wrap('RNG', r) + 'const TUNE=' + read('../sim/tuning.js').replace(/^[\s\S]*?export default /, '') +
  wrap('GRID', g.replace('export const N=1,E=2,S=4,W=8;', 'const N=1,E=2,S=4,W=8;'), 'const {rng}=RNG;') +
  wrap('SIM', i, 'const T=TUNE,{stream}=RNG,{makeGrid,gridSeed,live,touches,solved,creepPick,rot1}=GRID;', ',tuning:T');
const shell = read('../../engine/shell.css') + read('../frame.css');
const save = (file, parts) => {
  let out = read(parts.page); for (const [k, v] of Object.entries(parts.put)) out = out.replace(`/*${k}*/`, () => v);
  fs.writeFileSync(at('../' + file), out); console.log(file, Math.round(out.length / 1024) + ' KB');
};
save('prototype-look.html', {page: 'page.src.html', put: {SHELL_CSS: shell, SIM: sim}});
const ids = ['network', 'foundry', 'neon', 'glass', 'biomech', 'synapse', 'coolant', 'plague', 'sewer', 'hollow', 'station'].filter(id => fs.existsSync(at(`theme-${id}.js`)));   // the order in the switch
save('prototype-look-2.html', {page: 'page2.src.html', put: {SHELL_CSS: shell, SIM: sim, THEME_CSS: ids.map(id => fs.existsSync(at(`theme-${id}.css`)) ? read(`theme-${id}.css`) : '').join('\n'),
  THEME_LIST: `const THEME_LIST=${JSON.stringify(Object.fromEntries(ids.map(id => [id, 1])))};`, ENGINE: read('engine.js'), THEMES: ids.map(id => `{\n${read(`theme-${id}.js`)}\n}`).join('\n')}});
