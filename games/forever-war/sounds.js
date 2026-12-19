/* Long Tour sounds and vibration, made in code with the engine's audio service (games/engine/audio.js).
   One-shots: rifle shot, hit, kill, your armour hit, blade swing, enemy shot, a strike volley's warning and landing, the jump, an upgrade pick, killed in action.
   One continuous layer: a low ship's hum on the start screen. Levels: S in tuning.js.
   Phone speakers play little below about 150 Hz, so the low sounds carry their weight in the harmonics above that. */
import {S} from './tuning.js';

const NONE={phase(){},shot(){},hit(){},kill(){},hurt(){},swing(){},enemyShot(){},strikeWarn(){},strikeLand(){},jump(){},pick(){},kia(){},stop(){},events(){}};

export function sounds(a){
  if(!a)return NONE;
  const hum=a.layer({source:'sawtooth',filter:'lowpass',freq:320,pitch:55,rate:0.2,depth:0.4});
  let shotT=0;
  return {
    phase(p){hum.set({gain:p==='start'?S.hum:0},p==='start'?0.8:0.3)},
    shot(){   // short sharp zap; at most one every 60 ms, so spread shots do not stack up
      const now=performance.now();if(now-shotT<60)return;shotT=now;
      a.play('shot',()=>{a.tone({type:'square',f:1400,f1:500,dur:0.07,gain:S.shot,lp:3500});});
    },
    hit(){a.play('hit',()=>{a.noise({filter:'bandpass',f:2200,q:3,dur:0.04,gain:S.hit})})},
    kill(){
      a.play('kill',()=>{
        a.noise({filter:'bandpass',f:900,f1:300,q:1.2,dur:0.18,gain:S.kill});
        a.tone({type:'triangle',f:660,f1:220,dur:0.14,gain:S.kill*0.5});
      });
    },
    hurt(){   // dull thud on your armour
      a.play('hurt',()=>{
        a.tone({type:'sawtooth',f:180,f1:70,dur:0.25,gain:S.hurt,lp:700,lp1:200});
        a.noise({filter:'lowpass',f:600,dur:0.15,gain:S.hurt*0.7});
      });
      a.vibrate('hurt',60);
    },
    swing(){a.play('swing',()=>{a.noise({filter:'bandpass',f:1200,f1:3200,q:2,dur:0.14,gain:S.swing,attack:0.03})})},
    enemyShot(){a.play('enemy-shot',()=>{a.tone({type:'sine',f:420,f1:900,dur:0.18,gain:S.enemyShot})})},
    strikeWarn(){a.play('strike-warn',()=>{a.tone({type:'sine',f:660,dur:0.16,gain:S.strikeWarn,attack:0.03});a.tone({type:'sine',f:660,dur:0.16,gain:S.strikeWarn,attack:0.03,at:0.24})})},   // soft warning tone
    strikeLand(){   // low thud as a volley goes live
      a.play('strike-land',()=>{
        a.tone({type:'triangle',f:120,f1:50,dur:0.35,gain:S.strikeLand,lp:500});
        a.noise({filter:'lowpass',f:400,f1:120,dur:0.3,gain:S.strikeLand*0.6});
      });
    },
    jump(){   // rising whoosh into the collapsar
      a.play('jump',()=>{
        a.noise({filter:'bandpass',f:300,f1:2600,q:1.5,dur:1.1,gain:S.jump,attack:0.4});
        a.tone({type:'sine',f:220,f1:880,dur:1.1,gain:S.jump*0.4,attack:0.3});
      });
    },
    pick(){
      a.play('pick',()=>{a.tone({f:784,dur:0.12,gain:S.pick});a.tone({f:1175,dur:0.2,gain:S.pick,at:0.08});});
    },
    kia(){   // low crash, then silence
      a.play('kia',()=>{
        a.tone({type:'sawtooth',f:140,f1:40,dur:1.2,gain:S.kia,lp:1200,lp1:150,attack:0.02});
        a.noise({filter:'lowpass',f:1400,f1:120,dur:1.0,gain:S.kia});
      });
      a.vibrate('kia',[200,80,400]);
    },
    stop(){hum.stop()},
    /* The simulation's events of one frame, in order (README 10.4): each moment plays its sound. */
    events(list){for(const e of list){const f=this[ON[e.type]];if(f)f.call(this)}}
  };
}

/* Which sound each simulation event plays; tourStarted plays none. */
const ON={fired:'shot',hit:'hit',killed:'kill',hurt:'hurt',swung:'swing',enemyFired:'enemyShot',volleyShown:'strikeWarn',volleyLanded:'strikeLand',jumped:'jump',picked:'pick',died:'kia'};
