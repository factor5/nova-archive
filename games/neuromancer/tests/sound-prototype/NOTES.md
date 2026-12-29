# Prototype: sounds and vibration for the ten themes (2026-12-28)
Throwaway, never merged. The question: do Network, Foundry and Biomech sound like their worlds, serious and fearsome, and can they be told apart with closed eyes? The decisions are in `../../README.md` 9.1.

- `kit.js`: the synthesis (every sound worked out as samples in code) and the loudness of each moment, the same scale in every theme.
- `network.js`, `foundry.js`, `biomech.js`: each theme's sounds, its room (the echo) and its vibration rhythms.
- `simple.js`: the approved sounds of those three. `seven.js`: the other seven themes, whole.
- `player.js`, `app.js`, `page.html`: the sample page. `node build.cjs out.html` makes it one file.
- `node measure.cjs`: length, loudness, peak and making time of each sound, and for each moment which themes lie closest in tone. It cannot say how a sound sounds; only the author's ear can.

**Round 1, the author (2026-12-29):** "the effects became too cluttered", in all three themes; the big moments "are kind of better, but still sound messy". One turn in Network was about 14 small sounds in 0.6 s, with a 3 s echo on each.

**Round 2** (`simple.js`): one idea per moment. Each sound is one body, with at most one deep push under it; no chatter, debris or repeated clicks; frequent sounds nearly dry; several tiles joining at once make one sound; vibration simpler too. The page switches between three turns (click, whirr, thunk; thunk only; click, thunk) and the first version, and between simple and first for all other sounds. The author (2026-12-29): "its much better now. For the turn i like the click, thunk effect and the simpler version for the other sounds for all themes". So the sounds to build are those in `simple.js`, with the turn's `spin` left out.

**Round 3** (`seven.js`; the author, 2026-12-29: "i have doubts for some, but lets continue. I will see how it comes in practice", so they are built as they are and judged in the game; which ones are in doubt was not said, and no blind test result was given): the other seven themes, simple from the start, with only the click and the thunk for the turn. The page now plays only the simple sounds, for all ten themes, and has a blind test: twenty sounds, every theme twice, once with a small moment and once with a big one, without vibration or the theme's colours. Each new theme has one signature that no other uses:
- Neon city: the steady 120 Hz buzz of high voltage. Black glass: pure tones, no noise at all. Synapse: dull, and swells up to stop dead (the reverse of a struck sound); ears ring after the hardest blows. Coolant: hollow pipes (odd overtones only) that waver, and ice that falls like a chirp. Plague: insect whines that slide about, and a wet squelch. Hollow: gritty grinding stone and a drip in a deep cave. Station: compressed air shut off at once, with almost no echo.

**Learned:** the deep push under a sound makes the themes alike: at first most thunks measured nearly the same. The theme's own material must be the louder part, as a phone's speaker hardly plays the push anyway. Black ICE arming and the heartbeat stay the most alike, on purpose (the same gesture in every theme).

**Learned:** the first version was silent on the author's phone. The echo (ConvolverNode) refuses a buffer that is not at the device's own rate, 48,000 a second on most phones, while headless Chromium here runs at 44,100. Test sound at both rates.
