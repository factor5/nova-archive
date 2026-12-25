/* Deadly Zone sounds and vibration, made in code with the engine's audio service. The jungle grows louder and harsher as the
   planet's anger rises: with the creatures, the only clue to it during a run (README 4.6, 6). Levels: SND in tuning.js. */
import {SND as S} from './tuning.js';

const at = ([a, b], f) => a + (b - a) * f;

export function sounds(a) {
  const jungle = a.layer({source: 'noise', filter: 'bandpass', freq: S.jungleFreq[0], q: 0.8, rate: S.jungleRate[0], depth: S.jungleDepth[0]});
  const insects = a.layer({source: 'triangle', filter: 'highpass', freq: 1800, pitch: S.insectsPitch[0], rate: 9, depth: 0.9});
  const last = {};
  /* At most one of a sound every `gap` seconds of audio time. */
  const every = (name, gap, fn) => { const n = a.now(); if (last[name] != null && n - last[name] < gap && n >= last[name]) return; last[name] = n; a.play(name, fn); };
  let playing = false;
  const PAN = [0, 0.6, 0, -0.6];   // the gate's side
  const ON = {
    fired: e => every('gun', 0.07, () => { a.noise({filter: 'bandpass', f: 1700, f1: 500, q: 1, dur: 0.09, gain: S.gun, pan: PAN[e.gate]}); a.tone({type: 'square', f: 260, f1: 120, dur: 0.06, gain: S.gun * 0.4, lp: 1400, pan: PAN[e.gate]}); }),
    burnt: e => every('flame', 0.22, () => a.noise({filter: 'lowpass', f: 900, f1: 380, dur: 0.34, attack: 0.08, gain: S.flame, pan: PAN[e.gate]})),
    siren: e => every('siren', 0.9, () => { a.tone({type: 'triangle', f: 520, f1: 860, dur: 0.45, attack: 0.08, gain: S.siren, pan: PAN[e.gate]}); a.tone({type: 'triangle', f: 860, f1: 520, dur: 0.45, attack: 0.05, at: 0.42, gain: S.siren, pan: PAN[e.gate]}); }),
    cracked: e => every('crack', 0.1, () => { a.noise({filter: 'bandpass', f: 1200, f1: 300, q: 1.4, dur: 0.3, gain: S.crack, pan: PAN[e.gate]}); a.noise({filter: 'highpass', f: 2600, dur: 0.05, gain: S.crack * 0.7, pan: PAN[e.gate]}); }),
    broke: e => { a.play('broke', () => { a.noise({filter: 'lowpass', f: 1500, f1: 160, dur: 1, gain: S.broke, pan: PAN[e.gate]}); a.tone({type: 'sawtooth', f: 170, f1: 50, dur: 0.8, gain: S.broke * 0.6, lp: 800, lp1: 200}); }); a.vibrate('broke', [120, 50, 180]); },
    lost: () => every('lost', 0.5, () => a.tone({type: 'sine', f: 330, f1: 220, dur: 0.35, gain: S.lost, attack: 0.03})),
    waveStarted: () => a.play('wave', () => { a.tone({type: 'sawtooth', f: 170, f1: 230, dur: 0.9, attack: 0.2, gain: S.wave, lp: 900}); }),
    waveEnded: () => a.play('wave-end', () => { a.tone({type: 'sine', f: 392, dur: 0.5, gain: S.done, attack: 0.05}); a.tone({type: 'sine', f: 523, dur: 0.7, gain: S.done, attack: 0.05, at: 0.2}); }),
    powerOut: () => a.play('power-out', () => a.tone({type: 'sawtooth', f: 400, f1: 60, dur: 0.9, gain: S.powerOut, lp: 1200, lp1: 200})),
    ordered: () => every('order', 0.03, () => a.tone({type: 'triangle', f: 480, f1: 560, dur: 0.07, gain: S.order})),
    lit: () => every('switch', 0.03, () => a.tone({type: 'square', f: 900, dur: 0.03, gain: S.order, lp: 2400})),
    dark: () => every('switch', 0.03, () => a.tone({type: 'square', f: 500, dur: 0.03, gain: S.order, lp: 2400})),
    repaired: () => a.play('repair', () => [0, 0.12, 0.24].forEach(t => a.noise({filter: 'bandpass', f: 2200, q: 4, dur: 0.05, gain: S.crack * 0.7, at: t}))),
  };
  return {
    /* Every frame: the jungle follows the planet's anger. */
    jungle(anger) {
      const on = playing ? 1 : 0;
      jungle.set({gain: at(S.jungle, anger) * on, freq: at(S.jungleFreq, anger), depth: at(S.jungleDepth, anger), rate: at(S.jungleRate, anger * anger)}, 0.6);
      insects.set({gain: at(S.insects, anger) * on, pitch: at(S.insectsPitch, anger)}, 0.6);
    },
    events(list) { for (const e of list) if (ON[e.type]) ON[e.type](e); },
    phase(p) { playing = p === 'play'; if (!playing) for (const l of [jungle, insects]) l.set({gain: 0}, 0.3); },
    stop() { jungle.stop(); insects.stop(); },
  };
}
