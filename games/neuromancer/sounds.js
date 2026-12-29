/* Icebreaker: which sound and vibration belongs to which moment (README 9). A theme with a voice of its own (sounds/index.js) plays it
   through sounds/player.js; the others keep today's sounds (sounds/today.js). sounds() returns
     events(list)   a frame's events from the simulation (sim/index.js), in order
     frame(now)     what goes on, every frame, also while paused (game.js, goingOn), for the sounds that last or grow
     work()         makes the sounds ahead of time, a little every frame
     shared         the engine's shared sounds in this voice (games/engine/README.md), if it has one
     destroy()
   One idea per moment: what happens at once makes one sound, and a small vibration never breaks off a big one. */
import {SOUND} from './tuning.js';
import {VOICES} from './sounds/index.js';
import {stepsOf} from './sounds/kit.js';
import {createPlayer} from './sounds/player.js';
import {todaysSounds} from './sounds/today.js';

/* theme: its value in game.json's setting; still: reduced motion; arming: how long black ICE takes to arm (s). */
export function sounds(audio, {theme, still, arming}) {
  if (VOICES[theme]) return voicedSounds(audio, VOICES[theme], still, arming);
  return {...todaysSounds(audio), frame() {}, work() {}, shared: undefined, destroy() {}};
}

const SMALL = {lock: 1, join: 2};   // the small vibrations, and which goes first; every other one goes before them
const mix = ([a, b], u) => a + (b - a) * u;

function voicedSounds(audio, voice, still, arming) {
  const player = createPlayer(audio, voice, arming), play = player.play;
  const vary = () => 1 + (Math.random() * 2 - 1) * SOUND.vary;
  const lasting = {};                      // the sounds that last, while they do: strain, run, arm, bed
  let landings = 0, joined = null;         // as of the last frame; joined null: a new grid, whose first tiles joined on their own
  let nextBeat = null;                     // the clock's seconds left at the next heartbeat
  let later = [];                          // what waits for a big moment to pass: {at, inPlay, fn}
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
  const wait = (seconds, inPlay, fn) => later.push({at: now() + seconds, inPlay, fn});

  /* A sound that lasts as long as `on`. It starts when sound is switched on in the middle of it, too. */
  function last(name, on, begin, fade) {
    if (on && !lasting[name]) lasting[name] = begin();
    else if (!on && lasting[name]) { lasting[name].stop(fade); lasting[name] = null; }
  }

  const FOR = {
    turned() { if (!still) play('release', {rate: vary()}); },   // with reduced motion a turn has only its thunk
    refused() { play('deny'); },
    broke() { both('brk'); },
    crept() { both('creep'); },
    cracked() { both('crack'); },
    gridStarted() { joined = null; play('grid'); },
    ended(e) {
      ended = e.by; later = [];
      if (e.by === 'black') { play('burn', {cut: true}); buzz('burn'); } else both('dead');
    },
  };

  return {
    events(list) { for (const e of list) FOR[e.type]?.(e); },

    frame({playing, landings: landed, joined: line, whole, held, arming: arms, toCrack, low}) {
      if (landed !== landings) { play('lock', {rate: vary()}); buzz('lock'); }
      landings = landed;
      if (joined !== null && line > joined) {   // fuller and heavier with every tile: the nearest step, brought to its own loudness
        const u = Math.min(1, line / whole), top = stepsOf('join') - 1, n = Math.round(u * top);
        play('join', {n, gain: mix(SOUND.loud.join, u) / mix(SOUND.loud.join, n / top)}); buzz('join');
      }
      joined = line;

      last('strain', held, () => play('strain'), .05);
      last('run', toCrack !== null, () => {   // it builds up from here to just before the crack
        const d = Math.max(.1, toCrack - SOUND.breath), off = SOUND.runs.map(r => Math.abs(Math.log(r / d))), n = off.indexOf(Math.min(...off));
        return play('run', {n, rate: SOUND.runs[n] / d});
      }, .03);
      if (arms && !lasting.arm) { const p = [voice.buzz.arm].flat(), k = arming * 1000 / p.reduce((a, b) => a + b, 0); buzz('arm', p.map(ms => ms * k)); }
      last('arm', arms, () => play('arm') || {stop() {}}, .2);
      last('bed', playing && (arms || !!low), () => play('bed', {loop: true, gain: low ? SOUND.bedLow : 1}), SOUND.bedFade);

      if (!low) nextBeat = null;
      else if (nextBeat === null || low.left <= nextBeat) {
        const u = 1 - low.left / low.from;
        nextBeat = low.left - mix(SOUND.beatEvery, u);
        play('beat', {n: Math.round(u * (stepsOf('beat') - 1))}); buzz('beat', voice.buzz.beat(u));
      }

      const due = later.filter(l => now() >= l.at && (playing || !l.inPlay));
      later = later.filter(l => !due.includes(l));
      for (const l of due) l.fn();
    },

    work: player.work,
    shared: {
      click() { play('click'); },
      start() { both('start'); },
      pause() { play('pause')?.stop(.05, SOUND.pauseCut); },
      resume() { play('resume'); },
      best() { wait(SOUND.bestAfter, true, () => both('best')); },   // it comes with the crack, which has to sound first
      newBest() { wait(SOUND.newBestAfter[ended], false, () => { play('newbest'); buzz('best', voice.buzz.best, 'newbest'); }); },
    },
    destroy() { later = []; player.destroy(); },
  };
}
