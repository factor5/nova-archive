/* Spice Run (Dune): game logic and drawing. Spec: games/dune/README.md. Text: game.json. Tuning: tuning.js. Sound: sounds.js.
   Collect spice. Moving fast makes noise; noise draws the worm. The storm moves in from the top; spice pushes it back.
   A run is a series of levels (levels-spec.md): collect a level's spice target and a vision card makes the break, then the
   next level starts a step harder with the storm back at its start. Rocks lie on the sand in every level: the worm cannot go
   onto them, so standing on rock is safe from it. Level 2 and levels 4 on are played at night; from level 3 the worm dives
   under the sand from time to time (in level 3 only while it roams, from level 4 also while it hunts). From level 5 the hunting
   worm is faster. From level 6 it hears you sooner, and each level a flask of water lies on the sand: pour it (its button) and a
   worm that reaches the puddle is stuck there for a moment, surfaced and harmless. From level 7 a second worm, a little slower
   and deeper-voiced, surfaces some seconds into the level; both hunt by your noise. From level 7 a noise device also lies among
   the rocks: planted on the sand (its button), it beats for a few seconds and both worms go for it instead of your noise.
   From level 8 the storm comes in waves: a slow lull, then a short surge, announced by rising wind and a churning, darker front;
   and once a level a rich patch of spice appears far away, ahead of the first worm, and fades if it is not taken.
   From level 9 every fifth spice in a level brings a vision: time slows for a moment and a dotted line shows the route each worm
   will take over the next few seconds, and a hunting worm that loses you keeps searching where it last heard you for a while.
   From level 10 you can ride a worm stuck in the water, or a surfaced worm close by while you are silent: its Ride button mounts it, the joystick steers it for a few seconds and its
   head sweeps up spice; the storm still kills, the other worm cannot hear you; then it dives and drops you (or you dismount).
   A hunting worm that passes just outside catch range while you are off rock is a near miss: a hiss, a buzz and a spray of sand.
   The score is the run's total spice; the game-over line adds the level reached, the time played and the near misses.
   World units: the shorter side of the play area is always 360 units, so the game feels the same on any screen.
   Implements the engine contract (games/engine/README.md); imports nothing outside this package. */
import {C as BASE,D,JOY} from './tuning.js';
import {sounds} from './sounds.js';

// a seeded random stream; get() and set() read and restore its state, so a vision can play the worms forward and put it back
function rng(seed){let a=seed>>>0;const f=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
  f.get=()=>a;f.set=v=>{a=v};return f}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a));

/* Vision lines on the card between levels, in our own words, from the approved plot moments 2, 1, 5 and 4 (README.md sections 2 and 3).
   After level n the card shows LINES[(n-1) % 4]: one line per level for levels 1 to 4, then they come round again. */
const LINES=[
  'The spice is thick here. For a moment you see the desert ahead as if you had already crossed it.',
  'Dawn. Somewhere behind the storm, the ones who betrayed you are still searching.',
  'In a vision you glimpse riders on the backs of the great worms.',
  'The desert people walk without rhythm. The sand carries no sound of them.'
];
/* What the card names as coming next, by the level about to start (levels-spec.md 2.3 and section 3). */
const NEXT=n=>n===2?'Night falls':n===3?'The worm dives':n===4?'Night, and the worm dives while it hunts':n===5?'The worm is faster now':n===6?'A flask of water; the worm listens closer':n===7?'Two worms now, and a device among the rocks':n===8?'The storm comes in waves; rich spice glints far off':n===9?'The spice opens your eyes; the worm searches longer':n===10?'Climb onto the worm and ride':'';
/* Night (levels-spec.md 2.4): level 2 and from level 4 on. */
const isNight=n=>n===2||n>=4;
/* Rocks (levels-spec.md 2.5): every level (level 3 on until the diving task; the author: rocks are there to make it easier). */
const hasRocks=n=>n>=1;
/* Diving (levels-spec.md 2.7): from level 3 the worm dives while it roams; from level 4 also while it hunts. */
const dives=n=>n>=3;
const divesHunting=n=>n>=4;
/* Harder levels (levels-spec.md 2.8): from level 5 the hunting worm is faster (wormFaster in tuning.js, a factor for every difficulty). */
const isFaster=n=>n>=5;
/* Level 6 on (levels-spec.md 2.9): water, and the worm hears you sooner (hearSharper in tuning.js, a factor for every difficulty). */
const hasWater=n=>n>=6;
const isSharper=n=>n>=6;
/* Level 7 on (levels-spec.md 2.8 and 2.9): a second worm surfaces worm2At seconds into the level, and a noise device lies among the rocks. */
const hasTwo=n=>n>=7;
const hasDevice=n=>n>=7;
/* Level 8 on (levels-spec.md 2.10): the storm comes in waves, a lull and then a surge, instead of a steady crawl. */
const hasWaves=n=>n>=8;
/* Level 8 on (levels-spec.md 2.10): one rich spice patch per level. */
const hasPatch=n=>n>=8;
/* Level 9 on (levels-spec.md 2.12): visions every visionEvery spice in a level. */
const hasVisions=n=>n>=9;
/* Level 9 on (levels-spec.md 2.6): longer hunts, a worm that reaches where it heard you keeps searching there searchLonger seconds. */
const huntsLonger=n=>n>=9;
/* Level 10 on (levels-spec.md 2.13): riding the worm, a worm stuck in a water puddle or a surfaced worm close by while you are silent. */
const hasRide=n=>n>=10;

