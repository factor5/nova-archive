/* Spice Run sounds and vibration, made in code with the engine's audio service (games/engine/audio.js). It reads the run's state
   each frame and the frame's events (README 12.4), and works out distance and left/right from the player in the state; the gale
   and the lightning come from the storm look helper (storm.js), and the input amount (share) from the glue.
   Continuous layers: the worm's rumble and growl (louder, brighter and faster-pulsing as it gets closer, panned toward it;
   from level 7 the second worm has its own pair, deeper by worm2Deep, so the two are told apart by ear),
   the storm's wind and grit (grow as its edge gets near), and the start screen's wind and deep thrum.
   One-shots: footsteps, the worm hearing you, the worm diving and coming up, spice, water, the noise device (picked up, planted,
   its thump, swallowed, running out), a near miss, the storm gathering and surging (level 8 on), thunder after its lightning, a rich spice patch appearing and its pieces (level 8 on), climbing onto a worm, its warning before it dives and getting off (level 10 on), a vision beginning (level 9 on; while it
   lasts a shimmering drone bends down with the slow motion and the worms and the wind dip), a level cleared, taken by the worm, lost in the storm. Levels: S in tuning.js.
   Phone speakers play little below about 150 Hz, so the low sounds carry their weight in the harmonics above that. */
import {S} from './tuning.js';
import {visionDepth, timeScale} from './sim/index.js';

