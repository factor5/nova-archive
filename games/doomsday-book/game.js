/* Hold the Bleed (Doomsday Book): input, pacing and drawing. Spec: games/doomsday-book/README.md. Text: game.json.
   Tuning: tuning.js. Sound: sounds.js. The village and the rules of a day (spread, cards, deaths, grief): village.js.
   A day: the arrows show where the plague will spread at dusk; tap a card, then its target (a house or a road); tap End day.
   Dusk spreads the plague along the open arrows, untended sick houses lose one person, and every death adds a grief card.
   The run ends when the net opens after the last day (score: alive), when the hand is only grief (Broken), or when no one is left.
   Nothing moves on its own, so the layout is worked out in screen pixels every frame: the village (360 world units across) and the
   cards below it in portrait, beside it in landscape.
   Implements the engine contract (games/engine/README.md); imports nothing outside this package. */
import {C as BASE} from './tuning.js';
import {sounds} from './sounds.js';
import {HOUSES,ROADS,newRun,arrows,canPlay,play,dusk,dawn,alive,allCards} from './village.js';

/* game-over reasons: the heading, and the key of the tip in game.json */
const REASON={net:'The net opens',broken:'Broken',silent:'The village is silent'};
const NAME={board:'Board up',tend:'Tend',move:'Move',bury:'Bury',seal:'Seal',grief:'Grief'};
const HINT={board:'Board up: tap a road',tend:'Tend: tap a sick house',seal:'Seal: tap a sick house',bury:'Bury: tap a house of the dead',
  move:'Move: tap a well family',move2:'Move: tap an empty house',grief:'Grief does nothing'};
const TOTAL=HOUSES.reduce((s,H)=>s+H.n,0);
const REACH=46;   // a tap this close to a house or a road's middle (world units) counts as a tap on it

