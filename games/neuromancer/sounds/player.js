/* Icebreaker: plays a voice's sounds (kit.js) through the voice's own space, on the engine's audio context (games/engine/README.md, Sound
   and vibration). The sounds are made one a frame ahead of time, and on the spot if one is wanted sooner. They stay for the next run and
   the next time the game opens, one theme's at a time. */
import {SOUND} from '../tuning.js';
import {SR, make, room, stepsOf} from './kit.js';

let shelf = null;   // {id, arming, rate, made: key -> AudioBuffer}
const NOTHING = {stop() {}};

/* arming: how long black ICE takes to arm (s), for its growl. */
export function createPlayer(audio, voice, arming) {
  const ctx = audio.ctx;
  if (ctx && !(shelf && shelf.id === voice.id && shelf.arming === arming && shelf.rate === ctx.sampleRate)) shelf = {id: voice.id, arming, rate: ctx.sampleRate, made: new Map()};
  const made = shelf && shelf.made;
  let out = null, space = null;

  function buffer(channels, rate) {
    const b = ctx.createBuffer(channels.length, channels[0].length, rate);
    channels.forEach((c, i) => b.copyToChannel(c, i));
    return b;
  }
  function get(key, work) { if (!made.has(key)) made.set(key, work()); return made.get(key); }
  const sound = (name, n) => get(`${name} ${n}`, () => buffer([make(voice, name, n, arming)], SR));
  const echo = () => get('echo', () => buffer(room(voice.room, ctx.sampleRate), ctx.sampleRate));
  const jobs = [echo, ...Object.keys(SOUND.loud).flatMap(name => Array.from({length: stepsOf(name)}, (_, n) => () => sound(name, n)))];

  /* The way out: its own limiter, as the author approved the sounds, not the engine's. */
  function open() {
    if (!out) {
      out = ctx.createDynamicsCompressor();
      out.threshold.value = -6; out.knee.value = 6; out.ratio.value = 10; out.attack.value = .002; out.release.value = .18;
      out.connect(ctx.destination);
    }
    const all = ctx.createGain(), send = ctx.createConvolver(), wet = ctx.createGain();
    send.normalize = false; send.buffer = echo(); wet.gain.value = voice.wet;
    send.connect(wet); wet.connect(all); all.connect(out);
    space = {all, send};
  }
  /* Everything that sounds in this space goes silent, echo and all, at a time of the context's; what comes next has a new one. */
  function shut(at) {
    if (!space) return;
    const {all} = space;
    all.gain.setValueAtTime(1, at); all.gain.linearRampToValueAtTime(0, at + .02);
    space = null;
  }

  function begin(name, {n, rate = 1, gain = 1, from = 0, loop = false, cut = false}) {
    if (!space) open();
    const src = ctx.createBufferSource(), vol = ctx.createGain(), send = ctx.createGain(), t = ctx.currentTime;
    src.buffer = sound(name, n ?? Math.floor(Math.random() * stepsOf(name))); src.playbackRate.value = rate; src.loop = loop;
    const rise = loop ? SOUND.fade[name] : from ? .02 : 0;   // from the middle it would click
    vol.gain.setValueAtTime(rise ? 0 : gain, t);
    if (rise) vol.gain.linearRampToValueAtTime(gain, t + rise);
    send.gain.value = SOUND.echo[name] ?? 1;
    src.connect(vol); vol.connect(space.all); vol.connect(send); send.connect(space.send);
    src.start(t, from);
    if (cut) shut(t + src.buffer.duration);
    return {
      /* Fade it out over about this many seconds, from `after` seconds on. */
      stop(fade = .04, after = 0) {
        const at = ctx.currentTime + after;
        if (!after) vol.gain.cancelScheduledValues(at);
        vol.gain.setTargetAtTime(0, at, fade / 3); src.stop(at + fade * 2);
      },
    };
  }

  return {
    /* Play one: n, its step (any, if left out); rate, its speed; gain; from, the seconds of it to leave out; loop; cut: all goes silent as it ends. Returns {stop(fade, after)}, or
       null while sound is off. A fault is only silence, but it is said: audio.play would swallow it. */
    play(name, how = {}) {
      if (!audio.sound) return null;
      let playing = NOTHING;
      audio.play(name, () => { try { playing = begin(name, how); } catch (e) { console.error(`The sound "${name}" failed:`, e); } });
      return playing;
    },
    /* Make the next sound, if there is one left. */
    work() { if (ctx && audio.sound && jobs.length) jobs.shift()(); },
    /* Forget all that sounds: the audio stands still while sound is off, and would go on with it later. */
    hush() { if (ctx) shut(ctx.currentTime); },
    destroy() {
      if (!ctx) return;
      shut(ctx.currentTime + .1);   // the button that ended the run is still heard
      if (out) { const was = out; setTimeout(() => was.disconnect(), 500); }
    },
  };
}