const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const NONE={phase(){},frame(){},events(){},stop(){}};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function sounds(a){
  if(!a)return NONE;
  const rumble=a.layer({source:'noise',filter:'bandpass',freq:180,q:1.4,rate:1.5,depth:0.5});
  const growl=a.layer({source:'sawtooth',filter:'lowpass',freq:200,pitch:52});
  const rumble2=a.layer({source:'noise',filter:'bandpass',freq:180*S.worm2Deep,q:1.4,rate:1.2,depth:0.5});
  const growl2=a.layer({source:'sawtooth',filter:'lowpass',freq:200*S.worm2Deep,pitch:52*S.worm2Deep});
  const wind=a.layer({source:'noise',filter:'bandpass',freq:420,q:0.8,rate:0.25,depth:0.45});
  const grit=a.layer({source:'noise',filter:'highpass',freq:3500,q:0.5,rate:7,depth:0.6});
  const thrum=a.layer({source:'sine',filter:'lowpass',freq:400,pitch:62,rate:0.3,depth:0.85});
  const drone=a.layer({source:'triangle',filter:'lowpass',freq:1200,pitch:S.visionPitch,rate:4,depth:0.35});
  const all=[rumble,growl,rumble2,growl2,wind,grit,thrum,drone];
  const silence=tc=>{for(const l of all)l.set({gain:0},tc)};
  let walked=0,side=1,stormBuzzT=0;
  // one worm's rumble and growl: louder, brighter and faster-pulsing as it gets closer, panned toward it; deep lowers pitch and filter
  // dip: how much quieter it plays while a vision shows (1: not at all)
  function wormVoice(rum,gro,w,deep,dip){
    if(!w){rum.set({gain:0});gro.set({gain:0});return}
    const {dist,dx,hunt,under}=w;
    const c=clamp(1-dist/S.wormHearRange,0,1),c2=c*c,pan=clamp(dx/150,-1,1)*0.7,ug=(under?S.underGain:1)*dip;
    rum.set({gain:(S.wormBase+S.wormGain*c2*(hunt?1.35:1))*ug,freq:(140+260*c+(hunt?60:0))*(under?0.75:1)*deep,rate:(1.5+5*c+(hunt?2:0))*deep,depth:0.5+0.3*c,pan});
    gro.set({gain:S.wormGrowl*c2*(hunt?1.3:0.6)*(under?S.underGrowl:1)*dip,freq:(150+650*c)*deep,pitch:(46+18*c+(hunt?8:0))*deep,pan});
  }

  let lastT=null,lastP=null,lastLevel=null,lastFlash=null;
  const one={
    /* engine phases: start (intro bed), play (game layers, driven by tick), paused and over (fade out) */
    phase(p){
      if(p==='start'){silence(0.2);wind.set({gain:S.introWind,freq:420,rate:0.2,depth:0.5},0.6);thrum.set({gain:S.introThrum},0.8)}
      else if(p==='play')thrum.set({gain:0},0.4);
      else silence(p==='over'?0.5:0.12);
    },

    /* every update step while playing.
       worm, worm2: {dist, dx, hunt, under} for each worm (worm2 null until the second surfaces): distance and horizontal offset to it;
       hunt: it hears you; under: it is under the sand (quieter, duller). The second worm's pair plays deeper (worm2Deep, pitch and filter).
       moved: distance walked this step; share: speed as a share of the maximum (0..1); stormGap: distance to the storm's edge;
       gale: how hard a storm surge is gathering or running (0..1, level 8 on): the wind swells and brightens with it.
       vision: how deep a vision is (0..1, level 9 on), scale: the speed of time it gives: the drone swells and bends down with it,
       and the worms and the wind dip */
    tick({dt,worm,worm2,moved,share,stormGap,gale=0,vision=0,scale=1}){
      const dip=1-S.visionDip*vision;
      wormVoice(rumble,growl,worm,1,dip);
      wormVoice(rumble2,growl2,worm2,S.worm2Deep,dip);
      drone.set({gain:S.visionGain*vision,pitch:S.visionPitch*(0.5+0.5*scale),rate:2+2*scale},0.12);
      const s=clamp(1-stormGap/S.stormHearRange,0,1);
      wind.set({gain:(S.windBase+S.windGain*Math.pow(s,1.3)+S.galeWind*gale*(0.4+0.6*s))*dip,freq:350+850*s+300*gale,rate:0.2+0.7*s+1.2*gale,depth:0.45},0.15);
      grit.set({gain:S.grit*Math.pow(Math.max(0,(s-0.6)/0.4),2)*dip},0.15);
      // light pulses while the storm is right on you
      stormBuzzT-=dt;
      if(s>0.85&&stormBuzzT<=0){stormBuzzT=1.2;a.vibrate('storm',[25,60,25])}
      // footsteps: soft at a walk, louder and quicker when you run (you can hear your own noise)
      walked+=moved;
      if(walked>=S.stepLen){
        walked%=S.stepLen;side=-side;
        const g=S.stepQuiet+S.stepLoud*Math.pow(share,1.5);
        a.play('step',()=>{
          a.noise({filter:'bandpass',f:900+900*share,q:1.2,dur:0.07+0.03*share,gain:g,pan:0.15*side});
          a.noise({filter:'lowpass',f:300,dur:0.06,gain:g*0.6,pan:0.15*side});
        });
      }
    },

    warn(){   // the worm hears you and starts to hunt
      a.play('worm-hears',()=>{
        a.tone({type:'sawtooth',f:240,f1:80,dur:0.6,gain:0.22,lp:900,lp1:200,attack:0.02});
        a.noise({filter:'lowpass',f:500,f1:150,dur:0.5,gain:0.22,attack:0.03});
      });
      a.vibrate('worm-hears',[50,60,50]);
    },
    dive(){   // the worm goes under: a soft falling hiss of sand
      a.play('worm-dives',()=>{a.noise({filter:'bandpass',f:900,f1:250,q:1,dur:0.6,gain:S.diveGain,attack:0.05})});
    },
    rise(dist){   // the ring warns where it will come up: sand rising in a swell under a rising growl; a pulse when it is close
      a.play('worm-rises',()=>{
        a.noise({filter:'bandpass',f:250,f1:1100,q:1.2,dur:1.1,gain:S.riseGain,attack:0.6});
        a.tone({type:'sawtooth',f:70,f1:150,dur:1.1,gain:S.riseGain*0.6,lp:500,lp1:1200,attack:0.6});
      });
      if(dist<S.riseVibrate)a.vibrate('worm-rises',30);
    },
    surfaced(){   // it breaks the surface: a burst of sand
      a.play('worm-up',()=>{a.noise({filter:'lowpass',f:1400,f1:300,dur:0.35,gain:S.riseGain,attack:0.01})});
    },
    spice(){
      a.play('spice',()=>{
        a.tone({f:988,dur:0.35,gain:0.14});a.tone({f:1480,dur:0.35,gain:0.08,at:0.05});
        a.tone({type:'triangle',f:1976,dur:0.2,gain:0.04,at:0.08});
      });
      a.vibrate('spice',15);
    },
    water(){   // the flask picked up: a short slosh and a low clink
      a.play('water',()=>{
        a.noise({filter:'bandpass',f:700,f1:400,q:3,dur:0.25,gain:S.waterGain,attack:0.02});
        a.tone({type:'triangle',f:660,dur:0.15,gain:S.waterGain*0.5,at:0.05});
      });
      a.vibrate('water',15);
    },
    pour(){   // pouring the water: a falling splash
      a.play('pour',()=>{
        a.noise({filter:'bandpass',f:1800,f1:500,q:1.5,dur:0.5,gain:S.waterGain,attack:0.02});
        a.noise({filter:'lowpass',f:600,dur:0.3,gain:S.waterGain*0.6,at:0.1});
      });
      a.vibrate('pour',20);
    },
    stuck(){   // the worm reaches the puddle: a pained, wavering growl and a long splash while it thrashes
      a.play('worm-stuck',()=>{
        a.tone({type:'sawtooth',f:120,f1:60,dur:1.4,gain:0.2,lp:700,lp1:250,attack:0.05});
        a.tone({type:'sawtooth',f:150,f1:90,dur:1.2,gain:0.12,lp:900,at:0.5});
        a.noise({filter:'bandpass',f:1400,f1:400,q:1,dur:1.6,gain:S.waterGain,attack:0.05});
      });
      a.vibrate('worm-stuck',[40,50,40,50,40]);
    },
    device(){   // the device picked up: a short metallic clink
      a.play('device',()=>{
        a.tone({type:'triangle',f:1320,dur:0.12,gain:S.deviceGain});a.tone({type:'triangle',f:1760,dur:0.18,gain:S.deviceGain*0.6,at:0.06});
      });
      a.vibrate('device',15);
    },
    plant(){   // planting it: a dull thud into the sand
      a.play('plant',()=>{
        a.noise({filter:'lowpass',f:700,f1:200,dur:0.2,gain:S.deviceGain*1.4,attack:0.005});
        a.tone({type:'sawtooth',f:140,f1:80,dur:0.2,gain:S.deviceGain,lp:600});
      });
      a.vibrate('plant',25);
    },
    beat(dist,dx){   // its thump while it beats: a steady, rhythmic knock through the sand, panned toward it, louder the closer you are
      const c=clamp(1-dist/400,0.25,1),pan=clamp(dx/150,-1,1)*0.7;
      a.play('device-beat',()=>{
        a.tone({type:'sawtooth',f:160,f1:70,dur:0.14,gain:S.beatGain*c,lp:700,lp1:250,pan});
        a.noise({filter:'bandpass',f:400,q:1.5,dur:0.08,gain:S.beatGain*0.6*c,pan});
      });
    },
    swallow(){   // a worm reaches it: a deep growl over a crunch of metal
      a.play('device-swallowed',()=>{
        a.tone({type:'sawtooth',f:110,f1:50,dur:0.9,gain:0.22,lp:800,lp1:200,attack:0.03});
        a.noise({filter:'highpass',f:2200,dur:0.1,gain:0.2,at:0.1});
        a.noise({filter:'lowpass',f:900,f1:200,dur:0.7,gain:0.2,attack:0.02});
      });
      a.vibrate('device-swallowed',[60,40,60]);
    },
    deviceEnds(){   // it runs out: two last, fainter knocks
      a.play('device-ends',()=>{
        a.tone({type:'sawtooth',f:140,f1:70,dur:0.12,gain:S.beatGain*0.5,lp:500});
        a.tone({type:'sawtooth',f:120,f1:60,dur:0.12,gain:S.beatGain*0.25,lp:400,at:0.3});
      });
    },
    gust(gap){   // a surge gathers: the wind rises over the warning, louder the closer the front; a short pulse when you are near it
      const c=clamp(1-gap/400,0.3,1);
      a.play('storm-gathers',()=>{
        a.noise({filter:'bandpass',f:300,f1:1300,q:1.6,dur:2,gain:S.gustGain*c,attack:1.6});
        a.noise({filter:'lowpass',f:250,f1:600,dur:2,gain:S.gustGain*0.5*c,attack:1.4});
      });
      if(gap<S.surgeVibrate)a.vibrate('storm-gathers',[30,80,30]);
    },
    surge(gap){   // it breaks: a roar of wind and sand, louder the closer the front
      const c=clamp(1-gap/400,0.3,1);
      a.play('storm-surges',()=>{
        a.noise({filter:'bandpass',f:1300,f1:500,q:1,dur:1.2,gain:S.surgeGain*c,attack:0.05});
        a.noise({filter:'highpass',f:3000,dur:0.8,gain:S.grit*c,attack:0.1});
      });
    },
    thunder(pan,gap,at){   // at seconds after a flash in the storm: a soft, distant roll, panned toward it, swelling and dying away over 6 s; two rolls overlap
      const c=clamp(1-gap/400,0.3,1);
      a.play('thunder',()=>{
        a.noise({filter:'lowpass',f:420,f1:110,dur:6,gain:S.thunderGain*c,attack:0.5,at,pan});
        a.noise({filter:'lowpass',f:260,f1:90,dur:4.8,gain:S.thunderGain*0.7*c,attack:1.6,at:at+1.2,pan:pan*0.6});
      });
    },
    patch(dx){   // a rich spice patch appears: a rising shimmer, panned toward it
      const pan=clamp(dx/150,-1,1)*0.7;
      a.play('spice-patch',()=>{
        a.tone({type:'triangle',f:880,f1:1760,dur:0.9,gain:S.patchGain,attack:0.4,pan});
        a.tone({f:1320,f1:2640,dur:0.8,gain:S.patchGain*0.5,at:0.15,attack:0.3,pan});
        a.noise({filter:'highpass',f:5000,dur:0.9,gain:S.patchGain*0.4,attack:0.5,pan});
      });
    },
    richSpice(){   // a piece of a rich patch picked up: a richer chime than spice, a chord with a bright top
      a.play('rich-spice',()=>{
        a.tone({f:784,dur:0.45,gain:S.richGain});a.tone({f:1175,dur:0.45,gain:S.richGain*0.7,at:0.04});
        a.tone({f:1568,dur:0.4,gain:S.richGain*0.55,at:0.08});a.tone({type:'triangle',f:2349,dur:0.3,gain:S.richGain*0.3,at:0.12});
      });
      a.vibrate('rich-spice',20);
    },
    nearMiss(dx){   // a hunting worm only just misses you: a sharp hiss of sand and a growl that sweeps past, panned toward it, and a short buzz
      const pan=clamp(dx/150,-1,1)*0.7;
      a.play('near-miss',()=>{
        a.noise({filter:'bandpass',f:2600,f1:700,q:1.2,dur:0.45,gain:S.nearGain,attack:0.01,pan});
        a.tone({type:'sawtooth',f:150,f1:60,dur:0.6,gain:S.nearGain*0.8,lp:1200,lp1:250,attack:0.02,pan});
        a.noise({filter:'lowpass',f:700,f1:200,dur:0.4,gain:S.nearGain*0.5,at:0.12,pan:-pan*0.5});
      });
      a.vibrate('near-miss',60);
    },
    vision(){   // a vision begins: a soft, slow swell of high tones over a falling hush of sand
      a.play('vision',()=>{
        a.tone({type:'triangle',f:587,f1:392,dur:1.2,gain:S.visionChime,attack:0.3});
        a.tone({f:1175,f1:784,dur:1.1,gain:S.visionChime*0.5,at:0.1,attack:0.3});
        a.noise({filter:'highpass',f:3000,f1:1200,dur:1,gain:S.visionChime*0.5,attack:0.2});
      });
    },
    mount(){   // climbing onto a worm (level 10 on): it heaves free of the water with a rising roar and a burst of sand
      a.play('ride',()=>{
        a.tone({type:'sawtooth',f:60,f1:160,dur:0.8,gain:S.rideGain,lp:500,lp1:1400,attack:0.08});
        a.noise({filter:'lowpass',f:500,f1:1600,dur:0.6,gain:S.rideGain,attack:0.05});
        a.noise({filter:'bandpass',f:1400,f1:500,q:1.2,dur:0.5,gain:S.rideGain*0.6,at:0.3});
      });
      a.vibrate('ride',[60,40,120]);
    },
    rideWarn(){   // the ride is nearly over: two falling growls as the worm starts to sink
      a.play('ride-warn',()=>{
        a.tone({type:'sawtooth',f:150,f1:70,dur:0.5,gain:S.rideGain*0.8,lp:900,lp1:250,attack:0.03});
        a.tone({type:'sawtooth',f:130,f1:55,dur:0.6,gain:S.rideGain*0.8,lp:800,lp1:200,attack:0.03,at:0.7});
      });
      a.vibrate('ride-warn',[30,60,30]);
    },
    dismount(){   // off the worm: a soft thump onto the sand under the hiss of it diving
      a.play('ride-off',()=>{
        a.noise({filter:'lowpass',f:600,f1:200,dur:0.2,gain:S.rideGain*0.8,attack:0.005});
        a.noise({filter:'bandpass',f:900,f1:250,q:1,dur:0.7,gain:S.diveGain*1.3,attack:0.05,at:0.05});
      });
      a.vibrate('ride-off',30);
    },
    cleared(){   // a level's target reached: the worm and the storm fall quiet under the vision card, and a rising chime
      silence(0.6);
      a.play('level',()=>{
        a.tone({f:740,dur:0.5,gain:0.1});a.tone({f:988,dur:0.5,gain:0.1,at:0.12});a.tone({f:1480,dur:0.8,gain:0.08,at:0.24});
        a.tone({type:'triangle',f:1976,dur:0.6,gain:0.03,at:0.3});
      });
      a.vibrate('level',[20,60,20]);
    },
    caught(){   // roar and crunch, then silence
      silence(0.05);
      a.play('caught',()=>{
        a.tone({type:'sawtooth',f:170,f1:45,dur:1.3,gain:0.35,lp:1400,lp1:150,attack:0.03});
        a.noise({filter:'lowpass',f:900,f1:120,dur:1.2,gain:0.45,attack:0.02});
        a.noise({filter:'highpass',f:2500,dur:0.12,gain:0.3,at:0.05});
        a.noise({filter:'bandpass',f:1200,dur:0.08,gain:0.25,at:0.18});
      });
      a.vibrate('caught',[250,80,450]);
    },
    lost(){   // the wind howls up, then fades
      silence(0.3);
      a.play('storm-lost',()=>{
        a.noise({filter:'bandpass',f:500,f1:1600,q:2,dur:0.9,gain:0.35,attack:0.35});
        a.noise({filter:'bandpass',f:1600,f1:300,q:1.5,dur:1.3,gain:0.3,at:0.85});
        a.tone({f:900,f1:1400,dur:1.4,gain:0.05,at:0.2,attack:0.4});
      });
      a.vibrate('storm-lost',[120,60,120,60,300]);
    },
    stop(){for(const l of all)l.stop()}
  };

  return {
    phase:one.phase,stop:one.stop,
    /* Every frame while playing, from the state: each worm's rumble and growl, footsteps, the wind and the storm's buzz, the vision's
       drone. Nothing plays under the vision card or after the run. moved/share: the player's move this frame, as the glue shaped it
       (share: speed as a share of full, 0..1); gale and flash (the lightning now, or null: a new one rolls its thunder): the storm look helper's. */
    frame(s,{share=0,gale=0,flash=null}={}){
      const P=s.player,same=lastLevel===s.level&&lastT!==null&&s.t>=lastT;
      const dt=same?s.t-lastT:0,moved=same&&!s.ride&&lastP?dist(P,lastP):0;
      lastT=s.t;lastP={x:P.x,y:P.y};lastLevel=s.level;
      if(s.mode!=='play'||s.end)return;
      const ear=w=>w&&{dist:dist(w,P),dx:w.x-P.x,hunt:w.state==='hunt',under:w.dive!=='up'};
      one.tick({dt,worm:ear(s.worms[0]),worm2:ear(s.worms[1]),moved,share,stormGap:P.y-s.tuning.playerR-s.storm,gale,vision:visionDepth(s),scale:timeScale(s)});
      if(flash&&flash!==lastFlash)one.thunder((flash.x/s.w*2-1)*0.8,P.y-s.tuning.playerR-s.storm,flash.delay);
      lastFlash=flash;
    },
    /* The frame's events, in order (sim EVENT_TYPES), with the state after them for where the player is. */
    events(events,s){
      const P=s.player,gap=y=>P.y-s.tuning.playerR-y;
      for(const e of events){
        switch(e.type){
          case 'spicePicked':one.spice();break;
          case 'patchPicked':one.richSpice();break;
          case 'patchAppeared':one.patch(e.x-P.x);break;
          case 'wormHunts':one.warn();break;
          case 'wormDived':one.dive();break;
          case 'wormRising':one.rise(dist(e,P));break;
          case 'wormSurfaced':one.surfaced();break;
          case 'wormStuck':one.stuck();break;
          case 'nearMiss':one.nearMiss(e.x-P.x);break;
          case 'flaskTaken':one.water();break;
          case 'poured':one.pour();break;
          case 'deviceTaken':one.device();break;
          case 'planted':one.plant();break;
          case 'deviceBeat':one.beat(dist(e,P),e.x-P.x);break;
          case 'deviceSwallowed':one.swallow();break;
          case 'deviceEnded':if(e.by!=='swallowed')one.deviceEnds();break;   // as the KAPLAY game: no knocks after a swallow
          case 'stormGathers':one.gust(gap(e.y));break;
          case 'stormSurges':one.surge(gap(e.y));break;
          case 'visionStarted':one.vision();break;
          case 'mounted':one.mount();break;
          case 'rideWarned':one.rideWarn();break;
          case 'dismounted':one.dismount();break;
          case 'levelCleared':one.cleared();break;
          case 'died':if(e.by==='worm')one.caught();else one.lost();break;
        }
      }
    }
  };
}
