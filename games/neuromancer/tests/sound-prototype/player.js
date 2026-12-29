/* PROTOTYPE. Plays the kit's sounds through the theme's room, and the vibration. */
const player = (() => {
  let ctx, lim, bus, theme, buzzOn = true, refused = false, loops = [];
  const store = new Map();
  const audioBuf = (chs) => { const a = ctx.createBuffer(chs.length, chs[0].length, SR); chs.forEach((c, i) => a.copyToChannel(c, i)); return a; };
  function wake() {
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // iPhones: play with the mute switch on
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 6; lim.ratio.value = 10; lim.attack.value = .002; lim.release.value = .18;
      lim.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (theme && !bus) open();
  }
  /* The first version throws every sound into the whole room; the simple one has a smooth, shorter tail and sends little to it. */
  /* The echo must be at the device's own rate (48,000 a second on most phones), or the browser refuses it. */
  function roomBuf(simple) {
    const k = SR / ctx.sampleRate, chs = room(simple ? {...theme.room, d: theme.room.d * .6, echoes: []} : theme.room).map(h => {
      const r = new Float32Array(Math.floor((h.length - 1) / k));
      for (let i = 0; i < r.length; i++) { const x = i * k, j = Math.floor(x); r[i] = (h[j] + (h[j + 1] - h[j]) * (x - j)) * Math.sqrt(k); }
      return r;
    });
    const a = ctx.createBuffer(2, chs[0].length, ctx.sampleRate); chs.forEach((c, i) => a.copyToChannel(c, i)); return a;
  }
  /* A fresh room: also how everything, echo included, is cut to silence. */
  function open() {
    if (bus) { bus.dry.disconnect(); bus.out.disconnect(); }
    const dry = ctx.createGain(), out = ctx.createGain(), sends = {};
    for (const simple of [true]) {
      const wet = ctx.createGain(), con = ctx.createConvolver(), key = `${theme.id}:room:${simple}`; if (!store.has(key)) store.set(key, roomBuf(simple));
      con.normalize = false; con.buffer = store.get(key); wet.gain.value = theme.wet * (simple ? .7 : 1); con.connect(wet); wet.connect(out); sends[simple] = con;
    }
    dry.connect(out); out.connect(lim); bus = {dry, out, sends}; loops = [];
  }
  function get(name, n = 0, d, simple = true) {
    const key = [theme.id, name, n, d || '', simple].join(':');
    if (!store.has(key)) { const b = make(theme, name, n, d, simple); store.set(key, audioBuf([b])); }
    return store.get(key);
  }
  function play(name, {n, d, at = 0, rate = 1, g = 1, loop = false, simple = true} = {}) {
    if (!bus) return {stop() {}};
    const N = VARIANTS[name] || 1; if (n == null) n = Math.floor(Math.random() * N);
    const s = ctx.createBufferSource(), v = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = get(name, n, d, simple); s.playbackRate.value = rate; s.loop = loop;
    v.gain.setValueAtTime(loop ? 0 : g, t); if (loop) v.gain.linearRampToValueAtTime(g, t + .5);
    s.connect(v); v.connect(bus.dry); const w = ctx.createGain(); w.gain.value = simple ? SEND[name] ?? 1 : 1; v.connect(w); w.connect(bus.sends[simple]); s.start(t);
    const h = {stop(fade = .04) { const c = ctx.currentTime; try { v.gain.cancelScheduledValues(c); v.gain.setTargetAtTime(0, c, fade / 3); s.stop(c + fade * 2); } catch (e) {} }};
    if (loop) loops.push(h);
    return h;
  }
  function buzz(p) {
    if (!buzzOn || !p) return;
    try { refused = !navigator.vibrate || navigator.vibrate(p) === false; } catch (e) { refused = true; }
  }
  return {
    wake, play, buzz, get,
    /* Ten themes' sounds would fill a phone's memory, so only the chosen theme's are kept. */
    set(t) { if (theme !== t) for (const k of [...store.keys()]) if (!k.startsWith(t.id + ':')) store.delete(k); theme = t; if (ctx) open(); buzz(0); },
    hush() { if (ctx && theme) open(); try { navigator.vibrate && navigator.vibrate(0); } catch (e) {} },
    get theme() { return theme; }, get state() { return ctx ? ctx.state : 'none'; }, get refused() { return refused; },
    get buzzOn() { return buzzOn; }, set buzzOn(v) { buzzOn = v; if (!v) try { navigator.vibrate(0); } catch (e) {} },
  };
})();