export default function start(k,{seed,canvas,reducedMotion,audio,onScore,onGameOver,test}){
  // test.tuning: test-only overrides from the engine's test hook (games/engine/README.md), e.g. a shorter run; never set in play
  const tt=test&&test.tuning||{};
  const C=Object.assign({},BASE,tt,{deck:Object.assign({},BASE.deck,tt.deck||{})});
  const snd=sounds(audio);
  const run=newRun(seed,C);
  let t=0,playing=false,ended=false,mode='day',sel=-1,moveFrom=-1,shake=null;
  let dk=null;                        // the dusk in progress: {t, ev, total, deaths:[{i, at}], spread}
  const diedAt=HOUSES.map(()=>0);     // deaths in each house, for the shrouds
  const history=[];                   // test log: each dusk's arrows (as shown before it) and events
  let ui={s:1,ox:0,oy:0,cards:[],end:null,land:false};

  function finish(){
    if(ended)return;
    ended=true;mode='over';sel=-1;moveFrom=-1;
    const why=run.over,n=why==='net'?alive(run):0;
    if(why==='net')snd.net();
    onScore(n);
    const detail=why==='net'?n+' of '+TOTAL+' still alive':run.deaths+' dead by day '+run.day;
    onGameOver(n,REASON[why],{detail});
  }

  function endDay(){
    const shown=arrows(run).map(a=>({...a}));
    const ev=dusk(run);
    history.push({day:run.over?run.day:run.day-1,arrows:shown,ev});
    const deaths=[];let at=C.duskSpread;
    for(const e of ev)if(e.type==='death'){deaths.push({i:e.i,at,rung:false});diedAt[e.i]+=e.sealed?0:1;at+=C.duskPerDeath}
    dk={t:0,ev,deaths,total:at+C.duskEnd,spread:ev.filter(e=>e.type==='spread')};
    mode='dusk';sel=-1;moveFrom=-1;
    if(dk.spread.length)snd.spread();
  }

  /* Layout, in canvas pixels: the HUD on top; the village square; the cards below it (portrait) or beside it (landscape). */
  function layout(){
    const w=k.width(),h=k.height(),hud=48,land=w>h*1.1;
    let side,ox,oy,cards=[],end,left=false;
    if(!land){
      const cw=Math.min((w-24)/5-6,96),ch=Math.min(cw*1.42,136),strip=ch+40;
      side=Math.max(120,Math.min(w-12,h-hud-strip-8));
      ox=(w-side)/2;oy=hud+Math.max(0,(h-hud-strip-side)/2);
      const y=h-ch-12,x0=(w-(5*cw+4*6))/2;
      for(let j=0;j<4;j++)cards.push({x:x0+j*(cw+6),y,w:cw,h:ch});
      end={x:x0+4*(cw+6),y:y+ch*0.18,w:cw,h:ch*0.64};
    }else{
      // landscape: the cards on the right, the village beside them; the HUD and hint to the left of it when there is room
      const sw=Math.min(Math.max(h*0.62,200),320),cw=Math.min((sw-18)/2,110),ch=Math.min(cw*1.3,(h-hud-70)/2);
      const full=Math.min(w-sw-20,h-16);
      left=w-sw-12-full>=150;
      side=Math.max(120,left?full:Math.min(w-sw-20,h-hud-8));
      ox=left?w-sw-12-side:8+Math.max(0,(w-sw-16-side)/2);
      oy=left?(h-side)/2:hud+Math.max(0,(h-hud-side)/2);
      const x0=w-sw+(sw-(2*cw+8))/2,y0=hud+4;
      for(let j=0;j<4;j++)cards.push({x:x0+(j%2)*(cw+8),y:y0+Math.floor(j/2)*(ch+8),w:cw,h:ch});
      end={x:x0,y:y0+2*(ch+8)+4,w:2*cw+8,h:Math.min(48,h-(y0+2*(ch+8)+10))};
    }
    ui={s:side/360,ox,oy,cards,end,land,left,w,h};
  }
  const P=(x,y)=>k.vec2(ui.ox+x*ui.s,ui.oy+y*ui.s);
  const toWorld=(x,y)=>({x:(x-ui.ox)/ui.s,y:(y-ui.oy)/ui.s});
  const mid=r=>{const [a,b]=ROADS[r];return {x:(HOUSES[a].x+HOUSES[b].x)/2,y:(HOUSES[a].y+HOUSES[b].y)/2}};
  const inR=(p,r)=>r&&p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;

  /* Input */
  const down=e=>{
    e.preventDefault();
    if(!playing||mode!=='day'||ended)return;
    layout();
    const r=canvas.getBoundingClientRect(),p={x:(e.clientX-r.left)*k.width()/r.width,y:(e.clientY-r.top)*k.height()/r.height};
    const slot=ui.cards.findIndex((c,j)=>j<run.hand.length&&inR(p,c));
    if(slot>=0){
      if(run.hand[slot].kind==='grief'){shake={slot,t:0};snd.nope();return}
      sel=sel===slot?-1:slot;moveFrom=-1;snd.card();return;
    }
    if(inR(p,ui.end)){endDay();return}
    if(sel<0)return;
    const kind=run.hand[sel].kind,wp=toWorld(p.x,p.y);
    let target=null;
    if(kind==='board'){
      let best=-1,bd=REACH;
      ROADS.forEach((_,i)=>{const m=mid(i),d=Math.hypot(wp.x-m.x,wp.y-m.y);if(d<bd&&!run.boarded[i]){bd=d;best=i}});
      if(best>=0)target={road:best};
    }else{
      let best=-1,bd=REACH;
      HOUSES.forEach((H,i)=>{const d=Math.hypot(wp.x-H.x,wp.y-H.y);if(d<bd){bd=d;best=i}});
      if(best<0)return;
      if(kind==='move'){
        const st=run.h[best].state;
        if(st==='well'&&run.h[best].n>0){moveFrom=best;snd.card();return}
        if(moveFrom<0||st!=='empty'){snd.nope();return}
        target={from:moveFrom,to:best};
      }else target={house:best};
    }
    if(!target||!canPlay(run,kind,target)){snd.nope();return}
    play(run,sel,target);
    sel=-1;moveFrom=-1;
    if(kind==='board'||kind==='seal')snd.hammer();
    else if(kind==='bury')snd.spade();
    else if(kind==='tend')snd.tend();
    else if(kind==='move')snd.move();
  };
  canvas.addEventListener('pointerdown',down);

  function update(dt){
    if(ended)return;
    if(run.over&&mode==='day'){finish();return}   // a first hand of only grief (Broken at the first dawn)
    t+=dt;
    if(shake){shake.t+=dt;if(shake.t>0.4)shake=null}
    if(mode!=='dusk')return;
    dk.t+=dt;
    for(const d of dk.deaths)if(!d.rung&&dk.t>=d.at){d.rung=true;snd.bell()}
    if(dk.t>=dk.total){
      dk=null;
      if(run.over||dawn(run)){finish();return}
      mode='day';
    }
  }

  /* Drawing. Night and frozen ground; dark timber houses. A sick house has a red cross painted on its door, a sealed one boards
     nailed across it, a house of the dead its shrouds laid out in front: told apart by shape as well as colour. */
  const col={night:k.rgb(12,13,16),ground:k.rgb(38,36,34),frost:k.rgb(150,156,164),road:k.rgb(70,60,50),wood:k.rgb(92,72,52),
    wood2:k.rgb(128,100,70),plank:k.rgb(150,120,84),roof:k.rgb(34,28,24),stone:k.rgb(88,88,90),stone2:k.rgb(110,110,112),
    glow:k.rgb(212,150,70),dark:k.rgb(8,8,10),cross:k.rgb(150,28,24),shroud:k.rgb(200,196,186),bone:k.rgb(226,218,200),
    plague:k.rgb(170,40,32),ash:k.rgb(140,136,130),sack:k.rgb(128,112,88),sack2:k.rgb(96,84,66),grief:k.rgb(30,28,28),
    text:k.rgb(226,218,200),mute:k.rgb(150,142,128),candle:k.rgb(255,210,120)};
  const V=(x,y)=>k.vec2(x,y);
  const txt=(text,x,y,size,color,anchor)=>k.drawText({text,pos:V(x,y),size,color:color||col.text,anchor:anchor||'center'});
  const specks=[];{let a=777;const r=()=>(a=(a*16807)%2147483647)/2147483647;for(let i=0;i<70;i++)specks.push([r()*360,r()*360,0.6+r()*1.6])}

  function road(i){
    const [a,b]=ROADS[i],A=HOUSES[a],B=HOUSES[b],s=ui.s;
    k.drawLine({p1:P(A.x,A.y),p2:P(B.x,B.y),width:7*s,color:col.road});
    if(run.boarded[i]){   // a barricade of crossed planks across the road's middle
      const m=mid(i),hz=A.y===B.y;
      const d=hz?[[-6,-12,6,12],[6,-12,-6,12]]:[[-12,-6,12,6],[-12,6,12,-6]];
      for(const [x1,y1,x2,y2] of d)k.drawLine({p1:P(m.x+x1,m.y+y1),p2:P(m.x+x2,m.y+y2),width:4.5*s,color:col.plank});
      k.drawLine({p1:P(m.x+(hz?0:-14),m.y+(hz?-14:0)),p2:P(m.x+(hz?0:14),m.y+(hz?14:0)),width:3*s,color:col.wood2});
    }
  }
  function arrow(a,alpha){
    const A=HOUSES[a.from],B=HOUSES[a.to],dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,s=ui.s;
    const x1=A.x+ux*30,y1=A.y+uy*30,x2=B.x-ux*34,y2=B.y-uy*34,c=a.dead?col.ash:col.plague,wd=a.dead?3.5:5;
    k.drawLine({p1:P(x1,y1),p2:P(x2-ux*6,y2-uy*6),width:wd*s,color:c,opacity:alpha});
    k.drawPolygon({pts:[P(x2,y2),P(x2-ux*13-uy*8,y2-uy*13+ux*8),P(x2-ux*13+uy*8,y2-uy*13-ux*8)],color:c,opacity:alpha});
  }
  function figures(x,y,n,c){
    const s=ui.s,gap=9,x0=x-(n-1)*gap/2;
    for(let j=0;j<n;j++){
      k.drawCircle({pos:P(x0+j*gap,y-6),radius:2.6*s,color:c});
      k.drawPolygon({pts:[P(x0+j*gap-3.4,y+2),P(x0+j*gap,y-4),P(x0+j*gap+3.4,y+2)],color:c});
    }
  }
  function house(i){
    const H=HOUSES[i],p=run.h[i],s=ui.s,big=H.kind==='manor'?1.25:1,hw=24*big,hh=17*big,x=H.x,y=H.y-4;
    const wall=H.kind==='church'?col.stone:col.wood;
    k.drawRect({pos:P(x-hw,y-hh),width:2*hw*s,height:2*hh*s,color:wall});
    k.drawPolygon({pts:[P(x-hw-4,y-hh+2),P(x,y-hh-15*big),P(x+hw+4,y-hh+2)],color:col.roof});
    k.drawPolygon({pts:[P(x-hw-2,y-hh),P(x,y-hh-13*big),P(x+hw+2,y-hh),P(x,y-hh-10*big)],color:col.frost,opacity:0.35});
    if(H.kind==='church'){
      k.drawRect({pos:P(x+hw-11,y-hh-26),width:11*s,height:(26+hh)*s,color:col.stone2});
      k.drawLine({p1:P(x+hw-5.5,y-hh-36),p2:P(x+hw-5.5,y-hh-26),width:2*s,color:col.stone2});
      k.drawLine({p1:P(x+hw-9.5,y-hh-32),p2:P(x+hw-1.5,y-hh-32),width:2*s,color:col.stone2});
    }
    // window: a dim light while someone lives there, dark otherwise
    const lit=(p.state==='well'||p.state==='sick')&&p.n>0,wx=x-hw*0.5,wy=y-hh*0.3,ws=8*big;
    const fl=reducedMotion?1:0.8+0.2*Math.sin(t*(p.state==='sick'?11:5)+i*2);
    k.drawRect({pos:P(wx-ws/2,wy-ws/2),width:ws*s,height:ws*s,color:lit?col.glow:col.dark,opacity:lit?(p.state==='sick'?0.45:0.7)*fl:1});
    // door
    const dx=x+hw*0.25,dw=10*big,dh=13*big,dy=y+hh-dh;
    k.drawRect({pos:P(dx-dw/2,dy),width:dw*s,height:dh*s,color:p.state==='well'?col.roof:col.dark});
    if(p.state==='sick'){   // the plague cross painted on the door
      k.drawLine({p1:P(dx,dy+1),p2:P(dx,dy+dh-1),width:2.6*s,color:col.cross});
      k.drawLine({p1:P(dx-dw/2+1,dy+dh*0.4),p2:P(dx+dw/2-1,dy+dh*0.4),width:2.6*s,color:col.cross});
    }
    if(p.state==='sealed'){   // boards nailed across the front
      k.drawLine({p1:P(x-hw-2,y-hh+3),p2:P(x+hw+2,y+hh-3),width:5*s,color:col.plank});
      k.drawLine({p1:P(x-hw-2,y+hh-3),p2:P(x+hw+2,y-hh+3),width:5*s,color:col.plank});
    }
    // who is there: figures under the house, pale for the sick; shrouds for the dead not yet buried
    const fy=H.y+hh+14;
    if(p.state==='dead'){
      const m=Math.max(1,Math.min(3,diedAt[i]));
      for(let j=0;j<m;j++)k.drawEllipse({pos:P(x-(m-1)*7+j*14,fy-3),radiusX:5.5*s,radiusY:2.6*s,color:col.shroud,opacity:0.85});
    }else if(p.n>0&&p.state!=='sealed')figures(x,fy,p.n,p.state==='sick'?col.ash:col.bone);
    else if(p.state==='sealed'&&p.n>0)txt(String(p.n),P(x,fy).x,P(x,fy).y-4,Math.max(11,13*s),col.mute);
    // tending: a candle at the door, and pips for the nights tended
    if(p.state==='sick'){
      if(p.tended){
        const cx=dx+dw/2+5;
        k.drawRect({pos:P(cx-1.5,y+hh-7),width:3*s,height:7*s,color:col.bone});
        k.drawCircle({pos:P(cx,y+hh-9),radius:(reducedMotion?2:2+0.4*Math.sin(t*9))*s,color:col.candle});
      }
      for(let j=0;j<C.recoverNights;j++)
        k.drawRect({pos:P(x-hw+2+j*8,y-hh-24*big),width:6*s,height:4*s,color:j<p.nights+(p.tended?1:0)?col.candle:col.dark,
          outline:{width:1,color:col.mute},opacity:j<p.nights?1:0.8});
    }
  }
  function target(kind){   // pale rings where the selected card can go
    const s=ui.s,a=reducedMotion?0.8:0.55+0.3*Math.sin(t*5);
    if(kind==='board'){
      ROADS.forEach((_,i)=>{if(run.boarded[i])return;const m=mid(i);k.drawCircle({pos:P(m.x,m.y),radius:9*s,fill:false,outline:{width:2,color:col.bone},opacity:a})});
      return;
    }
    HOUSES.forEach((H,i)=>{
      let ok;
      if(kind==='move')ok=moveFrom<0?run.h[i].state==='well'&&run.h[i].n>0:run.h[i].state==='empty';
      else ok=canPlay(run,kind,{house:i});
      if(ok)k.drawCircle({pos:P(H.x,H.y),radius:36*s,fill:false,outline:{width:2,color:col.bone},opacity:a});
    });
    if(kind==='move'&&moveFrom>=0){const H=HOUSES[moveFrom];k.drawCircle({pos:P(H.x,H.y),radius:36*s,fill:false,outline:{width:3.5,color:col.candle}})}
  }
  function icon(kind,x,y,r){
    const L=(x1,y1,x2,y2,wd,c)=>k.drawLine({p1:V(x+x1*r,y+y1*r),p2:V(x+x2*r,y+y2*r),width:wd,color:c});
    if(kind==='board'){L(-1,-0.6,1,0.6,r*0.32,col.plank);L(-1,0.6,1,-0.6,r*0.32,col.plank);k.drawCircle({pos:V(x,y),radius:r*0.12,color:col.dark})}
    else if(kind==='tend'){k.drawRect({pos:V(x-r*0.18,y-r*0.2),width:r*0.36,height:r*0.9,color:col.bone});k.drawCircle({pos:V(x,y-r*0.42),radius:r*0.2,color:col.candle})}
    else if(kind==='move'){L(-0.9,0,0.6,0,r*0.2,col.bone);k.drawPolygon({pts:[V(x+r,y),V(x+r*0.45,y-r*0.45),V(x+r*0.45,y+r*0.45)],color:col.bone})}
    else if(kind==='bury'){L(0.5,-0.9,-0.2,0.4,r*0.14,col.wood2);k.drawPolygon({pts:[V(x-r*0.55,y+r*0.25),V(x+r*0.05,y+r*0.55),V(x-r*0.3,y+r*1),V(x-r*0.8,y+r*0.75)],color:col.ash})}
    else if(kind==='seal'){k.drawRect({pos:V(x-r*0.5,y-r*0.8),width:r,height:r*1.5,color:col.dark,outline:{width:1.5,color:col.wood2}});L(-0.7,-0.6,0.7,0.6,r*0.22,col.plank);L(-0.7,0.6,0.7,-0.6,r*0.22,col.plank)}
    else{k.drawCircle({pos:V(x,y),radius:r*0.55,color:k.rgb(18,17,17)});L(-0.4,0.9,0.4,0.9,1.5,col.mute)}
  }
  function cards(){
    run.hand.forEach((c,j)=>{
      const r=ui.cards[j];if(!r)return;
      const up=j===sel?-8:0,sx=shake&&shake.slot===j&&!reducedMotion?Math.sin(shake.t*50)*4*(1-shake.t/0.4):0;
      const g=c.kind==='grief',x=r.x+sx,y=r.y+up;
      k.drawRect({pos:V(x,y),width:r.w,height:r.h,radius:4,color:g?col.grief:col.sack,outline:{width:j===sel?3:1.5,color:j===sel?col.bone:g?col.sack2:col.sack2}});
      if(!g)for(let q=1;q<4;q++)k.drawLine({p1:V(x+4,y+r.h*q/4),p2:V(x+r.w-4,y+r.h*q/4),width:1,color:col.sack2,opacity:0.35});   // the cloth's weave
      icon(c.kind,x+r.w/2,y+r.h*0.4,Math.min(r.w,r.h)*0.26);
      txt(NAME[c.kind],x+r.w/2,y+r.h-14,Math.max(11,Math.min(15,r.w*0.17)),g?col.mute:col.dark);
    });
    for(let j=run.hand.length;j<4;j++){const r=ui.cards[j];if(r)k.drawRect({pos:V(r.x,r.y),width:r.w,height:r.h,radius:4,fill:false,outline:{width:1,color:col.sack2},opacity:0.5})}
    const e=ui.end,on=mode==='day';
    k.drawRect({pos:V(e.x,e.y),width:e.w,height:e.h,radius:4,color:on?col.wood:col.roof,outline:{width:2,color:col.plank}});
    txt(mode==='dusk'?'Night':'End day',e.x+e.w/2,e.y+e.h/2,Math.max(12,Math.min(16,e.w*0.17)),on?col.bone:col.mute);
  }
  function hud(){
    // portrait: day and deck on the left, alive and the tally on the right; landscape with room: all four down the left
    const w=ui.w,L=ui.left,ax=L?14:w-14,ay=L?64:16,an=L?'left':'right';
    txt('Day '+Math.min(run.day,C.days)+' of '+C.days,14,16,15,col.text,'left');
    const all=allCards(run),gr=all.filter(c=>c.kind==='grief').length;
    txt('Deck '+all.length+'  Grief '+gr,14,35,12,col.mute,'left');
    txt('Alive '+alive(run)+' of '+TOTAL,ax,ay,15,col.text,an);
    // the tally of the dead, scratched in fives
    const n=run.deaths,groups=Math.ceil(n/5),ty=ay+13;let x=L?14:w-14-groups*22+4;
    for(let g=0;g<groups;g++,x+=22){
      const m=Math.min(5,n-g*5);
      for(let j=0;j<Math.min(4,m);j++)k.drawLine({p1:V(x+j*4,ty),p2:V(x+j*4,ty+12),width:1.5,color:col.mute});
      if(m===5)k.drawLine({p1:V(x-2,ty+10),p2:V(x+15,ty+2),width:1.5,color:col.mute});
    }
  }
  function draw(){
    layout();
    const w=ui.w,h=ui.h,s=ui.s;
    k.drawRect({pos:V(0,0),width:w,height:h,color:col.night});
    k.drawRect({pos:P(4,4),width:352*s,height:352*s,radius:10*s,color:col.ground});
    for(const [x,y,r] of specks)k.drawCircle({pos:P(x,y),radius:r*s,color:col.frost,opacity:0.25});
    for(let i=0;i<ROADS.length;i++)road(i);
    if(mode==='day'){const a=reducedMotion?0.9:0.65+0.3*Math.sin(t*4);for(const ar of arrows(run))arrow(ar,a)}
    else if(dk)for(const ar of dk.spread)arrow(ar,Math.max(0,1-dk.t/(C.duskSpread*1.6)));
    for(let i=0;i<HOUSES.length;i++)house(i);
    if(mode==='day'&&sel>=0&&run.hand[sel])target(run.hand[sel].kind);
    if(dk){   // dusk: the light goes, and a mark rises from each house as its bell tolls
      k.drawRect({pos:P(4,4),width:352*s,height:352*s,radius:10*s,color:col.night,opacity:Math.min(0.45,dk.t*0.9)});
      for(const d of dk.deaths)if(d.rung&&!reducedMotion){
        const H=HOUSES[d.i],u=dk.t-d.at;
        if(u<1.2)k.drawLine({p1:P(H.x,H.y-30-u*16),p2:P(H.x,H.y-44-u*16),width:2.5*s,color:col.bone,opacity:1-u/1.2});
      }
    }
    hud();
    cards();
    const hint=mode==='dusk'?'Dusk':sel>=0&&run.hand[sel]?HINT[run.hand[sel].kind==='move'&&moveFrom>=0?'move2':run.hand[sel].kind]:run.day===1?'Tap a card, then a house or a road':'';
    if(hint){
      if(ui.left)k.drawText({text:hint,pos:V(14,108),size:13,color:col.mute,width:ui.ox-24});
      else{const y=ui.land?ui.oy+ui.s*360-12:ui.cards[0].y-18;txt(hint,ui.land?ui.ox+180*s:w/2,y,13,col.mute)}
    }
  }

  const R=(r)=>r&&({x:r.x+r.w/2,y:r.y+r.h/2,w:r.w,h:r.h});
  return {
    update,draw,
    phase:p=>{playing=p==='play'},
    state:()=>{
      layout();
      return {day:run.day,days:C.days,over:run.over,ended,mode,sel,moveFrom,alive:alive(run),deaths:run.deaths,total:TOTAL,
        griefAdded:run.griefAdded,griefRemoved:run.griefRemoved,
        hand:run.hand.map(c=>({...c})),draw:run.draw.length,discard:run.discard.length,cards:allCards(run).map(c=>c.id),
        houses:run.h.map((p,i)=>({...p,...P(HOUSES[i].x,HOUSES[i].y)})),boarded:run.boarded.slice(),
        roads:ROADS.map((_,i)=>{const m=mid(i),q=P(m.x,m.y);return {x:q.x,y:q.y}}),
        arrows:arrows(run),history:history.map(d=>({day:d.day,arrows:d.arrows,ev:d.ev})),
        ui:{cards:ui.cards.map(R),end:R(ui.end),s:ui.s,ox:ui.ox,oy:ui.oy,w:ui.w,h:ui.h}};
    },
    destroy(){snd.stop();canvas.removeEventListener('pointerdown',down)}
  };
}
