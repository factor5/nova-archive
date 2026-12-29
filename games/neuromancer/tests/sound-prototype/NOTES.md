# Prototype: sounds and vibration for three themes (2026-12-28)
Throwaway, never merged. The question: do Network, Foundry and Biomech sound like their worlds, serious and fearsome, and can they be told apart with closed eyes? The decisions are in `../../README.md` 9.1.

- `kit.js`: the synthesis (every sound worked out as samples in code) and the loudness of each moment, the same scale in every theme.
- `network.js`, `foundry.js`, `biomech.js`: each theme's sounds, its room (the echo) and its vibration rhythms.
- `player.js`, `app.js`, `page.html`: the sample page. `node build.cjs out.html` makes it one file.
- `node measure.cjs`: length, loudness, peak and making time of each sound. It cannot say how a sound sounds; only the author's ear can.

**Round 1, the author (2026-12-29):** "the effects became too cluttered", in all three themes; the big moments "are kind of better, but still sound messy". One turn in Network was about 14 small sounds in 0.6 s, with a 3 s echo on each.

**Round 2** (`simple.js`): one idea per moment. Each sound is one body, with at most one deep push under it; no chatter, debris or repeated clicks; frequent sounds nearly dry; several tiles joining at once make one sound; vibration simpler too. The page switches between three turns (click, whirr, thunk; thunk only; click, thunk) and the first version, and between simple and first for all other sounds. The author (2026-12-29): "its much better now. For the turn i like the click, thunk effect and the simpler version for the other sounds for all themes". So the sounds to build are those in `simple.js`, with the turn's `spin` left out.

**Learned:** the first version was silent on the author's phone. The echo (ConvolverNode) refuses a buffer that is not at the device's own rate, 48,000 a second on most phones, while headless Chromium here runs at 44,100. Test sound at both rates.
