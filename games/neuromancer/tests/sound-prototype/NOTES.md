# Prototype: sounds and vibration for three themes (2026-12-28)
Throwaway, never merged. The question: do Network, Foundry and Biomech sound like their worlds, serious and fearsome, and can they be told apart with closed eyes? The decisions are in `../../README.md` 9.1.

- `kit.js`: the synthesis (every sound worked out as samples in code) and the loudness of each moment, the same scale in every theme.
- `network.js`, `foundry.js`, `biomech.js`: each theme's sounds, its room (the echo) and its vibration rhythms.
- `player.js`, `app.js`, `page.html`: the sample page. `node build.cjs out.html` makes it one file.
- `node measure.cjs`: length, loudness, peak and making time of each sound. It cannot say how a sound sounds; only the author's ear can.

The author's verdict: not given yet.

**Learned:** the first version was silent on the author's phone. The echo (ConvolverNode) refuses a buffer that is not at the device's own rate, 48,000 a second on most phones, while headless Chromium here runs at 44,100. Test sound at both rates.
