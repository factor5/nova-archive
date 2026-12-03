/* Slippage (Doomsday Book): game logic and drawing, the nursing phase (PR 1). Spec: games/doomsday-book/README.md.
   Text: game.json. Tuning: tuning.js. Sound: sounds.js. Village logic (houses, fever, spread, losses): village.js.
   Tap a house and the historian walks there; while she stands at a house its fever goes down. A fever left at its peak passes to
   a house next door, and a villager left at the peak too long is lost (the candle goes out, a bell tolls). The run ends when the
   rescue window opens; the score is the villagers still alive. Everyone lost ends the run early with 0.
   World units: the shorter side of the play area is always 360 units and the village stays centred when the phone turns.
   Implements the engine contract (games/engine/README.md); imports nothing outside this package. */
import {C as BASE} from './tuning.js';
import {sounds} from './sounds.js';
import {HOUSES,GREEN,makeVillage,stepVillage,alive} from './village.js';

/* game-over reasons: the heading, and the key of the tip in game.json */
const REASON={window:'The net opens',lost:'The whole village lost'};
const HW=24,HH=18;   // half the width and height of a cottage's walls, in world units

export default function start(k,{seed,canvas,reducedMotion,audio,onScore,onGameOver,test}){
  // test.tuning: test-only overrides from the engine's test hook (games/engine/README.md), e.g. a shorter run; never set in play
  const C=Object.assign({},BASE,test&&test.tuning||{});
  const snd=sounds(audio);
  const v=makeVillage(seed,C);
  const door=i=>({x:HOUSES[i].x,y:HOUSES[i].y+HH+8});
  const me={x:GREEN.x,y:GREEN.y,to:-1,at:-1};
  let t=0,over=false,playing=false,flashes=[],lay={ox:0,oy:0,s:1};
  const log={spreads:[],lost:[],breaks:0,arrivals:0};

  function end(why){
    if(over)return;
    over=true;
    const n=alive(v);
    if(why==='window')snd.net();
    onScore(n);
    onGameOver(n,REASON[why],{detail:n+' of '+HOUSES.length+' villagers alive'});
  }

  /* Input: tap a house (or near it) to walk there. */
  const world=e=>{
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*k.width()/r.width,y=(e.clientY-r.top)*k.height()/r.height;
    return {x:(x-lay.ox)/lay.s,y:(y-lay.oy)/lay.s};
  };
  const down=e=>{
    e.preventDefault();
    if(over||!playing)return;
    const p=world(e);
    let best=-1,bd=C.tapReach;
    HOUSES.forEach((h,i)=>{const d=Math.hypot(p.x-h.x,p.y-h.y);if(d<bd){bd=d;best=i}});
    if(best<0||best===me.to)return;
    me.to=best;me.at=-1;
  };
  canvas.addEventListener('pointerdown',down);

  function update(dt){
    if(over)return;
    t+=dt;
    for(const f of flashes)f.t+=dt;
    flashes=flashes.filter(f=>f.t<1.2);
    // walking
    if(me.to>=0&&me.at<0){
      const d=door(me.to),dx=d.x-me.x,dy=d.y-me.y,dist=Math.hypot(dx,dy),step=C.walk*dt;
      if(dist<=step){me.x=d.x;me.y=d.y;me.at=me.to;log.arrivals++;snd.arrive()}
      else{me.x+=dx/dist*step;me.y+=dy/dist*step}
    }
    // the plague
    for(const e of stepVillage(v,dt,me.at,C)){
      if(e.type==='break'){log.breaks++;flashes.push({kind:'break',i:e.i,t:0});snd.broke()}
      else if(e.type==='spread'){log.spreads.push([e.from,e.to]);flashes.push({kind:'spread',i:e.to,from:e.from,t:0});snd.spread()}
      else if(e.type==='lost'){log.lost.push(e.i);snd.lost()}
    }
    if(alive(v)===0){end('lost');return}
    if(t>=C.runSeconds){t=C.runSeconds;end('window')}
  }

  /* Drawing: a snowy village at night, warm candlelit windows. A fever shows as a bar over the roof, and at the peak a jagged red
     ring around the house too, so it is told apart by shape as well as colour. A lost villager's window goes dark. */
  const col={night:k.rgb(24,32,44),snow:k.rgb(214,224,236),snow2:k.rgb(170,184,202),track:k.rgb(120,128,140),wall:k.rgb(92,74,60),
    wall2:k.rgb(130,112,96),roof:k.rgb(60,48,44),stone:k.rgb(128,132,140),stone2:k.rgb(160,164,172),candle:k.rgb(255,196,92),
    flame:k.rgb(255,236,170),dark:k.rgb(18,20,26),bar:k.rgb(40,44,54),warm:k.rgb(240,160,60),hot:k.rgb(228,64,48),
    well:k.rgb(130,210,150),cloak:k.rgb(70,110,190),face:k.rgb(236,210,184),text:k.rgb(232,236,242),mute:k.rgb(150,160,176)};
  const V=(x,y)=>k.vec2(x,y);
  const P=(x,y)=>V(lay.ox+x*lay.s,lay.oy+y*lay.s);
  const txt=(text,x,y,size,color,anchor)=>k.drawText({text,pos:V(x,y),size,color:color||col.text,anchor:anchor||'center'});
  // fixed snow drifts, the same every run
  const drifts=[];{let a=12345;const r=()=>(a=(a*16807)%2147483647)/2147483647;for(let i=0;i<60;i++)drifts.push([r()*360,40+r()*320,1+r()*2.2])}

  function layout(){
    const w=k.width(),h=k.height(),s=Math.min(w,h)/360;
    lay={ox:(w-360*s)/2,oy:(h-360*s)/2,s};
  }
  function house(i){
    const H=HOUSES[i],p=v.h[i],s=lay.s,big=H.kind==='manor'?1.35:1,hw=HW*big,hh=HH*big;
    const lost=p.state==='lost',peak=p.state==='sick'&&p.fever>=1;
    if(peak){   // jagged ring at the peak
      const r=(hw+16)*s,pulse=reducedMotion?0:Math.sin(t*6)*2*s,pts=[];
      for(let j=0;j<24;j++){const a=j*Math.PI/12,rr=r+(j%2?6*s:0)+pulse;pts.push(V(lay.ox+H.x*s+Math.cos(a)*rr,lay.oy+H.y*s+Math.sin(a)*rr*0.8))}
      k.drawPolygon({pts,fill:false,outline:{width:2.5,color:col.hot}});
    }
    if(H.kind==='church'){
      k.drawRect({pos:P(H.x-hw,H.y-hh),width:2*hw*s,height:2*hh*s,color:col.stone});
      k.drawPolygon({pts:[P(H.x-hw-4,H.y-hh),P(H.x,H.y-hh-18),P(H.x+hw+4,H.y-hh)],color:col.roof});
      k.drawRect({pos:P(H.x+hw-12,H.y-hh-30),width:12*s,height:(30+hh)*s,color:col.stone2});   // tower
      k.drawPolygon({pts:[P(H.x+hw-14,H.y-hh-30),P(H.x+hw-6,H.y-hh-42),P(H.x+hw+2,H.y-hh-30)],color:col.roof});
    }else{
      k.drawRect({pos:P(H.x-hw,H.y-hh),width:2*hw*s,height:2*hh*s,color:H.kind==='manor'?col.wall2:col.wall});
      k.drawPolygon({pts:[P(H.x-hw-5,H.y-hh+2),P(H.x,H.y-hh-16*big),P(H.x+hw+5,H.y-hh+2)],color:col.roof});
      k.drawPolygon({pts:[P(H.x-hw-3,H.y-hh),P(H.x,H.y-hh-14*big),P(H.x+hw+3,H.y-hh),P(H.x,H.y-hh-10*big)],color:col.snow});   // snow on the roof
    }
    // the window and its candle
    const wx=H.x-hw*0.45,wy=H.y-hh*0.35,ws=10*big;
    k.drawRect({pos:P(wx-ws/2,wy-ws/2),width:ws*s,height:ws*s,color:lost?col.dark:col.candle,opacity:lost?1:0.85});
    if(!lost){
      const fl=reducedMotion?1:1+Math.sin(t*9+i)*0.12;
      k.drawRect({pos:P(wx-1.2,wy-0.5),width:2.4*s,height:4.5*s,color:col.flame});
      k.drawCircle({pos:P(wx,wy-2),radius:1.8*s*fl,color:col.flame});
    }else k.drawLine({p1:P(wx,wy-1),p2:P(wx+2,wy-7),width:1.2*s,color:col.mute,opacity:0.7});   // a wisp of smoke
    // the door
    k.drawRect({pos:P(H.x+hw*0.2,H.y+hh-12*big),width:9*big*s,height:12*big*s,color:col.roof});
    // fever bar over the roof
    if(p.state==='sick'){
      const bw=40,by=H.y-hh-(H.kind==='church'?52:30*big);
      k.drawRect({pos:P(H.x-bw/2,by),width:bw*s,height:6*s,radius:2*s,color:col.bar,outline:{width:1,color:col.mute}});
      k.drawRect({pos:P(H.x-bw/2,by),width:bw*p.fever*s,height:6*s,radius:2*s,color:peak?col.hot:col.warm});
    }
  }
  function historian(){
    const x=me.x,y=me.y,s=lay.s;
    if(me.at>=0&&v.h[me.at].state==='sick')k.drawCircle({pos:P(x,y-7),radius:13*s,fill:false,outline:{width:2,color:col.well},opacity:reducedMotion?0.8:0.55+0.3*Math.sin(t*5)});
    k.drawPolygon({pts:[P(x-7,y+4),P(x,y-10),P(x+7,y+4)],color:col.cloak});
    k.drawCircle({pos:P(x,y-12),radius:4.2*s,color:col.face});
  }
  function draw(){
    const w=k.width(),h=k.height();
    layout();
    const s=lay.s;
    k.drawRect({pos:V(0,0),width:w,height:h,color:col.night});
    k.drawRect({pos:P(0,40),width:360*s,height:320*s,radius:18*s,color:col.snow,opacity:0.18});
    for(const [x,y,r] of drifts)k.drawCircle({pos:P(x,y),radius:r*s,color:col.snow,opacity:0.5});
    // tracks from the green to every door
    for(let i=0;i<HOUSES.length;i++){const d=door(i);k.drawLine({p1:P(GREEN.x,GREEN.y),p2:P(d.x,d.y),width:4*s,color:col.track,opacity:0.45})}
    k.drawCircle({pos:P(GREEN.x,GREEN.y),radius:10*s,color:col.snow2,opacity:0.6});
    for(let i=0;i<HOUSES.length;i++)house(i);
    if(!reducedMotion)for(const f of flashes){
      const H=HOUSES[f.i],a=1-f.t/1.2;
      if(f.kind==='break')k.drawCircle({pos:P(H.x,H.y),radius:(28+f.t*30)*s,fill:false,outline:{width:3,color:col.well},opacity:a});
      else{const F=HOUSES[f.from];k.drawLine({p1:P(F.x,F.y),p2:P(H.x,H.y),width:3*s,color:col.hot,opacity:a*0.7})}
    }
    historian();
    // HUD: days until the net opens, and how many are alive (clear of the frame's corner ornaments)
    const hx=26,hw=w-52,day=Math.min(C.days,1+Math.floor(t/C.runSeconds*C.days));
    k.drawRect({pos:V(hx,14),width:hw,height:8,radius:4,color:col.bar,outline:{width:1,color:col.mute}});
    k.drawRect({pos:V(hx,14),width:hw*Math.min(1,t/C.runSeconds),height:8,radius:4,color:col.candle});
    txt('Day '+day+' of '+C.days,hx,36,14,col.text,'left');
    txt('Alive '+alive(v)+' of '+HOUSES.length,w-hx,36,14,col.text,'right');
  }

  return {
    update,draw,
    phase:p=>{playing=p==='play'},
    state:()=>({t,over,first:v.first,alive:alive(v),me:{...me},layout:{...lay},runSeconds:C.runSeconds,
      houses:v.h.map((p,i)=>({...p,x:HOUSES[i].x,y:HOUSES[i].y,n:HOUSES[i].n.slice()})),
      spreads:log.spreads.map(x=>x.slice()),lost:log.lost.slice(),breaks:log.breaks,arrivals:log.arrivals}),
    destroy(){snd.stop();canvas.removeEventListener('pointerdown',down)}
  };
}
