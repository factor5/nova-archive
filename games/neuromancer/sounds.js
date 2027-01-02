/* Icebreaker: which sound and vibration belongs to which moment (README 9), in the theme's own voice (sounds/index.js), played through
   sounds/player.js. sounds() returns
     events(list)   a frame's events from the simulation (sim/index.js), in order
     frame(now)     what goes on, every frame, also while paused (game.js, goingOn), for the sounds that last or grow
     work()         makes the sounds ahead of time, a little every frame
     shared         the engine's shared sounds in this voice (games/engine/README.md)
     destroy()
   One idea per moment: what happens at once makes one sound, and a small vibration never breaks off a big one. */
import {SOUND} from './tuning.js';
import {VOICES} from './sounds/index.js';
import {PULL, loudAt, stepsOf} from './sounds/kit.js';
import {createPlayer} from './sounds/player.js';

const SMALL = {lock: 1, join: 2};   // the small vibrations, and which goes first; every other one goes before them
const mix = ([a, b], u) => a + (b - a) * u;

/* theme: its value in game.json's setting; still: reduced motion; arming: how long black ICE takes to arm (s). */
export function sounds(audio, {theme, still, arming}) {
  const voice = VOICES[theme], player = createPlayer(audio, voice, arming), play = player.play;
  const vary = () => 1 + (Math.random() * 2 - 1) * SOUND.vary;
  const lasting = {};                      // the sounds that last, while they do: strain, run, arm, bed
  let landings = 0, stones = 0, joined = null;         // as of the last frame; joined null: a new grid, whose first tiles joined on their own
  let run = null;                          // the light's run: its step, its speed, its whole length (s), and whether it has the shard's sound
  let growling = false;                    // whether black ICE was arming
  let nextBeat = null;                     // the clock's seconds left at the next heartbeat
  let later = [];                          // what waits for a big moment to pass: {name, left: seconds, inPlay: only while the game moves, fn}
  let buzzing = {rank: 0, until: 0};
  let ended = null;                        // what ended the run

  const now = () => performance.now() / 1000;
  function buzz(name, pattern = voice.buzz[name], as = name) {
    const list = [pattern].flat().map(Math.round), rank = SMALL[name] || 3;
    if (rank < buzzing.rank && now() < buzzing.until) return;
    buzzing = {rank, until: now() + list.reduce((a, b) => a + b, 0) / 1000};
    audio.vibrate(as, list);
  }
  const both = name => { play(name); buzz(name); };
  let last = now();                        // when the last frame was
  const wait = (name, left, inPlay, fn) => later.push({name, left, inPlay, fn});
  const bestDue = () => later.some(l => l.name === 'best');   // whether this crack passed the best score: game.js tells the engine before it hands on the events

  /* A sound that lasts as long as `on`. begin() starts it from where the game is by now, so it also comes back right after a pause, a wait
     for pictures or a time without sound. */
  function sustain(name, on, begin) {
    if (on && !lasting[name]) lasting[name] = begin();
    else if (!on && lasting[name]) { lasting[name].stop(SOUND.fade[name]); lasting[name] = null; }
  }

  const FOR = {
    turned() { if (!still) play('release', {rate: vary()}); },   // with reduced motion a turn has only its thunk
    refused() { play('deny'); },
    broke() { both('brk'); },
    frosting() { play('frost'); },   // a quiet warning
    shaken() { play('shake'); },
    crept() { both('creep'); },
    freed() { both('brk'); },
    cracked({gained}) { both('crack'); if (gained) wait('gain', SOUND.gainAfter + (bestDue() ? SOUND.bestAfter : 0), true, () => play('gain')); },   // a best score first
    gridStarted() { joined = null; play('grid'); },
    ended(e) {
      ended = e.by; later = [];
      if (e.by === 'black') { play('burn', {cut: true}); buzz('burn'); } else both('dead');
    },
  };

  return {
    events(list) {
      const broke = list.some(e => e.type === 'broke');
      const turn = list.find(e => e.type === 'turned');   // linked tiles turn together, with one sound
      for (const e of list) if (!(broke && e.type === 'shaken') && (e.type !== 'turned' || e === turn)) FOR[e.type]?.(e);   // the frost goes with its lock, in the lock's sound
    },

    frame({playing, moving, landings: landed, stones: stoned, joined: line, fewest, whole, held, toArmed, toCrack, toShard, low}) {
      if (!audio.sound) { player.hush(); for (const name in lasting) lasting[name] = null; }

      if (landed !== landings) { play('lock', {rate: vary()}); buzz('lock'); }
      landings = landed;
      if (stoned !== stones) both('creep');   // a brittle tile turns to stone: it no longer turns, as when frost locks one
      stones = stoned;
      if (joined !== null && line > Math.min(joined, fewest)) {   // fuller and heavier with every tile: the nearest step, brought to its own loudness
        const u = Math.min(1, line / whole), top = stepsOf('join') - 1, n = Math.round(u * top);
        play('join', {n, gain: loudAt('join', u) / loudAt('join', n / top)}); buzz('join');
      }
      joined = line;

      sustain('strain', held, () => play('strain'));
      if (toCrack === null) run = null;
      else if (!run) {   // it builds up from here to just before the crack
        const d = Math.max(.1, toCrack - SOUND.breath), off = SOUND.runs.map(r => Math.abs(Math.log(r / d))), n = off.indexOf(Math.min(...off));
        run = {n, rate: SOUND.runs[n] / d, whole: toCrack, shard: false};
      }
      if (run && !run.shard && toShard !== null) {   // caught as the light takes it, or as soon as it has been pulled in, and before the crack
        const caught = Math.max(0, Math.min(Math.max(toShard, PULL), toCrack - SOUND.shardBefore));
        run.shard = true;
        wait('shard', Math.max(0, caught - PULL), true, () => play('shard', {from: Math.max(0, PULL - caught)}));
      }
      sustain('run', moving && !!run, () => play('run', {n: run.n, rate: run.rate, from: (run.whole - toCrack) * run.rate}));
      if (toArmed !== null && !growling) { const p = voice.buzz.arm, k = arming * 1000 / p.reduce((a, b) => a + b, 0); buzz('arm', p.map(ms => ms * k)); }
      growling = toArmed !== null;
      sustain('arm', moving && growling, () => play('arm', {from: Math.max(0, arming - toArmed)}));
      sustain('bed', moving && (growling || !!low), () => play('bed', {loop: true, gain: low ? SOUND.bedLow : 1}));

      if (!low) nextBeat = null;
      else if (nextBeat === null || low.left <= nextBeat) {
        const u = 1 - low.left / low.from;
        nextBeat = low.left - mix(SOUND.beatEvery, u);
        play('beat', {n: Math.round(u * (stepsOf('beat') - 1))}); buzz('beat', voice.buzz.beat(u));
      }

      const passed = now() - last;
      last += passed;
      for (const l of later) if (moving || !l.inPlay) l.left -= passed;
      const due = later.filter(l => l.left <= 0 && (moving || !l.inPlay));
      later = later.filter(l => !due.includes(l));
      for (const l of due) l.fn();
    },

    work: player.work,
    shared: {
      click() { play('click'); },
      start() { both('start'); },
      pause() { play('pause')?.stop(.05, SOUND.pauseCut); },
      resume() { play('resume'); },
      best() { wait('best', SOUND.bestAfter, true, () => both('best')); },   // it comes with the crack, which has to sound first
      newBest() { wait('newbest', SOUND.newBestAfter[ended], false, () => { play('newbest'); buzz('best', voice.buzz.best, 'newbest'); }); },
    },
    destroy() { later = []; player.destroy(); },
  };
}
