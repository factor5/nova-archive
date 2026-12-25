// PROTOTYPE, throwaway: builds prototype-hud.html (one file: engine, Phaser, the game, the new HUDs).
// Usage: node prototype-hud.build.mjs <folder with node_modules/esbuild>
import {createRequire} from 'node:module';
import {readFileSync as rd, writeFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), at = f => resolve(here, f);
const esbuild = createRequire(resolve(process.argv[2], 'x.js'))('esbuild');
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw new Error('patch: ' + a); return t.replace(a, () => b); };
const PATCH = {
  // the shell: the game and Phaser bundled in, the styles already in the page
  'engine/shell.js': t => {
    t = swap(t, "import(pkg(g,'game.js')),import(phaser?'./vendor/phaser-4.3.0.mjs':'./vendor/kaplay.mjs')", "import('../dune/game.js'),import('./vendor/phaser-4.3.0.mjs')");
    return swap(t, 'function sheet(href,tag){', "function sheet(){return Promise.resolve(document.createElement('i'));");
  },
  // the game: the prototype's HUD, a handle on the state, and nobody dies
  'dune/game.js': t => {
    t = swap(t, "from './scenes/hud.js'", "from './prototype-hud.js'");
    t = swap(t, '  function send(a) {', '  globalThis.__P = {get: () => s, set: v => { s = v; }, view, area, S, tell: e => pending.push(e)};\n  function send(a) {');
    return swap(t, '    s = r.state;', '    if (r.state.end) { s = globalThis.__spare(s, r.state.end.by); return; }\n    s = r.state;');
  },
  // a worm can be ridden in every level, so the Ride button can be seen in every light
  'sim/index.js': t => swap(t, 'export const hasRide = s => s.level >= 10;', 'export const hasRide = s => true;'),
};
const plugin = {name: 'patch', setup(b) {
  b.onLoad({filter: /\.js$/}, a => {
    const k = Object.keys(PATCH).find(k => a.path.endsWith('/games/' + k) || a.path.endsWith('/dune/' + k));
    return k ? {contents: PATCH[k](rd(a.path, 'utf8')), loader: 'js'} : undefined;
  });
}};
const out = await esbuild.build({entryPoints: [at('prototype-hud.main.js')], bundle: true, format: 'esm', minify: true, charset: 'utf8', write: false, plugins: [plugin], loader: {'.json': 'json'}, logLevel: 'warning', define: {'import.meta.url': '"https://proto.invalid/games/engine/shell.js"'}});
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script').replace(/<!--/g, '<\\!--');
let html = rd(at('prototype-hud.src.html'), 'utf8');
html = swap(html, '__CSS__', rd(at('../engine/shell.css'), 'utf8') + rd(at('frame.css'), 'utf8'));
html = swap(html, '__JS__', js);
writeFileSync(at('prototype-hud.html'), html);
console.log((html.length / 1e6).toFixed(2) + ' MB');
