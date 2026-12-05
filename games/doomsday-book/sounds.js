/* Hold the Bleed sounds and vibration, made in code with the engine's audio service (games/engine/audio.js).
   Low and sparse (README.md 9): a soft card touch, a dull knock for a card that cannot go there, hammering (board up, seal),
   a candle (tend), footsteps (move), a spade in frozen ground (bury), the plague moving at dusk, one bell for each death (with a
   vibration), and a thin, cold tone when the net opens. No continuous layers. Levels: S in tuning.js.
   Phone speakers play little below about 150 Hz, so the low sounds carry their weight in the harmonics above that. */
import {S} from './tuning.js';

const NONE={card(){},nope(){},hammer(){},tend(){},move(){},spade(){},spread(){},bell(){},net(){},stop(){}};

export function sounds(a){
  if(!a)return NONE;
  const knock=(f,g,at)=>{a.noise({filter:'bandpass',f,q:3,dur:0.07,gain:g,at});a.tone({type:'triangle',f:f/4,dur:0.09,gain:g*0.6,at})};
  return {
    card(){a.play('card',()=>a.noise({filter:'bandpass',f:2400,q:1.2,dur:0.05,gain:S.card}))},
    nope(){a.play('nope',()=>a.tone({type:'square',f:150,dur:0.1,gain:S.nope,lp:600}))},
    hammer(){   // three nails
      a.play('hammer',()=>{knock(1400,S.hammer,0);knock(1300,S.hammer*0.9,0.16);knock(1500,S.hammer,0.32)});
      a.vibrate('hammer',[20,140,20,140,20]);
    },
    tend(){a.play('tend',()=>{a.noise({filter:'highpass',f:2500,dur:0.25,gain:S.tend*0.6});a.tone({type:'sine',f:440,dur:0.6,gain:S.tend*0.5,attack:0.1})})},
    move(){a.play('move',()=>{for(let i=0;i<4;i++)a.noise({filter:'bandpass',f:700,q:2,dur:0.08,gain:S.move,at:i*0.2})})},
    spade(){   // a spade into frozen ground, twice
      a.play('spade',()=>{for(const at of [0,0.45]){a.noise({filter:'bandpass',f:900,f1:400,q:2,dur:0.25,gain:S.spade,at});a.tone({type:'sawtooth',f:180,f1:120,dur:0.2,gain:S.spade*0.4,lp:500,at})}});
    },
    spread(){   // the plague moving at dusk: a low, falling murmur
      a.play('spread',()=>{
        a.tone({type:'sawtooth',f:200,f1:150,dur:0.9,gain:S.spread,lp:600,lp1:300});
        a.noise({filter:'bandpass',f:420,f1:260,q:1.5,dur:0.8,gain:S.spread*0.5});
      });
    },
    bell(){   // one stroke of a heavy bell: a strike note with inharmonic partials that die away faster
      a.play('bell',()=>{
        a.tone({type:'sine',f:311,dur:2.6,gain:S.bell,attack:0.004});
        a.tone({type:'sine',f:311*2.4,dur:1.2,gain:S.bell*0.35,attack:0.002});
        a.tone({type:'sine',f:311*3.9,dur:0.5,gain:S.bell*0.15,attack:0.002});
      });
      a.vibrate('bell',[140]);
    },
    net(){   // the net opening: thin and cold, not a triumph
      a.play('net',()=>{
        a.tone({type:'sine',f:1320,f1:1240,dur:2,gain:S.net*0.5,attack:0.4});
        a.tone({type:'sine',f:1980,dur:1.6,gain:S.net*0.25,attack:0.6});
        a.noise({filter:'highpass',f:5000,dur:1.4,gain:S.net*0.2,attack:0.5});
      });
      a.vibrate('net',60);
    },
    stop(){}
  };
}
