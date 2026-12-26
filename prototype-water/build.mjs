// PROTOTYPE, throwaway: builds index.html (one file: engine, Phaser, the game, the water and device looks).
// Usage: node build.mjs <folder with node_modules/esbuild>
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
  // the game: a handle on the state, slow motion, and nobody dies
  'dune/game.js': t => {
    t = swap(t, '  function send(a) {', '  globalThis.__P = {get: () => s, set: v => { s = v; }, view, area, S, send: a => send(a), tell: e => pending.push(e)};\n  function send(a) {');
    t = swap(t, '      acc += dt;', '      acc += dt * (globalThis.__slow || 1);');
    return swap(t, '    s = r.state;', '    if (r.state.end) { s = globalThis.__spare(s, r.state.end.by); return; }\n    s = r.state;');
  },
  // the world: look.js draws the water and the device unless today's look is on
  'scenes/world.js': t => {
    t = swap(t, "let scenes = 0;", "import {waterDevice, P as PW} from '../../../prototype-water/look.js';\nlet scenes = 0;");
    t = swap(t, '      this.g = this.add.graphics();', '      this.g = this.add.graphics();\n      this.wd = waterDevice(this, view);');
    t = swap(t, '      this.linesBefore = this.add.graphics();', '      this.linesBefore = this.add.graphics();\n      this.wd.top();');
    t = swap(t, '      this.drawSunk(g, s, blown.sunk);', "      this.wd.draw(s, view.events, li, rm, blown.sunk);\n      if (PW.style === '0') {\n      this.drawSunk(g, s, blown.sunk);");
    return swap(t, '      // the worms: first what lies on the sand', '      }\n      // the worms: first what lies on the sand');
  },
};
const plugin = {name: 'patch', setup(b) {
  b.onLoad({filter: /\.js$/}, a => {
    const k = Object.keys(PATCH).find(k => a.path.endsWith('/games/' + k) || a.path.endsWith('/dune/' + k));
    return k ? {contents: PATCH[k](rd(a.path, 'utf8')), loader: 'js'} : undefined;
  });
}};
const out = await esbuild.build({entryPoints: [at('main.js')], bundle: true, format: 'esm', minify: true, charset: 'utf8', write: false, plugins: [plugin], loader: {'.json': 'json'}, logLevel: 'warning', define: {'import.meta.url': '"https://proto.invalid/games/engine/shell.js"'}});
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script').replace(/<!--/g, '<\\!--');
let html = rd(at('page.src.html'), 'utf8');
html = swap(html, '__CSS__', rd(at('../games/engine/shell.css'), 'utf8') + rd(at('../games/dune/frame.css'), 'utf8'));
html = swap(html, '__JS__', js);
writeFileSync(at('index.html'), html);
console.log((html.length / 1e6).toFixed(2) + ' MB');
