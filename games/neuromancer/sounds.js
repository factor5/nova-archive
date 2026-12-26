/* Icebreaker sounds and vibration, made in code with the engine's audio service (games/engine/audio.js), driven by the
   simulation's events (sim/index.js).
   One-shots: tile turn, a refused tap or hold, the line going live, a cracked grid, the icebreaker, creeping ICE locking a tile,
   the heartbeat in the last seconds, burned by black ICE, out of time. No continuous layers. Levels: S in tuning.js.
   Phone speakers play little below about 150 Hz, so the low sounds carry their weight in the harmonics above that. */
import {S} from './tuning.js';

/* The sound each event makes; the end's depends on what ended the run. The other events are silent. */
const FOR={turned:'turn',refused:'deny',wentLive:'live',cracked:'crack',broke:'brk',crept:'creep',heartbeat:'beat'};
const END={black:'burn',time:'poison'};

export function sounds(a){
  if(!a)return {events(){}};
  const one={
    turn(){a.play('turn',()=>{a.tone({type:'square',f:1800,f1:1200,dur:0.03,gain:S.turn,lp:4000})})},
    deny(){a.play('deny',()=>{a.tone({type:'square',f:220,dur:0.08,gain:S.deny,lp:1500})})},
    live(){   // rising chord
      a.play('live',()=>{[523,659,784,1047].forEach((f,i)=>a.tone({type:'triangle',f,dur:0.35-i*0.04,gain:S.live,at:i*0.05}))});
    },
    crack(){   // data burst: a quick run of bright blips over a noise sweep
      a.play('crack',()=>{
        a.noise({filter:'bandpass',f:1500,f1:6000,q:1.5,dur:0.3,gain:S.crack*0.6});
        for(let i=0;i<6;i++)a.tone({type:'square',f:900+i*260,dur:0.04,gain:S.crack*0.5,at:i*0.04,lp:5000});
      });
      a.vibrate('crack',40);
    },
    brk(){   // crunching sweep
      a.play('break',()=>{
        a.noise({filter:'bandpass',f:400,f1:3200,q:2,dur:0.35,gain:S.brk});
        a.tone({type:'sawtooth',f:300,f1:1200,dur:0.3,gain:S.brk*0.4,lp:2000});
      });
    },
    creep(){a.play('creep',()=>{a.tone({type:'sawtooth',f:180,f1:150,dur:0.12,gain:S.creep,lp:900})})},
    beat(){   // heartbeat: two soft thumps
      a.play('beat',()=>{
        a.tone({type:'sawtooth',f:110,f1:70,dur:0.12,gain:S.beat,lp:500});
        a.tone({type:'sawtooth',f:100,f1:65,dur:0.12,gain:S.beat*0.7,lp:450,at:0.18});
      });
      a.vibrate('beat',25);
    },
    burn(){   // static crash
      a.play('burn',()=>{
        a.noise({filter:'highpass',f:800,dur:0.9,gain:S.burn});
        a.tone({type:'sawtooth',f:160,f1:40,dur:0.9,gain:S.burn*0.6,lp:1600,lp1:200});
      });
      a.vibrate('burn',[300,80,300]);
    },
    poison(){   // long falling tone
      a.play('poison',()=>{
        a.tone({type:'sine',f:660,f1:110,dur:1.8,gain:S.poison});
        a.tone({type:'triangle',f:330,f1:55,dur:1.8,gain:S.poison*0.4,lp:900});
      });
      a.vibrate('poison',[500]);
    }
  };
  return {
    /* a frame's events, in order */
    events(list){
      for(const e of list){const name=e.type==='ended'?END[e.by]:FOR[e.type];if(name)one[name]()}
    }
  };
}
