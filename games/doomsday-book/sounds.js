/* Slippage sounds and vibration, made in code with the engine's audio service (games/engine/audio.js).
   One-shots (README.md 9): arriving at a house, a fever breaking, the plague reaching a new house, a villager lost (a soft
   tolling bell, with a vibration), the net opening. No continuous layers. Levels: S in tuning.js.
   Phone speakers play little below about 150 Hz, so the low sounds carry their weight in the harmonics above that. */
import {S} from './tuning.js';

const NONE={arrive(){},broke(){},spread(){},lost(){},net(){},stop(){}};

export function sounds(a){
  if(!a)return NONE;
  // a bell stroke: a sine at the strike note with inharmonic partials that die away faster
  const bell=(f,g,at)=>{
    a.tone({type:'sine',f,dur:2.2,gain:g,attack:0.004,at});
    a.tone({type:'sine',f:f*2.4,dur:1.1,gain:g*0.35,attack:0.002,at});
    a.tone({type:'sine',f:f*3.9,dur:0.5,gain:g*0.15,attack:0.002,at});
  };
  return {
    arrive(){a.play('arrive',()=>{a.noise({filter:'bandpass',f:900,q:2,dur:0.06,gain:S.arrive});a.tone({type:'triangle',f:660,dur:0.12,gain:S.arrive*0.6,at:0.04})})},
    broke(){   // a fever breaking: a gentle rising pair
      a.play('break',()=>{a.tone({type:'triangle',f:523,dur:0.25,gain:S.break});a.tone({type:'triangle',f:784,dur:0.4,gain:S.break,at:0.12})});
    },
    spread(){   // the plague reaching a new house: a low falling murmur
      a.play('spread',()=>{
        a.tone({type:'sawtooth',f:220,f1:165,dur:0.5,gain:S.spread,lp:700,lp1:400});
        a.noise({filter:'bandpass',f:500,f1:300,q:1.5,dur:0.4,gain:S.spread*0.4});
      });
    },
    lost(){   // a soft tolling bell, two strokes
      a.play('bell',()=>{bell(392,S.bell,0);bell(392,S.bell*0.7,1.1)});
      a.vibrate('bell',[120,900,120]);
    },
    net(){   // the net opening: a shimmering rise
      a.play('net',()=>{
        [392,523,659,784,1047].forEach((f,i)=>a.tone({type:'sine',f,dur:1.2-i*0.12,gain:S.net*0.6,at:i*0.09}));
        a.noise({filter:'highpass',f:3000,f1:7000,dur:0.9,gain:S.net*0.25});
      });
      a.vibrate('net',60);
    },
    stop(){}
  };
}