export default function start(k,{seed,canvas,reducedMotion,audio,onScore,onGameOver,settings={},test={}}){
  // settings (README.md, Settings): difficulty replaces some tuning values; joystick size and the silent ring are the player's choice.
  // test.tuning: test-only overrides from the engine's test hook (games/engine/README.md), e.g. one spice per level; never set in play
  const C=Object.assign({},BASE,D[settings.difficulty]||{},{joyR:JOY[settings.joystick]||BASE.joyR},test&&test.tuning||{});
  const ring=settings.ring!==false;
  // hunting mark (where the hunting worm last heard you, and its dotted path there): Auto shows it on Easy only
  const mark=settings.mark===true||(settings.mark!==false&&settings.difficulty==='easy');
  const targetOf=n=>C.targets[Math.min(n,C.targets.length)-1];   // spice to collect in level n; the last target repeats
  const R=rng(seed);
  // the worms' own random stream (where a roaming worm heads, how long it stays up or under): only the worms draw from it, so a
  // vision that plays them forward from a copy of it shows the route they really take if they hear nothing new
  const WR=rng(seed^0x5bd1e995),wrnd=(a,b)=>a+WR()*(b-a);
  const snd=sounds(audio),quiet=sounds(null);
  let u=1,W=C.side,H=C.side;           // pixels per unit, world size in units
  function measure(){u=Math.min(k.width(),k.height())/C.side;W=k.width()/u;H=k.height()/u}
  measure();
  const P={x:W/2,y:H*0.62,vx:0,vy:0};
  let noise=0,storm=C.stormStart,t=0,score=0,alive=true,shake=0,spawnT=[];
  // storm waves (level 8 on): wave is the time into the storm's cycle (a lull, its warning, then a surge); gale how wild the front
  // looks and the wind sounds, 0 (calm) to 1 (surging); stripes, how far its stripes have moved (faster in a surge)
  let wave=0,gale=0,stripes=0;
  const lullLast=()=>C.stormCycle-C.stormSurgeLast;
  const wavePhase=()=>!hasWaves(level)?'steady':wave<lullLast()-C.stormWarn?'lull':wave<lullLast()?'warn':'surge';
  // levels: level, spice collected in it, time in it; card: the vision card between levels (null while playing a level)
  // test.level: test-only, start the run at this level (so a test reaches rocks without playing two levels first)
  // settings.start: the Start at level setting, offered only with the playtest tools on (a test run: no best score)
  let level=test&&test.level||settings.start||1,levelSpice=0,tInLevel=0,card=null,cardEnd='',playing=false;
  // dark: how far night has fallen, 0 (day) to 1 (night); it fades at the start of a level (at once with reduced motion), never mid-level
  let dark=0;
  const spice=[];
  // rocks: {x,y,r} plus the drawn shape. The worm's head stays keepOff outside r; standing within r is safe from the worm
  let rocks=[];
  const keepOff=C.wormR*0.7;
  const rockAt=(x,y,pad=0)=>rocks.find(o=>Math.hypot(x-o.x,y-o.y)<o.r+pad);
  const dunes=Array.from({length:14},()=>({y:R(),a:4+R()*10,f:0.006+R()*0.01,p:R()*6.28}));
  const rnd=(a,b)=>a+R()*(b-a);
  // water (levels-spec.md 2.9): the flask on the sand (null once picked up, lost to the storm or in levels without water),
  // whether you carry it, and the puddle you poured ({x,y,t}: t is the time before it dries up)
  let flask=null,carried=false,puddle=null;
  // the noise device (levels-spec.md 2.9): on the ground among the rocks (null once picked up), whether you carry it, and the planted
  // device beating ({x,y,t,beat}: t is the time it still beats, beat the time to its next thump)
  let device=null,carriedDevice=false,beacon=null;
  // rich spice patch (levels-spec.md 2.10): patchT, the time into the level when it is due (null once it has come, or in levels
  // without one); patch, the one on the sand ({pieces:[{x,y}], t: time before untaken pieces are gone, age: time since it appeared})
  let patchT=null,patch=null;
  // near misses (README.md 10.4): how many this run, and the sprays of sand they throw up ({x,y,dir,age})
  let nearMisses=0;const sprays=[];
  // vision (levels-spec.md 2.12, level 9 on): null, or {t: seconds it has shown, in real time, paths: one per worm, its head and
  // then dots every visionDot units along the route it will take}
  let vision=null;
  // riding (levels-spec.md 2.13, level 10 on): null, or {w: the worm you ride, t: seconds left, warned: whether its warning has played}
  let ride=null;
  const nearRange=()=>(C.wormR+C.playerR)*C.nearMiss;
  const hearAt=()=>C.hearAt*(isSharper(level)?C.hearSharper:1);
  // a worm surfaces at a random point on the left, right or bottom edge (the storm holds the top), well away from you
  // and, for the second worm, from the first (far: try for that much room, else take the point with the most)
  // second: the second worm (levels-spec.md 2.10), a little slower (worm2Slow) and deeper-voiced
  function wormStart(second){
    let best=null;
    const far=second?Math.max(C.wormStartAway,Math.min(W,H)*0.6):C.wormStartAway;
    for(let i=0;i<(second?24:12);i++){
      const side=Math.floor(R()*3);
      const p=side===0?{x:0,y:rnd(H*0.35,H)}:side===1?{x:W,y:rnd(H*0.35,H)}:{x:rnd(0,W),y:H};
      p.d=Math.hypot(p.x-P.x,p.y-P.y);
      if(second)for(const o of worms)p.d=Math.min(p.d,Math.hypot(p.x-o.x,p.y-o.y));
      if(!best||p.d>best.d)best=p;
      if(p.d>=far)break;
    }
    const tx=rnd(W*0.2,W*0.8),ty=rnd(H*0.45,H*0.85);
    // dive: 'up' (above the sand), 'sink' (going under), 'under', 'rise' (the ring warns where it comes up); diveT: time left in that phase
    return {x:best.x,y:best.y,sx:best.x,sy:best.y,dir:Math.atan2(ty-best.y,tx-best.x),state:'roam',tx,ty,trail:[],speed:C.wormRoam,orbit:0,
      dive:'up',diveT:rnd(C.diveEvery[0],C.diveEvery[1]),rx:0,ry:0,underAt:0,stuck:0,
      search:0,   // longer hunts (level 9 on): seconds it still searches round where it heard you, 0 when it is not searching
      nearArmed:true,nearBest:Infinity,   // near misses: whether this pass can still count one, and its closest distance so far
      second:!!second,slow:second?C.worm2Slow:1};
  }
  // worms[0] is there from the start of every level; worms[1], the second worm, surfaces in level 7 on (levels-spec.md 2.10)
  const worms=[];
  const worm=wormStart();worms.push(worm);
  const fillTrail=w=>{w.trail.length=0;for(let i=0;i<C.wormLen;i++)w.trail.push({x:w.x,y:w.y})};
  function resetWorm(){worms.length=1;Object.assign(worm,wormStart());fillTrail(worm)}
  function addWorm2(){const w=wormStart(true);fillTrail(w);worms.push(w);snd.surfaced()}
  // somewhere new for a roaming worm to head for, off the rocks (r: the random range to draw from, the worms' stream by default)
  function roamTo(w,r=wrnd){
    for(let i=0;i<20;i++){
      w.tx=r(20,W-20);w.ty=r(Math.max(storm,0)+40,H-20);
      if(!rockAt(w.tx,w.ty,keepOff+16))return;
    }
  }
  /* Rocks at the start of a level (levels-spec.md 2.5): one to three patches, never in the storm, never where the worm surfaces,
     never under the player, with room for the worm to pass between them and the edges. Placed before the spice, which avoids them. */
  function placeRocks(){
    rocks=[];
    if(!hasRocks(level))return;
    const n=1+Math.floor(R()*3);
    for(let tries=0;rocks.length<n&&tries<80;tries++){
      const r=rnd(C.rockMin,C.rockMax),x=rnd(r+30,W-r-30),y=rnd(Math.max(H*0.3,r+60),H-r-30);
      if(Math.hypot(x-P.x,y-P.y)<r+C.playerR+30||Math.hypot(x-worm.x,y-worm.y)<r+C.wormR+50)continue;
      if(rocks.some(o=>Math.hypot(x-o.x,y-o.y)<r+o.r+2*C.wormR+20))continue;
      // the drawn shape: an irregular outline close to r, a lighter facet and a couple of cracks
      const m=7+Math.floor(R()*3),a0=R()*6.28;
      const pts=Array.from({length:m},(_,i)=>{const a=a0+i/m*6.28+rnd(-0.2,0.2),f=rnd(0.9,1.06);return {x:Math.cos(a)*r*f,y:Math.sin(a)*r*f}});
      const cracks=Array.from({length:2},()=>{const a=R()*6.28,b=a+rnd(-0.6,0.6);return [{x:Math.cos(a)*r*0.15,y:Math.sin(a)*r*0.15},{x:Math.cos(b)*r*0.7,y:Math.sin(b)*r*0.7}]});
      rocks.push({x,y,r,pts,cracks});
    }
    if(rockAt(worm.tx,worm.ty,keepOff+16))roamTo(worm);
  }
  function placeSpice(){
    for(let i=0;i<40;i++){
      const s={x:rnd(20,W-20),y:rnd(Math.max(storm,0)+50,H-20)};
      if(rockAt(s.x,s.y,C.spiceR+4))continue;   // no spice on rock
      if(i>=20||Math.hypot(s.x-P.x,s.y-P.y)>60){spice.push(s);return}
    }
    spice.push({x:rnd(20,W-20),y:rnd(Math.max(storm,0)+50,H-20)});
  }
  /* The flask (levels-spec.md 2.9): one per level from level 6, on sand, away from you, the storm and where the worm surfaced. */
  function placeFlask(){
    flask=null;
    if(!hasWater(level))return;
    for(let i=0;i<40;i++){
      const f={x:rnd(30,W-30),y:rnd(Math.max(storm,0)+70,H-30)};
      // far enough from rock that picking it up never leaves you on rock, where you cannot pour it
      if(rockAt(f.x,f.y,C.pickup+C.playerR+6)||Math.hypot(f.x-worm.x,f.y-worm.y)<60)continue;
      if(i>=30||Math.hypot(f.x-P.x,f.y-P.y)>90){flask=f;return}
    }
  }
  /* The device (levels-spec.md 2.9): one per level from level 7, lying on a rock (on sand if the level has no rock). */
  function placeDevice(){
    device=null;
    if(!hasDevice(level))return;
    if(rocks.length){const o=rocks[Math.floor(R()*rocks.length)],a=R()*6.28;device={x:o.x+Math.cos(a)*o.r*0.35,y:o.y+Math.sin(a)*o.r*0.35};return}
    device={x:rnd(30,W-30),y:rnd(Math.max(storm,0)+70,H-30)};
  }
  /* The rich patch (levels-spec.md 2.10): 3 to 5 pieces close together, at least half the shorter side of the screen from you, never
     in or near the storm, on rock or near a worm's head; among the places that fit, the one nearest where the first worm is heading,
     so taking it is a risk. False if no place fits right now (it is tried again a second later). */
  function placePatch(){
    const n=C.patchMin+Math.floor(R()*(C.patchMax-C.patchMin+1)),sp=C.patchSpread,m=sp+C.richR+6,top=Math.max(storm,0)+C.patchFront+sp;
    if(top>H-m)return false;
    const w=worms[0],far=Math.hypot(w.tx-w.x,w.ty-w.y)>40;
    const aim=far?{x:w.tx,y:w.ty}:{x:w.x+Math.cos(w.dir)*120,y:w.y+Math.sin(w.dir)*120};
    let best=null;
    for(let i=0;i<40;i++){
      const c={x:rnd(m,W-m),y:rnd(top,H-m)};
      if(Math.hypot(c.x-P.x,c.y-P.y)<Math.min(W,H)/2)continue;
      if(worms.some(o=>Math.hypot(c.x-o.x,c.y-o.y)<C.patchWorm+sp))continue;
      const pieces=[];
      for(let j=0;j<60&&pieces.length<n;j++){
        const a=R()*6.28,d=sp*Math.sqrt(R()),q={x:c.x+Math.cos(a)*d,y:c.y+Math.sin(a)*d};
        if(rockAt(q.x,q.y,C.richR+4)||pieces.some(o=>Math.hypot(q.x-o.x,q.y-o.y)<C.richR*2.4))continue;
        pieces.push(q);
      }
      if(pieces.length<n)continue;
      const d=Math.hypot(c.x-aim.x,c.y-aim.y);
      if(!best||d<best.d)best={d,c,pieces};
    }
    if(!best)return false;
    patch={pieces:best.pieces,t:C.patchLast,age:0};snd.patch(best.c.x-P.x);
    return true;
  }
  // at the start of a level: no patch yet, and when one is due
  function schedulePatch(){patch=null;patchT=hasPatch(level)?rnd(C.patchAt[0],C.patchAt[1]):null}
  const canUse=()=>!card&&alive&&playing&&!rockAt(P.x,P.y);   // not on rock: the worm cannot come there anyway
  function pour(){
    if(!carried||ride||!canUse())return;
    carried=false;puddle={x:P.x,y:P.y,t:C.puddleLast};snd.pour();
  }
  // planting the device: both worms go for it and ignore your noise while it beats
  function plant(){
    if(!carriedDevice||ride||!canUse())return;
    carriedDevice=false;beacon={x:P.x,y:P.y,t:C.deviceBeat,beat:0};snd.plant();
  }
  // the device is swallowed, runs out or is lost to the storm: the worms lose its beat and roam until they hear you again
  function beaconGone(){
    beacon=null;
    for(const w of worms)if(!w.stuck){w.state='roam';w.search=0;roamTo(w)}
  }
  placeRocks();
  for(let i=0;i<C.spiceCount;i++)placeSpice();
  placeFlask();
  placeDevice();
  schedulePatch();
  fillTrail(worm);

  /* Levels (levels-spec.md 2.1 to 2.3). The card stops the run's clock: nothing moves until it goes, by time or by a tap or key. */
  function clearLevel(){
    vision=null;ride=null;   // the card ends a ride; the next level brings the worms back afresh
    const next=NEXT(level+1);
    card={level,line:LINES[(level-1)%LINES.length],next,t:0,dur:C.cardSeconds+(next?C.cardPerNews:0)};
    joy.id=null;joy.dx=joy.dy=0;snd.cleared();
  }
  function nextLevel(how){
    cardEnd=how;card=null;vision=null;level++;levelSpice=0;tInLevel=0;
    sprays.length=0;
    // the storm back at its start, the worm resurfaces at an edge away from you, new spice; you stay where you are, in silence
    storm=C.stormStart;noise=0;resetWorm();placeRocks();
    wave=0;gale=0;   // the storm's cycle starts again from a lull
    spice.length=0;spawnT=[];for(let i=0;i<C.spiceCount;i++)placeSpice();
    // an unused flask or puddle does not carry over
    carried=false;puddle=null;placeFlask();
    // nor an unused device
    carriedDevice=false;beacon=null;placeDevice();
    // nor a patch
    schedulePatch();
  }
  const goOn=()=>{if(card&&playing&&alive&&card.t>=C.cardSkipAfter)nextLevel('tap')};

  /* Input: one pointer (touch, mouse or pen) is a floating joystick; keyboard as a fallback. The water and the device you carry each
     have a button on screen (levels-spec.md 2.11), at the bottom right, usable with a second thumb while the first one drags. */
  const joy={id:null,ox:0,oy:0,dx:0,dy:0};
  const pos=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*k.width()/r.width,(e.clientY-r.top)*k.height()/r.height]};
  // the buttons, in screen pixels, right-aligned at the bottom: each shows only while you carry its item; the water, when you
  // carry it, is always the one in the corner
  // riding (level 10 on): Ride shows to the left of them while a worm can be mounted; during a ride only Dismount shows, in the corner
  function buttons(){
    const r=C.btnR,y=k.height()-14-r,out=[];
    const ids=ride?['dismount']:[carried&&'water',carriedDevice&&'device',mountable()&&'ride'].filter(Boolean);
    for(const id of ids)out.push({id,x:k.width()-14-r-out.length*(2*r+14),y,r});
    return out;
  }
  const down=e=>{
    if(card){goOn();e.preventDefault();return}
    const [x,y]=pos(e),b=buttons().find(b=>Math.hypot(x-b.x,y-b.y)<b.r+6);
    if(b){if(b.id==='water')pour();else if(b.id==='device')plant();else if(b.id==='ride')mount();else dismount();e.preventDefault();return}
    if(joy.id!==null)return;joy.id=e.pointerId;joy.ox=x;joy.oy=y;joy.dx=joy.dy=0;try{canvas.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()};
  const move=e=>{
    if(e.pointerId!==joy.id)return;
    const [x,y]=pos(e);let dx=x-joy.ox,dy=y-joy.oy;const len=Math.hypot(dx,dy);
    // the base follows the thumb once it passes the edge, so changing direction is immediate
    if(len>C.joyR){const f=1-C.joyR/len;joy.ox+=dx*f;joy.oy+=dy*f;dx=x-joy.ox;dy=y-joy.oy}
    joy.dx=dx;joy.dy=dy;e.preventDefault()};
  const up=e=>{if(e.pointerId!==joy.id)return;joy.id=null;joy.dx=joy.dy=0};
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  // any key goes on from the card, except the engine's own keys (pause, sound) and held keys repeating
  // Space pours the water you carry, E plants the device, R rides a worm or dismounts
  const key=e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
    if(!card){
      if(e.key===' '&&playing&&alive&&!ride){pour();e.preventDefault()}
      else if((e.key==='e'||e.key==='E')&&playing&&alive&&!ride)plant();
      else if((e.key==='r'||e.key==='R')&&playing&&alive){if(ride)dismount();else mount()}
      return}
    if(/^(Escape|p|P|m|M|Shift|Tab)$/.test(e.key))return;goOn()};
  document.addEventListener('keydown',key);
  // the canvas is resized by KAPLAY after the window's resize event, so check its size every frame instead
  let seenW=k.width(),seenH=k.height();
  // on a resize (e.g. turning the phone) everything keeps its place relative to the screen, so the storm cannot jump onto you
  const onResize=()=>{
    seenW=k.width();seenH=k.height();
    const W0=W,H0=H;measure();const sx=W/W0,sy=H/H0;
    const fit=(o,r)=>{o.x=clamp(o.x*sx,r,W-r);o.y=clamp(o.y*sy,r,H-r)};
    fit(P,C.playerR);for(const s of spice)fit(s,20);if(flask)fit(flask,20);if(puddle)fit(puddle,0);if(beacon)fit(beacon,0);if(device){device.x*=sx;device.y*=sy}if(patch)for(const q of patch.pieces)fit(q,10);for(const o of rocks){o.x*=sx;o.y*=sy}
    for(const w of worms){fit(w,0);for(const a of w.trail){a.x*=sx;a.y*=sy}w.tx*=sx;w.ty*=sy;w.rx*=sx;w.ry*=sy}
    if(vision)for(const path of vision.paths)for(const q of path){q.x*=sx;q.y*=sy}
    storm=storm>0?storm*sy:storm;
  };

  function input(){
    if(joy.id!==null){
      const len=Math.hypot(joy.dx,joy.dy);
      if(len<C.joyDead)return [0,0,0];
      const d=Math.min(1,(len-C.joyDead)/(C.joyR-C.joyDead));
      return [joy.dx/len,joy.dy/len,Math.pow(d,C.joyCurve)];   // speed as a share of maxSpeed
    }
    let x=0,y=0;
    if(k.isKeyDown('left')||k.isKeyDown('a'))x--;
    if(k.isKeyDown('right')||k.isKeyDown('d'))x++;
    if(k.isKeyDown('up')||k.isKeyDown('w'))y--;
    if(k.isKeyDown('down')||k.isKeyDown('s'))y++;
    if(!x&&!y)return [0,0,0];
    const l=Math.hypot(x,y);
    return [x/l,y/l,k.isKeyDown('shift')?1:0.34];
  }

  // the game-over line (README.md 3 and 10.4): the level reached, the time played (without vision cards and pauses) and the near misses
  const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function end(reason){alive=false;vision=null;ride=null;if(reason==='Taken by the worm')snd.caught();else snd.lost();if(!reducedMotion)shake=0.35;
    onGameOver(score,reason,{detail:'Reached level '+level+' · '+clock(t)+' · '+nearMisses+(nearMisses===1?' near miss':' near misses')})}

  /* Near misses (README.md 10.4): a surfaced, hunting worm whose head comes within nearRange of you while you are off rock, and
     then moves away again without taking you. One per pass: the worm must go back beyond nearRearm times the range first. */
  function nearStep(w){
    const d=Math.hypot(w.x-P.x,w.y-P.y),near=nearRange();
    if(d>near*C.nearRearm){w.nearArmed=true;w.nearBest=Infinity;return}
    if(!w.nearArmed||d>=near||w.dive!=='up'||w.stuck>0||w.state!=='hunt'||rockAt(P.x,P.y))return;
    if(d<w.nearBest){w.nearBest=d;return}
    if(d>w.nearBest+C.nearPast){
      w.nearArmed=false;nearMisses++;snd.nearMiss(w.x-P.x);
      if(!reducedMotion)sprays.push({x:w.x,y:w.y,dir:w.dir,age:0});
    }
  }

  /* Rocks in the worm's way (levels-spec.md 2.5). head: the way to where it is going, toT: how far that is, onT: the rock that place
     is on, if any. Near that rock it circles it (one way round, the shorter way first) until it hears you elsewhere or gives up;
     otherwise it heads past the edge of the nearest rock in its way. */
  function steer(worm,head,toT,onT){
    if(onT){
      const d=Math.hypot(worm.x-onT.x,worm.y-onT.y),ring=onT.r+keepOff+6;
      if(d<ring+C.rockLook*0.5){
        const a=Math.atan2(worm.y-onT.y,worm.x-onT.x);
        if(!worm.orbit)worm.orbit=ang(Math.atan2(worm.ty-onT.y,worm.tx-onT.x)-a)>=0?1:-1;
        // along the edge, leaning in when too far out and out when too close
        return a+worm.orbit*(Math.PI/2+clamp((d-ring)/12,-0.6,0.6));
      }
    }
    worm.orbit=0;
    let best=null;
    for(const o of rocks){
      if(o===onT)continue;
      const dx=o.x-worm.x,dy=o.y-worm.y,d=Math.hypot(dx,dy),z=o.r+keepOff+10;
      if(d>z+C.rockLook||d-z>toT)continue;
      const toR=Math.atan2(dy,dx),off=ang(head-toR),half=Math.asin(Math.min(1,z/d));
      if(Math.abs(off)>Math.PI/2||Math.abs(off)>=half)continue;   // behind it, or the way past is clear
      if(!best||d<best.d)best={d,toR,off,half};
    }
    return best?best.toR+(best.off>=0?1:-1)*best.half:head;
  }

  /* Diving (levels-spec.md 2.7). Under the sand it moves, hears and steers round rocks as above, but cannot take you. It comes up
     when its time is over (in level 3, if it heard you while under, once it is near where it heard you), never close to you:
     first a ring on the sand marks the place for surfaceWarn while it holds still, and if you step into the ring it stays under. */
  function diveStep(w,dt,env){
    if(!dives(level)||w.stuck>0)return;
    const snd=env.snd;
    w.diveT-=dt;
    const away=Math.hypot(w.x-P.x,w.y-P.y);
    if(w.dive==='up'){
      if(w.diveT>0)return;
      // in level 3 it does not dive while it hunts: it waits, and dives a little after it gives up
      if(w.state==='hunt'&&!divesHunting(level)){w.diveT=2;return}
      w.dive='sink';w.diveT=C.diveSink;snd.dive();
      if(w.state==='roam')roamTo(w,env.rnd);   // hidden, it may change direction
    }else if(w.dive==='sink'){
      if(w.diveT<=0){w.dive='under';w.diveT=env.rnd(C.diveFor[0],C.diveFor[1]);w.underAt=t}
    }else if(w.dive==='under'){
      const near=!divesHunting(level)&&w.state==='hunt'&&Math.hypot(w.tx-w.x,w.ty-w.y)<C.surfaceNear;
      if((w.diveT<=0||near)&&away>=C.surfaceAway){w.dive='rise';w.diveT=C.surfaceWarn;w.rx=w.x;w.ry=w.y;snd.rise(away)}
    }else if(w.dive==='rise'&&w.diveT<=0){
      if(away<C.wormR+C.playerR+12){w.dive='under';w.diveT=0.8;w.underAt=t}   // you stepped into the ring: it stays under a moment longer
      else{w.dive='up';w.diveT=env.rnd(C.diveEvery[0],C.diveEvery[1]);snd.surfaced()}
    }
  }

  /* One worm's step: hears noise, hunts the last place it heard you, roams when it loses you, dives, steers round rocks, can be
     caught by the puddle. Each worm hears and moves on its own; the second is a little slower (w.slow). True if it takes you.
     env: what it hears and meets ({noise, beacon, puddle, snd, rnd, trap(), swallow()}): the game itself (playEnv), or a vision's
     copy that plays the worms forward without touching the game (predict). */
  function wormStep(worm,dt,diff,env){
    const {noise,beacon,snd}=env;
    // stuck at a puddle (levels-spec.md 2.9) it neither hears nor moves; then it roams on, having lost you
    if(worm.stuck>0){worm.stuck-=dt;worm.search=0;if(worm.stuck<=0){worm.stuck=0;worm.state='roam';roamTo(worm,env.rnd)}}
    // while the device beats (levels-spec.md 2.9) it goes for the device and does not hear you
    else if(beacon){worm.state='hunt';worm.search=0;worm.tx=beacon.x;worm.ty=beacon.y}
    else if(!ride&&noise>hearAt()){if(worm.state!=='hunt')snd.warn();worm.state='hunt';worm.search=0;worm.tx=P.x;worm.ty=P.y}
    const toT=Math.hypot(worm.tx-worm.x,worm.ty-worm.y);
    // where it heard you may be on rock: then it counts as there once it is as close as the rock lets it get
    const onT=rockAt(worm.tx,worm.ty,keepOff);
    const reach=onT?onT.r+keepOff-Math.hypot(worm.tx-onT.x,worm.ty-onT.y)+16:12;
    // longer hunts (levels-spec.md 2.6, level 9 on): having reached where it heard you, it keeps searching there for searchLonger,
    // still hunting (it hears you as usual: hearing you again sets search back to 0 above), then roams
    if(worm.search>0){
      worm.search-=dt;
      if(worm.search<=0){worm.search=0;worm.state='roam';roamTo(worm,env.rnd)}
    }else if(toT<reach&&!beacon&&(worm.state==='roam'||noise<=hearAt())){
      if(worm.state==='hunt'&&huntsLonger(level))worm.search=C.searchLonger;
      else{worm.state='roam';roamTo(worm,env.rnd)}
    }
    diveStep(worm,dt,env);
    // searching on the sand it circles close round the place, as round a small rock of radius searchR; on rock, round the rock (steer)
    const round=worm.search>0&&!onT?{x:worm.tx,y:worm.ty,r:Math.max(1,C.searchR-keepOff-6)}:onT;
    const head=steer(worm,Math.atan2(worm.ty-worm.y,worm.tx-worm.x),toT,round);
    const turn=C.wormTurn*Math.sqrt(diff)*dt;
    worm.dir+=clamp(ang(head-worm.dir),-turn,turn);
    const fast=isFaster(level)?C.wormFaster:1;
    const heard=beacon?0:noise;   // drawn by the device, your noise does not speed it up
    const wantSpeed=(worm.state==='hunt'?(C.wormHunt+C.wormHuntLoud*heard)*fast:C.wormRoam)*diff*worm.slow;
    worm.speed=wantSpeed>worm.speed?Math.min(wantSpeed,worm.speed+C.wormAccel*fast*diff*worm.slow*dt):Math.max(wantSpeed,worm.speed-C.wormBrake*dt);
    if(worm.dive==='rise'||worm.stuck>0)worm.speed=0;   // it holds still under the warning ring, and while stuck at a puddle
    worm.x=clamp(worm.x+Math.cos(worm.dir)*worm.speed*dt,0,W);
    worm.y=clamp(worm.y+Math.sin(worm.dir)*worm.speed*dt,0,H);
    offRock(worm);
    trailOn(worm);
    // a surfaced worm whose head reaches the puddle is stuck there, and the puddle is used up
    const pd=env.puddle;
    if(pd&&worm.dive==='up'&&!worm.stuck&&Math.hypot(worm.x-pd.x,worm.y-pd.y)<C.puddleR+C.wormR*0.5){worm.stuck=C.wormStuck;worm.speed=0;env.trap()}
    // a surfaced worm whose head reaches the beating device swallows it
    if(env.beacon&&worm.dive==='up'&&!worm.stuck&&Math.hypot(worm.x-env.beacon.x,worm.y-env.beacon.y)<C.wormR+C.deviceR)env.swallow();
    // while you ride a worm (level 10 on) the other cannot take you
    return !ride&&worm.dive==='up'&&!worm.stuck&&Math.hypot(worm.x-P.x,worm.y-P.y)<C.wormR+C.playerR&&!rockAt(P.x,P.y);
  }
  // the worm cannot go onto rock: if its turn was too wide, it slides along the edge
  function offRock(worm){
    for(const o of rocks){
      const dx=worm.x-o.x,dy=worm.y-o.y,dd=Math.hypot(dx,dy),z=o.r+keepOff;
      if(dd<z){const a=dd?Math.atan2(dy,dx):worm.dir+Math.PI;worm.x=o.x+Math.cos(a)*z;worm.y=o.y+Math.sin(a)*z}
    }
  }
  function trailOn(worm){
    const last=worm.trail[0];
    if(Math.hypot(worm.x-last.x,worm.y-last.y)>5){worm.trail.unshift({x:worm.x,y:worm.y});worm.trail.length=C.wormLen}
  }

  /* Riding the worm (levels-spec.md 2.13, level 10 on). A worm stuck in a water puddle, or a surfaced worm while you are silent (your
     noise has died away to nothing), its head within mountRange of you, can be mounted with the Ride button (R). You sit on its head: the joystick steers it (rideSpeed, it never stops), it cannot go onto
     rock, its head sweeps up spice within rideSweep. The other worm cannot hear you, so it roams. After rideLast (a warning over the last
     rideWarn) or on Dismount it dives and drops you where you are, in silence, and heads away from you, roaming, having lost you. */
  function mountable(){
    if(!hasRide(level)||ride||card||!alive||!playing)return null;
    const silent=noise<=0;
    return worms.find(w=>(w.stuck>0||silent)&&w.dive==='up'&&Math.hypot(w.x-P.x,w.y-P.y)<C.mountRange)||null;
  }
  function mount(){
    const w=mountable();if(!w)return;
    ride={w,t:C.rideLast,warned:false};
    w.stuck=0;w.state='roam';w.search=0;w.speed=C.rideSpeed*C.rideIdle;w.orbit=0;
    P.x=clamp(w.x,C.playerR,W-C.playerR);P.y=clamp(w.y,C.playerR,H-C.playerR);noise=0;
    // the other worm loses you (unless the device draws it)
    for(const o of worms)if(o!==w&&!o.stuck&&!beacon&&o.state==='hunt'){o.state='roam';o.search=0;roamTo(o)}
    snd.mount();
  }
  function dismount(){
    if(!ride)return;
    const w=ride.w;ride=null;noise=0;
    w.dive='sink';w.diveT=C.diveSink;w.state='roam';w.search=0;
    // it heads for the place, of a few, furthest from you
    let best=null;
    for(let i=0;i<8;i++){roamTo(w);const d=Math.hypot(w.tx-P.x,w.ty-P.y);if(!best||d>best.d)best={d,x:w.tx,y:w.ty}}
    w.tx=best.x;w.ty=best.y;
    snd.dismount();
  }
  function rideStep(dt){
    const w=ride.w,[ix,iy,d]=input();
    if(d>0){const turn=C.rideTurn*dt;w.dir+=clamp(ang(Math.atan2(iy,ix)-w.dir),-turn,turn)}
    const want=C.rideSpeed*(C.rideIdle+(1-C.rideIdle)*d);
    w.speed=want>w.speed?Math.min(want,w.speed+C.rideAccel*dt):Math.max(want,w.speed-C.rideAccel*dt);
    w.x=clamp(w.x+Math.cos(w.dir)*w.speed*dt,C.playerR,W-C.playerR);
    w.y=clamp(w.y+Math.sin(w.dir)*w.speed*dt,C.playerR,H-C.playerR);
    offRock(w);trailOn(w);
    P.x=clamp(w.x,C.playerR,W-C.playerR);P.y=clamp(w.y,C.playerR,H-C.playerR);
    ride.t-=dt;
    if(!ride.warned&&ride.t<=C.rideWarn){ride.warned=true;snd.rideWarn()}
  }

  // the worms' surroundings for a step of the game itself (wormStep)
  function playEnv(){
    const env={noise,beacon,puddle,snd,rnd:wrnd,
      trap(){puddle=null;env.puddle=null;snd.stuck()},
      swallow(){snd.swallow();beaconGone();env.beacon=null}};
    return env;
  }
  // each level starts a step harder and rises a little within the level (levels-spec.md 2.2)
  const diffNow=()=>Math.min(C.maxDiff,1+C.levelStep*(level-1)+C.levelRamp*Math.min(1,tInLevel/C.levelRampSeconds));

  /* Visions (levels-spec.md 2.12, level 9 on). predict plays copies of the worms forward visionAhead seconds, as if they heard nothing
     new, from a copy of the worms' random stream, so the route bends round rocks, follows a dive and heads for a beating device as
     the worms really will. Nothing in the game changes. The slow motion eases down to visionSlow, holds, and eases back over visionLast. */
  function predict(){
    const r=rng(0);r.set(WR.get());
    const clones=worms.map(w=>Object.assign({},w,{trail:w.trail.slice()}));
    const env={noise:0,beacon:beacon&&{x:beacon.x,y:beacon.y},puddle:puddle&&{x:puddle.x,y:puddle.y},snd:quiet,rnd:(a,b)=>a+r()*(b-a),
      trap(){env.puddle=null},
      swallow(){env.beacon=null;for(const c of clones)if(!c.stuck){c.state='roam';roamTo(c,env.rnd)}}};
    const paths=clones.map(c=>[{x:c.x,y:c.y,under:c.dive!=='up'}]),acc=clones.map(()=>-C.wormR),diff=diffNow(),step=1/60;
    for(let i=0;i<C.visionAhead/step;i++)clones.forEach((c,j)=>{
      if(ride&&worms[j]===ride.w)return;   // the worm you ride goes where you steer it
      const x=c.x,y=c.y;wormStep(c,step,diff,env);
      acc[j]+=Math.hypot(c.x-x,c.y-y);
      if(acc[j]>=C.visionDot){acc[j]-=C.visionDot;paths[j].push({x:c.x,y:c.y,under:c.dive!=='up'})}
    });
    return paths;
  }
  function startVision(){vision={t:0,paths:predict()};snd.vision()}
  // how far into the vision, 0 (none) to 1 (fully slowed), eased in and out; and the speed of time it gives
  function visionDepth(){
    if(!vision)return 0;
    const e=Math.min(1,vision.t/C.visionEase,(C.visionLast-vision.t)/C.visionEase);
    return e<=0?0:e*e*(3-2*e);
  }
  const timeScale=()=>1-(1-C.visionSlow)*visionDepth();

  function update(real){
    if(!alive)return;
    if(card){card.t+=real;if(card.t>=card.dur)nextLevel('time');return}
    // a vision runs in real time and slows everything else
    if(vision){vision.t+=real;if(vision.t>=C.visionLast)vision=null}
    const dt=real*timeScale();
    t+=dt;tInLevel+=dt;
    const want=isNight(level)?1:0;
    dark=reducedMotion?want:want>dark?Math.min(want,dark+dt/C.nightFade):Math.max(want,dark-dt/C.nightFade);
    const diff=diffNow();
    // player
    const [ix,iy,d]=input();
    const px=P.x,py=P.y;
    // riding (level 10 on): the joystick steers the worm and you sit on its head, silent; no footsteps
    if(ride){rideStep(dt);noise=0}
    else{
      const sp=C.maxSpeed*d;
      P.x=clamp(P.x+ix*sp*dt,C.playerR,W-C.playerR);
      P.y=clamp(P.y+iy*sp*dt,C.playerR,H-C.playerR);
      // noise follows speed; slow walking is silent
      const target=Math.pow(clamp((d-C.quietBelow)/(1-C.quietBelow),0,1),1.2);
      noise=target>noise?Math.min(target,noise+C.noiseUp*dt):Math.max(target,noise-C.noiseDown*dt);
    }
    const moved=ride?0:Math.hypot(P.x-px,P.y-py);
    // the second worm (levels-spec.md 2.10) surfaces worm2At seconds into the level
    if(hasTwo(level)&&worms.length<2&&tInLevel>=C.worm2At)addWorm2();
    const env=playEnv();
    for(const w of worms)if((!ride||w!==ride.w)&&wormStep(w,dt,diff,env)){end('Taken by the worm');return}
    if(!ride)for(const w of worms)nearStep(w);
    for(let i=sprays.length-1;i>=0;i--)if((sprays[i].age+=dt)>=C.nearSpray)sprays.splice(i,1);
    // water (levels-spec.md 2.9): pick up the flask by walking over it
    if(flask&&flask.y<storm)flask=null;   // lost to the storm
    if(flask&&Math.hypot(flask.x-P.x,flask.y-P.y)<C.pickup){flask=null;carried=true;snd.water()}
    if(puddle){puddle.t-=dt;if(puddle.t<=0||puddle.y<storm)puddle=null}
    // the device (levels-spec.md 2.9): pick it up by walking over it; once planted it thumps every deviceEvery until it runs out
    if(device&&device.y<storm)device=null;
    if(device&&Math.hypot(device.x-P.x,device.y-P.y)<C.pickup){device=null;carriedDevice=true;snd.device()}
    if(beacon){
      beacon.t-=dt;beacon.beat-=dt;
      if(beacon.t<=0||beacon.y<storm){snd.deviceEnds();beaconGone()}
      else if(beacon.beat<=0){beacon.beat+=C.deviceEvery;snd.beat(Math.hypot(beacon.x-P.x,beacon.y-P.y),beacon.x-P.x)}
    }
    // storm closes in from the top; from level 8 in waves (levels-spec.md 2.10): a slow lull, a warning, then a short surge
    let surge=1;
    if(hasWaves(level)){
      const was=wavePhase();
      wave=(wave+dt)%C.stormCycle;
      const ph=wavePhase();
      if(ph!==was&&ph==='warn')snd.gust(P.y-C.playerR-storm);
      if(ph!==was&&ph==='surge')snd.surge(P.y-C.playerR-storm);
      surge=ph==='surge'?C.stormSurge:C.stormLull;
      const want=ph==='surge'?1:ph==='warn'?(wave-(lullLast()-C.stormWarn))/C.stormWarn:0;
      gale=want>gale?want:Math.max(want,gale-dt/0.6);   // gathers with the warning, settles soon after the surge
    }
    stripes+=30*(surge>1?2.5:1)*dt;
    storm+=C.stormSpeed*diff*surge*dt;
    if(P.y-C.playerR<storm){end('Lost in the storm');return}
    if(ride&&ride.t<=0)dismount();
    // riding, the worm's wide head sweeps up spice within rideSweep; on foot you pick it up within pickup
    const reach=ride?C.rideSweep:C.pickup;
    // spice
    for(let i=spice.length-1;i>=0;i--){
      const s=spice[i];
      if(s.y<storm){spice.splice(i,1);spawnT.push(C.respawn);continue}
      if(Math.hypot(s.x-P.x,s.y-P.y)<reach){
        spice.splice(i,1);spawnT.push(C.respawn);score++;levelSpice++;snd.spice();onScore(score);
        storm=Math.max(C.stormStart,storm-C.stormPush);
        if(levelSpice>=targetOf(level)){clearLevel();return}
        if(hasVisions(level)&&levelSpice%C.visionEvery===0)startVision();
      }
    }
    // the rich patch (levels-spec.md 2.10): appears when due; each piece is one spice, counts toward the target and pushes the storm
    // back like any other, and is not replaced; untaken pieces fade and are gone after patchLast, and the storm takes any it reaches
    if(patchT!==null&&tInLevel>=patchT){if(placePatch())patchT=null;else patchT=tInLevel+1}
    if(patch){
      patch.t-=dt;patch.age+=dt;
      for(let i=patch.pieces.length-1;i>=0;i--){
        const q=patch.pieces[i];
        if(q.y<storm){patch.pieces.splice(i,1);continue}
        if(Math.hypot(q.x-P.x,q.y-P.y)<reach){
          patch.pieces.splice(i,1);score++;levelSpice++;snd.richSpice();onScore(score);
          storm=Math.max(C.stormStart,storm-C.stormPush);
          if(levelSpice>=targetOf(level)){clearLevel();return}
          if(hasVisions(level)&&levelSpice%C.visionEvery===0)startVision();
        }
      }
      if(patch.t<=0||!patch.pieces.length)patch=null;
    }
    spawnT=spawnT.map(x=>x-dt);
    while(spawnT.length&&spawnT[0]<=0){spawnT.shift();placeSpice()}
    // each worm's rumble and growl, panned toward it; the second worm's are deeper (sounds.js)
    const ear=w=>w&&{dist:Math.hypot(w.x-P.x,w.y-P.y),dx:w.x-P.x,hunt:w.state==='hunt',under:w.dive!=='up'};
    snd.tick({dt,worm:ear(worms[0]),worm2:ear(worms[1]),moved,share:d,stormGap:P.y-C.playerR-storm,gale,vision:visionDepth(),scale:timeScale()});
  }

  /* Drawing. Danger is shown by shape and motion, not only colour (worm rings, striped storm, LOUD label). */
  const col={sand:k.rgb(216,181,124),dune:k.rgb(190,150,95),ink:k.rgb(43,28,16),player:k.rgb(250,244,230),
    spice:k.rgb(214,96,28),spiceHi:k.rgb(255,196,120),
    // rich patch pieces: a brighter, hotter orange with a pale gold glow
    rich:k.rgb(255,128,24),richHi:k.rgb(255,232,150),worm:k.rgb(92,60,34),storm:k.rgb(120,84,52),stormLine:k.rgb(236,214,176),
    meter:k.rgb(60,40,22),quiet:k.rgb(244,236,218),loud:k.rgb(40,24,12),card:k.rgb(52,30,16),cardText:k.rgb(246,232,204),
    cardHi:k.rgb(255,196,120),cardDim:k.rgb(206,180,140),
    // night: the sand darkens (drawn under everything else), dune lines and the worm's rings turn pale, the HUD text turns light
    night:k.rgb(40,38,62),duneNight:k.rgb(104,98,132),ringNight:k.rgb(236,222,190),hudNight:k.rgb(244,236,218),
    // rocks: grey stone with a dark edge by day; at night darker stone with a pale edge, so they stay unlike the sand
    rock:k.rgb(128,114,104),rockHi:k.rgb(164,150,136),rockNight:k.rgb(86,84,104),rockHiNight:k.rgb(118,116,140),rockEdgeNight:k.rgb(214,206,226),
    // water: a clear blue with a pale rim, bright against the sand by day and at night
    water:k.rgb(58,132,200),waterHi:k.rgb(196,230,255),wet:k.rgb(96,78,58),
    // the device: dark iron with a pale steel cap and glint, unlike rock, sand, spice and water by day and at night
    iron:k.rgb(52,54,66),steel:k.rgb(214,222,236),
    btn:k.rgb(40,24,12),
    // visions: an amber haze at the screen's edges; each worm's route in its own shade (gold, then rose), with a dark rim for the day sand
    haze:k.rgb(236,150,48),vision:[k.rgb(255,206,96),k.rgb(255,150,186)]};
  const V=(x,y)=>k.vec2(x,y);
  const mix=(a,b,f)=>f<=0?a:f>=1?b:k.rgb(a.r+(b.r-a.r)*f,a.g+(b.g-a.g)*f,a.b+(b.b-a.b)*f);
  function draw(){
    if(k.width()!==seenW||k.height()!==seenH)onResize();
    k.pushTransform();
    if(shake>0){shake=Math.max(0,shake-k.dt());k.pushTranslate(V((R()-0.5)*8*shake/0.35,(R()-0.5)*8*shake/0.35))}
    k.pushScale(V(u,u));
    if(dark>0)k.drawRect({pos:V(-20,-20),width:W+40,height:H+40,color:col.night,opacity:0.88*dark});
    const duneCol=mix(col.dune,col.duneNight,dark),ringCol=mix(col.ink,col.ringNight,dark),hud=mix(col.ink,col.hudNight,dark);
    for(const d of dunes){
      const y0=d.y*H,pts=[];
      for(let x=0;x<=W+20;x+=20)pts.push(V(x,y0+Math.sin(x*d.f+d.p)*d.a));
      k.drawLines({pts,width:1.5,color:duneCol,opacity:0.7});
    }
    // rocks: hard shapes with an edge, a lighter facet and cracks, clearly unlike sand by day and at night
    const rockCol=mix(col.rock,col.rockNight,dark),rockHi=mix(col.rockHi,col.rockHiNight,dark),rockEdge=mix(col.ink,col.rockEdgeNight,dark);
    for(const o of rocks){
      k.drawPolygon({pts:o.pts.map(p=>V(o.x+p.x+2,o.y+p.y+3)),color:col.ink,opacity:0.25});
      k.drawPolygon({pts:o.pts.map(p=>V(o.x+p.x,o.y+p.y)),color:rockCol,outline:{width:3,color:rockEdge}});
      k.drawPolygon({pts:o.pts.map(p=>V(o.x-o.r*0.18+p.x*0.5,o.y-o.r*0.22+p.y*0.5)),color:rockHi,opacity:0.8});
      for(const c of o.cracks)k.drawLine({p1:V(o.x+c[0].x,o.y+c[0].y),p2:V(o.x+c[1].x,o.y+c[1].y),width:1.5,color:rockEdge,opacity:0.7});
    }
    for(const s of spice){
      const p=1+0.15*Math.sin(t*5+s.x);
      k.drawCircle({pos:V(s.x,s.y),radius:C.spiceR*1.9*p,color:col.spiceHi,opacity:0.35});
      k.drawPolygon({pts:[V(s.x,s.y-C.spiceR*1.3),V(s.x+C.spiceR,s.y),V(s.x,s.y+C.spiceR*1.3),V(s.x-C.spiceR,s.y)],color:col.spice});
    }
    // the rich patch: pieces like spice but larger and brighter, each in a soft glow with a pale rim (clear on the night sand too);
    // a sparkle as it appears (none with reduced motion); they fade over the last patchFade seconds
    if(patch){
      const op=Math.min(1,Math.max(0,patch.t)/C.patchFade),r=C.richR;
      for(const q of patch.pieces){
        const p=1+0.2*Math.sin(t*6+q.x);
        k.drawCircle({pos:V(q.x,q.y),radius:r*2.6*p,color:col.richHi,opacity:0.3*op});
        k.drawCircle({pos:V(q.x,q.y),radius:r*1.6,color:col.richHi,opacity:0.45*op});
        k.drawPolygon({pts:[V(q.x,q.y-r*1.3),V(q.x+r,q.y),V(q.x,q.y+r*1.3),V(q.x-r,q.y)],color:col.rich,opacity:op,outline:{width:1.5,color:ringCol}});
        k.drawCircle({pos:V(q.x-r*0.25,q.y-r*0.4),radius:r*0.22,color:col.player,opacity:0.9*op});
        if(!reducedMotion&&patch.age<1){
          const g=patch.age,len=r*(1.5+3*g);
          for(let i=0;i<4;i++){const a=i*Math.PI/4*2+g*1.5;
            k.drawLine({p1:V(q.x+Math.cos(a)*r*1.2,q.y+Math.sin(a)*r*1.2),p2:V(q.x+Math.cos(a)*len,q.y+Math.sin(a)*len),width:2,color:col.richHi,opacity:1-g})}
          k.drawCircle({pos:V(q.x,q.y),radius:r*(1.5+4*g),fill:false,outline:{width:2,color:col.richHi},opacity:0.8*(1-g)});
        }
      }
    }
    // water: the puddle (a dark wet patch with a blue sheen that fades as it dries) and the flask on the sand (a small bottle with a glint)
    if(puddle){
      const left=Math.min(1,puddle.t/3);
      k.drawCircle({pos:V(puddle.x,puddle.y),radius:C.puddleR,color:col.wet,opacity:0.45*left});
      k.drawCircle({pos:V(puddle.x,puddle.y),radius:C.puddleR*0.8,color:col.water,opacity:0.55*left,outline:{width:2,color:col.waterHi}});
      k.drawCircle({pos:V(puddle.x,puddle.y),radius:C.puddleR*(0.3+0.4*((t*0.8)%1)),fill:false,outline:{width:1.5,color:col.waterHi},opacity:0.6*left*(1-(t*0.8)%1)});
    }
    if(flask)drawFlask(flask.x,flask.y,1+0.12*Math.sin(t*4));
    // the device on its rock: a steel ring pulses out from it, so it stands out against the stone by day and at night
    if(device){
      const ph=(t*0.8)%1;
      k.drawCircle({pos:V(device.x,device.y),radius:C.deviceR*(1.6+1.6*ph),fill:false,outline:{width:2,color:col.steel},opacity:0.9*(1-ph)});
      drawDevice(device.x,device.y,1+0.12*Math.sin(t*4+1));
    }
    // the planted device: a ring goes out on every thump, and an arc around it shrinks with the time it still beats
    if(beacon){
      const ph=1-Math.max(0,beacon.beat)/C.deviceEvery;
      k.drawCircle({pos:V(beacon.x,beacon.y),radius:C.deviceR+4+ph*34,fill:false,outline:{width:3,color:ringCol},opacity:0.85*(1-ph)});
      const left=Math.max(0,beacon.t/C.deviceBeat),pts=[];
      for(let i=0;i<=24;i++){const a=-Math.PI/2+6.2832*left*i/24;pts.push(V(beacon.x+Math.cos(a)*(C.deviceR+8),beacon.y+Math.sin(a)*(C.deviceR+8)))}
      if(left>0)k.drawLines({pts,width:2.5,color:col.steel,opacity:0.9});
      drawDevice(beacon.x,beacon.y,reducedMotion?1:1+0.25*(1-ph));
    }
    // each worm in turn (the second, from level 7, is drawn like the first: the two are told apart by their sound)
    const canRide=mountable();
    for(const worm of worms){
      // worm: a moving ridge of sand with rings around its head; rings grow while it hunts.
      // At night its body and ridge are fainter, but the rings (pale on the dark sand) and its sound still give it away
      // vis: how much of the worm is above the sand (it fades out as it sinks; nothing of the body shows while it is under)
      const vis=worm.dive==='up'?1:worm.dive==='sink'?Math.max(0,worm.diveT/C.diveSink):0;
      const faint=(1-C.nightFaint*dark)*vis;
      for(let i=worm.trail.length-1;i>0;i--){
        const a=worm.trail[i];
        k.drawCircle({pos:V(a.x,a.y),radius:C.wormR*(1-i/worm.trail.length*0.6),color:col.worm,opacity:(0.18+0.4*(1-i/worm.trail.length))*faint});
      }
      // under the sand it is invisible (its sound still carries), except for a small wave that rises above its head every waveEvery
      // seconds for waveShow: a short arc curving the way it is heading (playtest Levels 5)
      if(worm.dive==='under'){
        const ph=(t-worm.underAt+C.waveEvery*0.5)%C.waveEvery;
        if(ph<C.waveShow){
          const q=ph/C.waveShow,op=Math.sin(Math.PI*q)*(0.6+0.2*dark),r=8+5*q;
          const cx=worm.x-Math.cos(worm.dir)*r*0.6,cy=worm.y-Math.sin(worm.dir)*r*0.6,pts=[];
          for(let i=0;i<=8;i++){const a=worm.dir-0.9+1.8*i/8;pts.push(V(cx+Math.cos(a)*r,cy+Math.sin(a)*r))}
          k.drawLines({pts,width:2.5,color:ringCol,opacity:op});
        }
      }
      // coming up: a ring on the sand closes in on the place, which darkens, with grains thrown up around it
      if(worm.dive==='rise'){
        const q=1-Math.max(0,worm.diveT)/C.surfaceWarn;
        k.drawCircle({pos:V(worm.rx,worm.ry),radius:C.wormR*(0.4+0.8*q),color:col.worm,opacity:0.15+0.35*q});
        k.drawCircle({pos:V(worm.rx,worm.ry),radius:C.wormR+6+28*(1-q),fill:false,outline:{width:3,color:ringCol},opacity:0.9});
        for(let i=0;i<8;i++){
          const a=i/8*6.28+t*2,r=C.wormR+4+10*((t*3+i*0.37)%1);
          k.drawCircle({pos:V(worm.rx+Math.cos(a)*r,worm.ry+Math.sin(a)*r),radius:1.6,color:ringCol,opacity:0.7*q});
        }
      }
      // hunting (if the Hunting mark setting shows it): where it last heard you, marked on the sand (a ring with a cross) with a dotted line from its head. While you are loud
      // the mark sits on you; once you go quiet it stays behind, and if you are away from it when the worm gets there, the worm gives up
      const hunt=worm.state==='hunt';
      if(hunt&&mark){
        const dx=worm.tx-worm.x,dy=worm.ty-worm.y,dist=Math.hypot(dx,dy);
        // (no dotted line while it is under the sand, where it would give away where the worm is)
        if(worm.dive!=='under')for(let s=14;s<dist-12;s+=9)k.drawCircle({pos:V(worm.x+dx/dist*s,worm.y+dy/dist*s),radius:1.4,color:ringCol,opacity:0.45});
        const pr=11+1.5*Math.sin(t*8);
        k.drawCircle({pos:V(worm.tx,worm.ty),radius:pr,fill:false,outline:{width:2,color:ringCol},opacity:0.75});
        k.drawLine({p1:V(worm.tx-pr*0.6,worm.ty-pr*0.6),p2:V(worm.tx+pr*0.6,worm.ty+pr*0.6),width:2,color:ringCol,opacity:0.75});
        k.drawLine({p1:V(worm.tx-pr*0.6,worm.ty+pr*0.6),p2:V(worm.tx+pr*0.6,worm.ty-pr*0.6),width:2,color:ringCol,opacity:0.75});
      }
      // rings: one slow ring while it roams; three faster, thicker rings while it hunts
      // (they fade out with the body as it sinks, and do not show while it is under the sand)
      const rings=hunt?3:1,ringOp=0.8*vis;
      // stuck at a puddle: it thrashes (its head shakes) inside splashing rings of water
      if(worm.stuck>0){
        for(let r=0;r<3;r++){const ph=(t*3+r/3)%1;k.drawCircle({pos:V(worm.x,worm.y),radius:C.wormR+ph*22,fill:false,outline:{width:2.5,color:col.waterHi},opacity:(1-ph)*0.9})}
        for(let i=0;i<6;i++){const a=i/6*6.28+t*5,r=C.wormR+6+8*((t*4+i*0.3)%1);k.drawCircle({pos:V(worm.x+Math.cos(a)*r,worm.y+Math.sin(a)*r),radius:2,color:col.water,opacity:0.8})}
      }
      for(let r=0;r<rings&&worm.dive!=='rise'&&!worm.stuck;r++){
        const ph=((t*(hunt?2.4:1.5)+r/rings)%1);
        k.drawCircle({pos:V(worm.x,worm.y),radius:C.wormR+ph*26,fill:false,outline:{width:hunt?3:2,color:ringCol},opacity:(1-ph)*ringOp});
      }
      const shakeX=worm.stuck>0&&!reducedMotion?Math.sin(t*40)*2:0;
      // a worm you can mount (level 10 on): a pale gold glow pulses round its head
      if(canRide===worm){const ph=(t*2)%1;
        k.drawCircle({pos:V(worm.x,worm.y),radius:C.wormR*1.7,color:col.cardHi,opacity:0.35+0.15*Math.sin(t*6)});
        k.drawCircle({pos:V(worm.x,worm.y),radius:C.wormR+4+ph*14,fill:false,outline:{width:2.5,color:col.cardHi},opacity:0.9*(1-ph)})}
      // the worm you ride: a gold rim, which flickers over the ride's last rideWarn before it dives
      const ridden=ride&&ride.w===worm,warn=ridden&&ride.t<=C.rideWarn;
      const rim=ridden?{width:3,color:col.cardHi}:{width:2,color:col.ink};
      if(vis>0)k.drawCircle({pos:V(worm.x+shakeX,worm.y),radius:C.wormR,color:col.worm,outline:rim,opacity:faint*(warn&&Math.sin(t*(reducedMotion?8:20))<0?0.45:1)});
    }
    // near misses: a brief spray of sand thrown out ahead and to the sides of the worm's head (none with reduced motion)
    for(const sp of sprays){
      const q=sp.age/C.nearSpray;
      for(let i=0;i<10;i++){
        const a=sp.dir+(i/9-0.5)*2.4,r=C.wormR*0.8+28*q*(0.6+0.4*((i*0.37)%1));
        k.drawCircle({pos:V(sp.x+Math.cos(a)*r,sp.y+Math.sin(a)*r),radius:2.2*(1-q*0.5),color:ringCol,opacity:0.85*(1-q)});
      }
    }
    // a vision's routes: dots along each worm's route ahead, smaller and fainter where it is under the sand; they fade in, then out
    if(vision){
      const op=Math.max(0,Math.min(1,vision.t/0.25,(C.visionLast-vision.t)/C.visionEase));
      vision.paths.forEach((path,j)=>{
        const c=col.vision[Math.min(j,col.vision.length-1)];
        for(let i=1;i<path.length;i++){const q=path[i];
          k.drawCircle({pos:V(q.x,q.y),radius:q.under?1.8:2.6,color:c,opacity:op*(q.under?0.7:1),outline:{width:1,color:col.ink}})}
      });
    }
    // player
    k.drawCircle({pos:V(P.x,P.y),radius:C.playerR+3,color:col.ink,opacity:0.25});
    k.drawCircle({pos:V(P.x,P.y),radius:C.playerR,color:col.player,outline:{width:2.5,color:col.ink}});
    k.drawCircle({pos:V(P.x,P.y),radius:2.5,color:col.ink});
    // storm band with moving stripes and a ragged front; from level 8, as a surge gathers and runs (gale), the front churns higher
    // and darkens and the stripes race (levels-spec.md 2.10); with reduced motion it darkens without the churn
    if(storm>0){
      k.drawRect({pos:V(0,0),width:W,height:storm,color:col.storm,opacity:0.85});
      for(let y=storm-6-(stripes%14);y>0;y-=14)k.drawLine({p1:V(0,y),p2:V(W,y+6),width:2,color:col.stormLine,opacity:0.5});
      if(gale>0)k.drawRect({pos:V(0,Math.max(0,storm-46)),width:W,height:Math.min(storm,46),color:col.ink,opacity:0.35*gale});
      const amp=3+(reducedMotion?0:7*gale),spin=t*(4+(reducedMotion?0:5*gale));
      const pts=[];for(let x=0;x<=W+12;x+=12)pts.push(V(x,storm+Math.sin(x*0.15+spin)*amp+(reducedMotion?0:Math.sin(x*0.41-spin*1.3)*amp*0.5*gale)));
      k.drawLines({pts,width:3+2*gale,color:col.ink});
    }
    k.popTransform();
    // a vision: a soft amber haze at the screen's edges, pulsing gently (still with reduced motion)
    const vd=visionDepth();
    if(vd>0){
      const w=k.width(),h=k.height(),b=Math.min(w,h)*0.16,n=8,th=b/n,pulse=reducedMotion?1:0.85+0.15*Math.sin(vision.t*3);
      for(let i=0;i<n;i++){
        const d=th*i,op=0.32*(1-i/n)*vd*pulse;
        k.drawRect({pos:V(0,d),width:w,height:th,color:col.haze,opacity:op});
        k.drawRect({pos:V(0,h-d-th),width:w,height:th,color:col.haze,opacity:op});
        k.drawRect({pos:V(d,d+th),width:th,height:Math.max(0,h-2*d-2*th),color:col.haze,opacity:op});
        k.drawRect({pos:V(w-d-th,d+th),width:th,height:Math.max(0,h-2*d-2*th),color:col.haze,opacity:op});
      }
    }
    // noise meter (screen space, top left)
    const mw=Math.min(160,k.width()*0.42),mx=12,my=12;
    const loud=noise>hearAt();
    // at night the meter's background turns brighter, so its dark fill stays easy to read
    k.drawRect({pos:V(mx,my),width:mw,height:14,color:col.quiet,opacity:0.55+0.35*dark,radius:4,outline:{width:2,color:col.ink}});
    k.drawRect({pos:V(mx+2,my+2),width:Math.max(0,(mw-4)*noise),height:10,color:loud?col.ink:col.meter,opacity:loud?1:0.6,radius:3});
    k.drawLine({p1:V(mx+2+(mw-4)*hearAt(),my-3),p2:V(mx+2+(mw-4)*hearAt(),my+17),width:2,color:col.ink});
    // under the meter: what the worm is doing (it hears you; it is still going to where it heard you; or nothing, it roams)
    // (with two worms: stuck or searching if either is, under the sand only while both are)
    const anyStuck=worms.some(w=>w.stuck>0),anyHunt=worms.some(w=>w.state==='hunt'),allUnder=worms.every(w=>w.dive!=='up');
    k.drawText({text:ride?(ride.t<=C.rideWarn?'The worm is about to dive':'Riding the worm'):anyStuck?'The worm is stuck in the water':beacon?'The worms go for the device':loud?'NOISE: LOUD, the worm hears you':anyHunt?'Worm searching where it heard you':allUnder?'The worm is under the sand':'noise',pos:V(mx,my+18),size:12,color:hud});
    // level and its spice (screen space, top right)
    k.drawText({text:'Level '+level+' · '+levelSpice+'/'+targetOf(level),pos:V(k.width()-12,my),size:14,color:hud,anchor:'topright'});
    // the buttons for what you carry (levels-spec.md 2.11): the flask (Pour) and the device (Plant); dimmed on rock, where they do nothing
    const onRock=!!rockAt(P.x,P.y);
    // Ride and Dismount (level 10 on) show a worm's head with a gold rim
    for(const b of buttons()){
      const item=b.id==='water'||b.id==='device',op=onRock&&item?0.45:1;
      k.drawCircle({pos:V(b.x,b.y),radius:b.r,color:col.btn,opacity:0.55*op,outline:{width:2,color:item?col.hudNight:col.cardHi}});
      k.pushTransform();k.pushTranslate(V(b.x,b.y-6));k.pushScale(V(1.5,1.5));
      if(b.id==='water')drawFlask(0,0,1);else if(b.id==='device')drawDevice(0,0,1);
      else k.drawCircle({pos:V(0,0),radius:6,color:col.worm,outline:{width:1.5,color:col.cardHi}});
      k.popTransform();
      k.drawText({text:{water:'Pour',device:'Plant',ride:'Ride',dismount:'Dismount'}[b.id],pos:V(b.x,b.y+b.r*0.62),size:b.id==='dismount'?9:11,color:col.hudNight,anchor:'center',opacity:op});
    }
    // floating joystick
    if(joy.id!==null){
      k.drawCircle({pos:V(joy.ox,joy.oy),radius:C.joyR,fill:false,outline:{width:2,color:hud},opacity:0.5});
      // inner ring: inside it you walk silently
      if(ring)k.drawCircle({pos:V(joy.ox,joy.oy),radius:C.joyDead+(C.joyR-C.joyDead)*Math.pow(C.quietBelow,1/C.joyCurve),fill:false,outline:{width:1.5,color:hud},opacity:0.35});
      const len=Math.hypot(joy.dx,joy.dy),m=Math.min(len,C.joyR),kx=len?joy.ox+joy.dx/len*m:joy.ox,ky=len?joy.oy+joy.dy/len*m:joy.oy;
      k.drawCircle({pos:V(kx,ky),radius:16,fill:false,outline:{width:3,color:hud},opacity:0.45});
    }
    if(card)drawCard();
  }
  function drawFlask(x,y,p){
    const r=C.flaskR;
    k.drawCircle({pos:V(x,y),radius:r*1.9*p,color:col.waterHi,opacity:0.3});
    k.drawRect({pos:V(x-r*0.7,y-r*0.6),width:r*1.4,height:r*1.6,radius:2,color:col.water,outline:{width:1.5,color:col.ink}});
    k.drawRect({pos:V(x-r*0.3,y-r*1.1),width:r*0.6,height:r*0.55,color:col.waterHi,outline:{width:1,color:col.ink}});
  }
  // the device: a short iron stake with a pale steel cap and a glint around it (p: how much the glint swells)
  function drawDevice(x,y,p){
    const r=C.deviceR;
    k.drawCircle({pos:V(x,y),radius:r*1.9*p,color:col.iron,opacity:0.35});
    k.drawRect({pos:V(x-r*0.5,y-r*0.7),width:r,height:r*1.8,radius:1.5,color:col.iron,outline:{width:1.5,color:col.steel}});
    k.drawRect({pos:V(x-r*0.8,y-r*1.1),width:r*1.6,height:r*0.55,radius:1,color:col.steel,outline:{width:1,color:col.ink}});
    k.drawLine({p1:V(x-r*0.5,y+r*0.2),p2:V(x+r*0.5,y+r*0.2),width:1,color:col.steel,opacity:0.8});
  }
  // the vision card between levels (like Icebreaker's grid card): what you cleared, a vision line, what comes next, how long it stays
  function drawCard(){
    const w=k.width(),h=k.height(),wide=Math.min(w-48,440),top=Math.max(56,h*0.2),gp=Math.max(0.7,Math.min(1,(h-120)/280));
    const txt=(text,y,size,color)=>k.drawText({text,pos:V(w/2,y),size,color,anchor:'center',align:'center',width:wide});
    k.drawRect({pos:V(0,0),width:w,height:h,color:col.card,opacity:0.82});
    txt('LEVEL '+card.level+' CLEARED',top,16,col.cardHi);
    txt('Spice: '+score,top+36*gp,24,col.cardText);
    txt(card.line,top+84*gp,15,col.cardText);
    if(card.next)txt(card.next,top+140*gp,16,col.cardHi);
    const bw=Math.min(160,w-80);
    k.drawRect({pos:V(w/2-bw/2,h-34),width:bw*Math.max(0,1-card.t/card.dur),height:3,radius:2,color:col.cardDim});
    if(card.t>=C.cardSkipAfter)txt('Tap to continue',h-20,12,col.cardDim);
  }

  return {
    update,draw,
    phase:p=>{playing=p==='play';snd.phase(p)},
    state:()=>({difficulty:settings.difficulty||'normal',joyR:C.joyR,ring,mark,x:P.x,y:P.y,noise,storm,stormStart:C.stormStart,score,alive,t,
      level,levelSpice,target:targetOf(level),card:!!card,cardNext:card?card.next:'',night:isNight(level),faster:isFaster(level),sharper:isSharper(level),hearAt:hearAt(),flask:flask?{x:flask.x,y:flask.y}:null,carried,device:device?{x:device.x,y:device.y}:null,carriedDevice,beacon:beacon?{x:beacon.x,y:beacon.y,t:beacon.t}:null,
      buttons:buttons(),view:{w:k.width(),h:k.height()},puddle:puddle?{x:puddle.x,y:puddle.y}:null,dark,rocks:rocks.map(o=>({x:o.x,y:o.y,r:o.r})),onRock:!!rockAt(P.x,P.y),cardEnd,worm:{x:worm.x,y:worm.y,start:{x:worm.sx,y:worm.sy},state:worm.state,dive:worm.dive,under:worm.dive!=='up',rise:worm.dive==='rise'?{x:worm.rx,y:worm.ry}:null,heard:worm.state==='hunt'?{x:worm.tx,y:worm.ty}:null,stuck:worm.stuck>0},
      waves:hasWaves(level),wave:{phase:wavePhase(),left:wavePhase()==='surge'?C.stormCycle-wave:wavePhase()==='steady'?0:lullLast()-wave},two:hasTwo(level),worms:worms.map(w=>({x:w.x,y:w.y,start:{x:w.sx,y:w.sy},second:w.second,state:w.state,under:w.dive!=='up',stuck:w.stuck>0,heard:w.state==='hunt'?{x:w.tx,y:w.ty}:null,searchLeft:w.search,ridden:!!ride&&ride.w===w,dive:w.dive})),spice:spice.map(s=>({x:s.x,y:s.y})),
      patch:patch?{pieces:patch.pieces.map(q=>({x:q.x,y:q.y})),left:patch.t}:null,nearMisses,nearRange:nearRange(),
      visions:hasVisions(level),longer:huntsLonger(level),rides:hasRide(level),canRide:!!mountable(),ride:ride?{left:ride.t,worm:worms.indexOf(ride.w)}:null,vision:vision?{left:C.visionLast-vision.t,scale:timeScale(),paths:vision.paths.map(p=>p.map(q=>({x:q.x,y:q.y})))}:null}),
    destroy(){
      snd.stop();document.removeEventListener('keydown',key);
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);
    }
  };
}
