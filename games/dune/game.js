/* Spice Run (Dune): game logic and drawing. Spec: games/dune/README.md. Text: game.json. Tuning: tuning.js. Sound: sounds.js.
   Collect spice. Moving fast makes noise; noise draws the worm. The storm moves in from the top; spice pushes it back.
   A run is a series of levels (levels-spec.md): collect a level's spice target and a vision card makes the break, then the
   next level starts a step harder with the storm back at its start; level 2 and levels 4 on are played at night.
   The score is the run's total spice.
   World units: the shorter side of the play area is always 360 units, so the game feels the same on any screen.
   Implements the engine contract (games/engine/README.md); imports nothing outside this package. */
import {C as BASE,D,JOY} from './tuning.js';
import {sounds} from './sounds.js';

function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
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
/* What the card names as coming next, by the level about to start (levels-spec.md 2.3 and section 3). Night comes in level 2 and
   again in level 4; rocks (level 3) add 'Rocks ahead', and level 4 becomes 'Night and rocks', when they land. */
const NEXT=n=>n===2||n===4?'Night falls':'';
/* Night (levels-spec.md 2.4): level 2 and from level 4 on. */
const isNight=n=>n===2||n>=4;

export default function start(k,{seed,canvas,reducedMotion,audio,onScore,onGameOver,settings={},test={}}){
  // settings (README.md, Settings): difficulty replaces some tuning values; joystick size and the silent ring are the player's choice.
  // test.tuning: test-only overrides from the engine's test hook (games/engine/README.md), e.g. one spice per level; never set in play
  const C=Object.assign({},BASE,D[settings.difficulty]||{},{joyR:JOY[settings.joystick]||BASE.joyR},test&&test.tuning||{});
  const ring=settings.ring!==false;
  // hunting mark (where the hunting worm last heard you, and its dotted path there): Auto shows it on Easy only
  const mark=settings.mark===true||(settings.mark!==false&&settings.difficulty==='easy');
  const targetOf=n=>C.targets[Math.min(n,C.targets.length)-1];   // spice to collect in level n; the last target repeats
  const R=rng(seed);
  const snd=sounds(audio);
  let u=1,W=C.side,H=C.side;           // pixels per unit, world size in units
  function measure(){u=Math.min(k.width(),k.height())/C.side;W=k.width()/u;H=k.height()/u}
  measure();
  const P={x:W/2,y:H*0.62,vx:0,vy:0};
  let noise=0,storm=C.stormStart,t=0,score=0,alive=true,shake=0,spawnT=[];
  // levels: level, spice collected in it, time in it; card: the vision card between levels (null while playing a level)
  let level=1,levelSpice=0,tInLevel=0,card=null,cardEnd='',playing=false;
  // dark: how far night has fallen, 0 (day) to 1 (night); it fades at the start of a level (at once with reduced motion), never mid-level
  let dark=0;
  const spice=[];
  const dunes=Array.from({length:14},()=>({y:R(),a:4+R()*10,f:0.006+R()*0.01,p:R()*6.28}));
  const rnd=(a,b)=>a+R()*(b-a);
  // the worm surfaces at a random point on the left, right or bottom edge (the storm holds the top), well away from you
  function wormStart(){
    let best=null;
    for(let i=0;i<12;i++){
      const side=Math.floor(R()*3);
      const p=side===0?{x:0,y:rnd(H*0.35,H)}:side===1?{x:W,y:rnd(H*0.35,H)}:{x:rnd(0,W),y:H};
      p.d=Math.hypot(p.x-P.x,p.y-P.y);
      if(!best||p.d>best.d)best=p;
      if(p.d>=C.wormStartAway)break;
    }
    const tx=rnd(W*0.2,W*0.8),ty=rnd(H*0.45,H*0.85);
    return {x:best.x,y:best.y,dir:Math.atan2(ty-best.y,tx-best.x),state:'roam',tx,ty,trail:[],speed:C.wormRoam};
  }
  const worm=wormStart();
  function resetWorm(){Object.assign(worm,wormStart());for(let i=0;i<C.wormLen;i++)worm.trail.push({x:worm.x,y:worm.y})}
  function placeSpice(){
    for(let i=0;i<20;i++){
      const s={x:rnd(20,W-20),y:rnd(Math.max(storm,0)+50,H-20)};
      if(Math.hypot(s.x-P.x,s.y-P.y)>60){spice.push(s);return}
    }
    spice.push({x:rnd(20,W-20),y:rnd(Math.max(storm,0)+50,H-20)});
  }
  for(let i=0;i<C.spiceCount;i++)placeSpice();
  for(let i=0;i<C.wormLen;i++)worm.trail.push({x:worm.x,y:worm.y});

  /* Levels (levels-spec.md 2.1 to 2.3). The card stops the run's clock: nothing moves until it goes, by time or by a tap or key. */
  function clearLevel(){
    const next=NEXT(level+1);
    card={level,line:LINES[(level-1)%LINES.length],next,t:0,dur:C.cardSeconds+(next?C.cardPerNews:0)};
    joy.id=null;joy.dx=joy.dy=0;snd.cleared();
  }
  function nextLevel(how){
    cardEnd=how;card=null;level++;levelSpice=0;tInLevel=0;
    // the storm back at its start, the worm resurfaces at an edge away from you, new spice; you stay where you are, in silence
    storm=C.stormStart;noise=0;resetWorm();
    spice.length=0;spawnT=[];for(let i=0;i<C.spiceCount;i++)placeSpice();
  }
  const goOn=()=>{if(card&&playing&&alive&&card.t>=C.cardSkipAfter)nextLevel('tap')};

  /* Input: one pointer (touch, mouse or pen) is a floating joystick; keyboard as a fallback. */
  const joy={id:null,ox:0,oy:0,dx:0,dy:0};
  const pos=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*k.width()/r.width,(e.clientY-r.top)*k.height()/r.height]};
  const down=e=>{if(card){goOn();e.preventDefault();return}if(joy.id!==null)return;joy.id=e.pointerId;[joy.ox,joy.oy]=pos(e);joy.dx=joy.dy=0;try{canvas.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()};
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
  const key=e=>{if(!card||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/^(Escape|p|P|m|M|Shift|Tab)$/.test(e.key))return;goOn()};
  document.addEventListener('keydown',key);
  // the canvas is resized by KAPLAY after the window's resize event, so check its size every frame instead
  let seenW=k.width(),seenH=k.height();
  // on a resize (e.g. turning the phone) everything keeps its place relative to the screen, so the storm cannot jump onto you
  const onResize=()=>{
    seenW=k.width();seenH=k.height();
    const W0=W,H0=H;measure();const sx=W/W0,sy=H/H0;
    const fit=(o,r)=>{o.x=clamp(o.x*sx,r,W-r);o.y=clamp(o.y*sy,r,H-r)};
    fit(P,C.playerR);fit(worm,0);for(const s of spice)fit(s,20);for(const a of worm.trail){a.x*=sx;a.y*=sy}
    worm.tx*=sx;worm.ty*=sy;storm=storm>0?storm*sy:storm;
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

  function end(reason){alive=false;if(reason==='Taken by the worm')snd.caught();else snd.lost();if(!reducedMotion)shake=0.35;
    onGameOver(score,reason,{detail:'Reached level '+level})}

  function update(dt){
    if(!alive)return;
    if(card){card.t+=dt;if(card.t>=card.dur)nextLevel('time');return}
    t+=dt;tInLevel+=dt;
    const want=isNight(level)?1:0;
    dark=reducedMotion?want:want>dark?Math.min(want,dark+dt/C.nightFade):Math.max(want,dark-dt/C.nightFade);
    // each level starts a step harder and rises a little within the level (levels-spec.md 2.2)
    const diff=Math.min(C.maxDiff,1+C.levelStep*(level-1)+C.levelRamp*Math.min(1,tInLevel/C.levelRampSeconds));
    // player
    const [ix,iy,d]=input();
    const sp=C.maxSpeed*d,px=P.x,py=P.y;
    P.x=clamp(P.x+ix*sp*dt,C.playerR,W-C.playerR);
    P.y=clamp(P.y+iy*sp*dt,C.playerR,H-C.playerR);
    const moved=Math.hypot(P.x-px,P.y-py);
    // noise follows speed; slow walking is silent
    const target=Math.pow(clamp((d-C.quietBelow)/(1-C.quietBelow),0,1),1.2);
    noise=target>noise?Math.min(target,noise+C.noiseUp*dt):Math.max(target,noise-C.noiseDown*dt);
    // worm: hears noise, hunts the last place it heard you, roams when it loses you
    if(noise>C.hearAt){if(worm.state!=='hunt')snd.warn();worm.state='hunt';worm.tx=P.x;worm.ty=P.y}
    const toT=Math.hypot(worm.tx-worm.x,worm.ty-worm.y);
    if(toT<12){
      if(worm.state==='hunt')worm.state='roam';
      worm.tx=rnd(20,W-20);worm.ty=rnd(Math.max(storm,0)+40,H-20);
    }
    const head=Math.atan2(worm.ty-worm.y,worm.tx-worm.x);
    const turn=C.wormTurn*Math.sqrt(diff)*dt;
    worm.dir+=clamp(ang(head-worm.dir),-turn,turn);
    const wantSpeed=(worm.state==='hunt'?C.wormHunt+C.wormHuntLoud*noise:C.wormRoam)*diff;
    worm.speed=wantSpeed>worm.speed?Math.min(wantSpeed,worm.speed+C.wormAccel*diff*dt):Math.max(wantSpeed,worm.speed-C.wormBrake*dt);
    worm.x=clamp(worm.x+Math.cos(worm.dir)*worm.speed*dt,0,W);
    worm.y=clamp(worm.y+Math.sin(worm.dir)*worm.speed*dt,0,H);
    const last=worm.trail[0];
    if(Math.hypot(worm.x-last.x,worm.y-last.y)>5){worm.trail.unshift({x:worm.x,y:worm.y});worm.trail.length=C.wormLen}
    if(Math.hypot(worm.x-P.x,worm.y-P.y)<C.wormR+C.playerR){end('Taken by the worm');return}
    // storm closes in from the top
    storm+=C.stormSpeed*diff*dt;
    if(P.y-C.playerR<storm){end('Lost in the storm');return}
    // spice
    for(let i=spice.length-1;i>=0;i--){
      const s=spice[i];
      if(s.y<storm){spice.splice(i,1);spawnT.push(C.respawn);continue}
      if(Math.hypot(s.x-P.x,s.y-P.y)<C.pickup){
        spice.splice(i,1);spawnT.push(C.respawn);score++;levelSpice++;snd.spice();onScore(score);
        storm=Math.max(C.stormStart,storm-C.stormPush);
        if(levelSpice>=targetOf(level)){clearLevel();return}
      }
    }
    spawnT=spawnT.map(x=>x-dt);
    while(spawnT.length&&spawnT[0]<=0){spawnT.shift();placeSpice()}
    snd.tick({dt,wormDist:Math.hypot(worm.x-P.x,worm.y-P.y),wormDx:worm.x-P.x,hunt:worm.state==='hunt',moved,share:d,stormGap:P.y-C.playerR-storm});
  }

  /* Drawing. Danger is shown by shape and motion, not only colour (worm rings, striped storm, LOUD label). */
  const col={sand:k.rgb(216,181,124),dune:k.rgb(190,150,95),ink:k.rgb(43,28,16),player:k.rgb(250,244,230),
    spice:k.rgb(214,96,28),spiceHi:k.rgb(255,196,120),worm:k.rgb(92,60,34),storm:k.rgb(120,84,52),stormLine:k.rgb(236,214,176),
    meter:k.rgb(60,40,22),quiet:k.rgb(244,236,218),loud:k.rgb(40,24,12),card:k.rgb(52,30,16),cardText:k.rgb(246,232,204),
    cardHi:k.rgb(255,196,120),cardDim:k.rgb(206,180,140),
    // night: the sand darkens (drawn under everything else), dune lines and the worm's rings turn pale, the HUD text turns light
    night:k.rgb(40,38,62),duneNight:k.rgb(104,98,132),ringNight:k.rgb(236,222,190),hudNight:k.rgb(244,236,218)};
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
    for(const s of spice){
      const p=1+0.15*Math.sin(t*5+s.x);
      k.drawCircle({pos:V(s.x,s.y),radius:C.spiceR*1.9*p,color:col.spiceHi,opacity:0.35});
      k.drawPolygon({pts:[V(s.x,s.y-C.spiceR*1.3),V(s.x+C.spiceR,s.y),V(s.x,s.y+C.spiceR*1.3),V(s.x-C.spiceR,s.y)],color:col.spice});
    }
    // worm: a moving ridge of sand with rings around its head; rings grow while it hunts.
    // At night its body and ridge are fainter, but the rings (pale on the dark sand) and its sound still give it away
    const faint=1-C.nightFaint*dark;
    for(let i=worm.trail.length-1;i>0;i--){
      const a=worm.trail[i];
      k.drawCircle({pos:V(a.x,a.y),radius:C.wormR*(1-i/worm.trail.length*0.6),color:col.worm,opacity:(0.18+0.4*(1-i/worm.trail.length))*faint});
    }
    // hunting (if the Hunting mark setting shows it): where it last heard you, marked on the sand (a ring with a cross) with a dotted line from its head. While you are loud
    // the mark sits on you; once you go quiet it stays behind, and if you are away from it when the worm gets there, the worm gives up
    const hunt=worm.state==='hunt';
    if(hunt&&mark){
      const dx=worm.tx-worm.x,dy=worm.ty-worm.y,dist=Math.hypot(dx,dy);
      for(let s=14;s<dist-12;s+=9)k.drawCircle({pos:V(worm.x+dx/dist*s,worm.y+dy/dist*s),radius:1.4,color:ringCol,opacity:0.45});
      const pr=11+1.5*Math.sin(t*8);
      k.drawCircle({pos:V(worm.tx,worm.ty),radius:pr,fill:false,outline:{width:2,color:ringCol},opacity:0.75});
      k.drawLine({p1:V(worm.tx-pr*0.6,worm.ty-pr*0.6),p2:V(worm.tx+pr*0.6,worm.ty+pr*0.6),width:2,color:ringCol,opacity:0.75});
      k.drawLine({p1:V(worm.tx-pr*0.6,worm.ty+pr*0.6),p2:V(worm.tx+pr*0.6,worm.ty-pr*0.6),width:2,color:ringCol,opacity:0.75});
    }
    // rings: one slow ring while it roams; three faster, thicker rings while it hunts
    const rings=hunt?3:1;
    for(let r=0;r<rings;r++){
      const ph=((t*(hunt?2.4:1.5)+r/rings)%1);
      k.drawCircle({pos:V(worm.x,worm.y),radius:C.wormR+ph*26,fill:false,outline:{width:hunt?3:2,color:ringCol},opacity:(1-ph)*0.8});
    }
    k.drawCircle({pos:V(worm.x,worm.y),radius:C.wormR,color:col.worm,outline:{width:2,color:col.ink},opacity:faint});
    // player
    k.drawCircle({pos:V(P.x,P.y),radius:C.playerR+3,color:col.ink,opacity:0.25});
    k.drawCircle({pos:V(P.x,P.y),radius:C.playerR,color:col.player,outline:{width:2.5,color:col.ink}});
    k.drawCircle({pos:V(P.x,P.y),radius:2.5,color:col.ink});
    // storm band with moving stripes and a ragged front
    if(storm>0){
      k.drawRect({pos:V(0,0),width:W,height:storm,color:col.storm,opacity:0.85});
      for(let y=storm-6-((t*30)%14);y>0;y-=14)k.drawLine({p1:V(0,y),p2:V(W,y+6),width:2,color:col.stormLine,opacity:0.5});
      const pts=[];for(let x=0;x<=W+12;x+=12)pts.push(V(x,storm+Math.sin(x*0.15+t*4)*3));
      k.drawLines({pts,width:3,color:col.ink});
    }
    k.popTransform();
    // noise meter (screen space, top left)
    const mw=Math.min(160,k.width()*0.42),mx=12,my=12;
    const loud=noise>C.hearAt;
    // at night the meter's background turns brighter, so its dark fill stays easy to read
    k.drawRect({pos:V(mx,my),width:mw,height:14,color:col.quiet,opacity:0.55+0.35*dark,radius:4,outline:{width:2,color:col.ink}});
    k.drawRect({pos:V(mx+2,my+2),width:Math.max(0,(mw-4)*noise),height:10,color:loud?col.ink:col.meter,opacity:loud?1:0.6,radius:3});
    k.drawLine({p1:V(mx+2+(mw-4)*C.hearAt,my-3),p2:V(mx+2+(mw-4)*C.hearAt,my+17),width:2,color:col.ink});
    // under the meter: what the worm is doing (it hears you; it is still going to where it heard you; or nothing, it roams)
    k.drawText({text:loud?'NOISE: LOUD, the worm hears you':worm.state==='hunt'?'Worm searching where it heard you':'noise',pos:V(mx,my+18),size:12,color:hud});
    // level and its spice (screen space, top right)
    k.drawText({text:'Level '+level+' · '+levelSpice+'/'+targetOf(level),pos:V(k.width()-12,my),size:14,color:hud,anchor:'topright'});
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
      level,levelSpice,target:targetOf(level),card:!!card,night:isNight(level),dark,cardEnd,worm:{x:worm.x,y:worm.y,state:worm.state,heard:worm.state==='hunt'?{x:worm.tx,y:worm.ty}:null},spice:spice.map(s=>({x:s.x,y:s.y}))}),
    destroy(){
      snd.stop();document.removeEventListener('keydown',key);
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);
    }
  };
}
