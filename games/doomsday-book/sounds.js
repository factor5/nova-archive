/* The Weight of the Living: sounds and vibration, made in code on the engine's audio service (README 10). Effects only, no music.
   Continuous: wind all the time, stronger at night; fire crackling from dusk; a crow's caw now and then.
   Short: footsteps in snow while walking, a muffled thud for each action done, a low knock when someone refuses, one bell toll
   for each death read out at dusk, a soft swell under each title card, a low drone under a dilemma card.
   Vibration: one short pulse for each death read out at dusk, and nothing else. Levels: sound in sim/tuning.js.
   Phone speakers play little below about 150 Hz, so the low sounds carry their weight in the harmonics above that. */
const THUD = ['examined', 'tended', 'moved', 'buried', 'delivered', 'quarantined', 'lifted', 'massCancelled', 'ordered', 'chestGiven', 'answered'];
const KNOCK = ['refused', 'chestRefused'];

export function sounds(a, L) {
  let wind = null, fire = null, running = false, phase = 'dawn', timer = null, rnd = 7;
  const r = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;   // looks only, never the rules' seed
  const levels = () => {
    if (!wind) return;
    wind.set({gain: running ? (phase === 'night' || phase === 'dusk' ? L.windNight : L.wind) : 0, freq: phase === 'night' ? 520 : 700});
    fire.set({gain: running && (phase === 'dusk' || phase === 'night') ? L.fire : 0});
  };
  const caw = () => a.play('crow', () => {
    for (const at of [0, 0.32]) {
      a.tone({type: 'sawtooth', f: 620, f1: 430, dur: 0.22, gain: L.crow, lp: 1800, lp1: 900, at});
      a.noise({filter: 'bandpass', f: 1300, q: 2, dur: 0.18, gain: L.crow * 0.5, at});
    }
  });
  const thud = () => a.play('thud', () => { a.noise({filter: 'lowpass', f: 600, dur: 0.12, gain: L.thud}); a.tone({type: 'triangle', f: 180, f1: 120, dur: 0.14, gain: L.thud * 0.7}); });
  const knock = () => a.play('knock', () => { for (const at of [0, 0.14]) { a.noise({filter: 'bandpass', f: 500, q: 3, dur: 0.07, gain: L.knock, at}); a.tone({type: 'triangle', f: 160, dur: 0.09, gain: L.knock * 0.6, at}); } });
  return {
    run(on) {
      running = on;
      if (on && !wind) {
        wind = a.layer({source: 'noise', filter: 'lowpass', freq: 700, q: 0.7, rate: 0.13, depth: 0.5});
        fire = a.layer({source: 'noise', filter: 'bandpass', freq: 1800, q: 1.2, rate: 9, depth: 0.85});
      }
      clearInterval(timer);
      if (on) timer = setInterval(() => { if (r() < 1 / L.crowEvery) caw(); }, 1000);
      levels();
    },
    phase(p) { phase = p; levels(); },
    event(e) {
      if (!e) return;
      if (THUD.includes(e.type)) thud();
      else if (KNOCK.includes(e.type)) knock();
    },
    knock,
    steps(n) { a.play('steps', () => { for (let i = 0; i < Math.max(2, n * 2); i++) a.noise({filter: 'bandpass', f: 900, f1: 600, q: 2.5, dur: 0.09, gain: L.step, at: i * 0.15}); }); },
    bell() {   // one stroke of a heavy bell: a strike note with inharmonic partials that die away faster
      a.play('bell', () => {
        a.tone({type: 'sine', f: 311, dur: 2.6, gain: L.bell, attack: 0.004});
        a.tone({type: 'sine', f: 311 * 2.4, dur: 1.2, gain: L.bell * 0.35, attack: 0.002});
        a.tone({type: 'sine', f: 311 * 3.9, dur: 0.5, gain: L.bell * 0.15, attack: 0.002});
      });
      a.vibrate('bell', L.vibrate);
    },
    swell() { a.play('swell', () => a.noise({filter: 'bandpass', f: 400, f1: 900, q: 0.8, dur: 1.4, gain: L.swell, attack: 0.5})); },
    drone() { a.play('drone', () => { a.tone({type: 'sawtooth', f: 220, dur: 2.2, gain: L.drone, lp: 500, attack: 0.4}); a.tone({type: 'sawtooth', f: 330, dur: 2.2, gain: L.drone * 0.5, lp: 600, attack: 0.6}); }); },
    net() { a.play('net', () => { a.tone({type: 'sine', f: 880, f1: 1320, dur: 1.6, gain: L.net, attack: 0.3}); a.tone({type: 'sine', f: 1760, dur: 1.2, gain: L.net * 0.3, attack: 0.5, at: 0.2}); }); },
    stop() { clearInterval(timer); if (wind) { wind.stop(); fire.stop(); } wind = fire = null; },
  };
}
