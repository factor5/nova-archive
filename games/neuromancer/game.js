/* Icebreaker (Neuromancer): game logic and drawing. Spec: games/neuromancer/README.md. Text: game.json. Rule numbers: sim/tuning.js;
   look and sound values: tuning.js. Sound: sounds.js. Grid logic (generation, the live network, black ICE, creeping ICE): sim/grid.js.
   The same rules without the drawing are in sim/index.js, which takes over from this file in the Phaser build (README.md 10.8).
   Tap a tile to turn it; join the entry point to the data core with one unbroken line and the grid is cracked. One run clock
   (the poison) that every cracked grid tops up. Locked, black and creeping ICE unlock as the run goes on; icebreakers
   (press and hold) dissolve locked tiles. Score: cores cracked.
   Nothing moves on its own, so the layout is worked out in screen pixels every frame and the grid stays centred when the phone turns.
   Implements the engine contract (games/engine/README.md); imports nothing outside this package. */
import C from './sim/tuning.js';
import {LOOK} from './tuning.js';
import {sounds} from './sounds.js';
import {rng} from './sim/rng.js';
import {makeGrid,gridSeed,live,touches,solved,creepPick,rot1,DIRS} from './sim/grid.js';

/* Grid card lines, in our own words, from the approved plot moment 4 (README.md section 2). */
const LINES=[
  "Something in the network is helping you. You don't know why.",
  'Your employer pays well and never shows a face.',
  'A door opens that should have been locked.',
  'Somewhere a machine is counting down too.',
  'The ICE is thicker here. Someone wants this kept apart.',
  "You get the feeling you're being steered."
];
const NEWS={lock:'New: locked ICE. Press and hold to break it.',black:'New: black ICE. Never let your line touch it.',
  creep:'New: creeping ICE. It locks more tiles while you work.'};
/* game-over reasons: the heading, and the key of the tip in game.json */
const REASON={time:'Out of time: the poison',black:'Burned by black ICE'};

/* What grid g of a run looks like (README.md 4.3 and 4.5; numbers in sim/tuning.js). */
function cfg(g){
  const more=(from,every,max)=>g>=from?Math.min(max,1+Math.floor((g-from)/every)):0;
  return {n:g<=C.size4Until?4:g<=C.size5Until?5:6,locked:more(C.lockFrom,C.lockEvery,C.lockMax),
    black:more(C.blackFrom,C.blackEvery,C.blackMax),creep:g>=C.creepFrom,pathMax:C.pathMax};
}

export default function start(k,{seed,canvas,reducedMotion,audio,onScore,onGameOver}){
  const R=rng(seed);   // creeping ICE and the card lines; each grid has its own stream (sim/grid.js gridSeed)
  const snd=sounds(audio);
  let g=0,grid=null,conf=null,lv=new Set(),tgt=[],vis=[],clock=C.clockStart,cores=0,breakers=C.breakersStart;
  let mode='play',modeT=0,t=0,alive=true,playing=false,armT=0,creepT=0,lastBeat=Infinity,hold=null,flashes=[];
  let added=0,line='',news=[],gained=0,cardT=0,cardEnd='',lay={x0:0,y0:0,cs:40};

  function nextGrid(){
    g++;conf=cfg(g);
    grid=makeGrid(gridSeed(seed,g),conf);
    tgt=grid.cells.map(()=>0);vis=tgt.slice();
    lv=live(grid);armT=conf.black?C.blackArm:0;creepT=C.creepEvery;hold=null;flashes=[];
    mode='play';modeT=0;
  }
  nextGrid();

  function die(why){
    if(!alive)return;
    alive=false;hold=null;
    if(why==='black')snd.burn();else snd.poison();
    onGameOver(cores,REASON[why]);
  }
  /* After every change to the tiles: black ICE first, then a solved line. */
  function check(){
    lv=live(grid);
    if(armT<=0&&touches(grid,lv)){die('black');return}
    if(solved(grid,lv)){mode='live';modeT=0;hold=null;snd.live()}
  }
  function turn(i){
    grid.cells[i].m=rot1(grid.cells[i].m);tgt[i]++;
    if(reducedMotion)vis[i]=tgt[i];
    snd.turn();check();
  }
  function crack(){
    cores++;onScore(cores);
    added=Math.min(C.timePer[grid.n],C.clockMax-clock);clock+=added;lastBeat=Infinity;
    gained=0;
    if(cores%C.breakerEvery===0&&breakers<C.breakersMax){breakers++;gained=1}
    const nx=cfg(g+1);
    news=[];
    if(nx.locked&&!conf.locked)news.push(NEWS.lock);
    if(nx.black&&!conf.black)news.push(NEWS.black);
    if(nx.creep&&!conf.creep)news.push(NEWS.creep);
    line=LINES[Math.floor(R()*LINES.length)];
    cardT=C.cardSeconds+news.length*C.cardPerNews;
    mode='card';modeT=0;snd.crack();
  }

  /* Input: tap a tile to turn it; press and hold a locked tile to break it; tap the grid card to go on. */
  const pos=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*k.width()/r.width,(e.clientY-r.top)*k.height()/r.height]};
  function cellAt(x,y){
    const c=Math.floor((x-lay.x0)/lay.cs),r=Math.floor((y-lay.y0)/lay.cs);
    return r>=0&&r<grid.n&&c>=0&&c<grid.n?r*grid.n+c:-1;
  }
  const down=e=>{
    e.preventDefault();
    if(!alive||!playing||hold)return;
    if(mode==='card'){if(modeT>=C.cardSkipAfter){cardEnd='tap';nextGrid()}return}
    if(mode!=='play')return;
    const i=cellAt(...pos(e));
    if(i<0||grid.cells[i].black)return;
    if(grid.cells[i].lock){hold={id:e.pointerId,i,t:0};try{canvas.setPointerCapture(e.pointerId)}catch(x){}return}
    turn(i);
  };
  const move=e=>{if(hold&&e.pointerId===hold.id&&cellAt(...pos(e))!==hold.i)hold=null};
  const up=e=>{
    if(!hold||e.pointerId!==hold.id)return;
    if(hold.t<C.holdBreak&&alive)snd.deny();
    hold=null;
  };
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);

  function update(dt){
    if(!alive)return;
    t+=dt;modeT+=dt;
    for(let i=0;i<vis.length;i++)if(vis[i]<tgt[i])vis[i]=Math.min(tgt[i],vis[i]+LOOK.turnSpeed*dt);
    for(const f of flashes)f.t+=dt;
    if(mode==='live'){if(modeT>=C.liveSeconds)crack();return}
    if(mode==='card'){if(modeT>=cardT){cardEnd='time';nextGrid()}return}
    // the poison
    clock-=dt;
    if(clock<=0){clock=0;die('time');return}
    if(clock<=C.beatFrom){const s=Math.ceil(clock);if(s<lastBeat){lastBeat=s;snd.beat()}}
    // black ICE goes live after its warning pulse
    if(armT>0){armT-=dt;if(armT<=0&&touches(grid,lv)){die('black');return}}
    // creeping ICE
    if(conf.creep){
      creepT-=dt;
      if(creepT<=0){
        creepT=C.creepEvery;
        const i=creepPick(grid,R);
        if(i>=0){grid.cells[i].lock=true;flashes.push({i,t:0});snd.creep()}
      }
    }
    // press and hold on a locked tile
    if(hold){
      hold.t+=dt;
      if(hold.t>=C.holdBreak){
        const c=grid.cells[hold.i];
        if(breakers>0&&c.lock){breakers--;c.lock=false;snd.brk()}else snd.deny();
        hold=null;
      }
    }
  }

  /* Drawing: cyan lines, magenta when live, deep red black ICE, a frost outline on locked tiles. Types differ by shape too. */
  const col={bg:k.rgb(5,7,10),tile:k.rgb(11,18,32),edge:k.rgb(24,40,60),cyan:k.rgb(34,211,238),dim:k.rgb(20,110,130),
    mag:k.rgb(255,62,200),red:k.rgb(179,18,46),redHi:k.rgb(255,70,90),frost:k.rgb(207,232,255),text:k.rgb(216,246,255),
    mute:k.rgb(120,150,170),ink:k.rgb(2,3,5)};
  const V=(x,y)=>k.vec2(x,y);
  const txt=(text,x,y,size,color,width,anchor)=>k.drawText({text,pos:V(x,y),size,color:color||col.text,anchor:anchor||'center',align:anchor==='left'?'left':'center',width});
  function layout(){
    const w=k.width(),h=k.height(),n=grid.n,hud=58,m=12;
    const cs=Math.max(18,Math.min(76,(w-2*m)/(n+1.2),(h-hud-2*m)/n));
    lay={x0:(w-n*cs)/2,y0:hud+Math.max(0,(h-hud-n*cs)/2-4),cs};
  }
  function tile(i){
    const c=grid.cells[i],n=grid.n,cs=lay.cs,x=lay.x0+(i%n)*cs,y=lay.y0+Math.floor(i/n)*cs,cx=x+cs/2,cy=y+cs/2;
    const isLive=lv.has(i);
    if(c.black){
      const armed=armT<=0,p=armed||reducedMotion?1:0.5+0.5*Math.sin(t*14);
      k.drawRect({pos:V(x+2,y+2),width:cs-4,height:cs-4,radius:4,color:col.red,opacity:armed?1:0.35+0.5*p});
      const q=cs*0.22;
      k.drawLine({p1:V(cx-q,cy-q),p2:V(cx+q,cy+q),width:3,color:col.redHi});
      k.drawLine({p1:V(cx+q,cy-q),p2:V(cx-q,cy+q),width:3,color:col.redHi});
      return;
    }
    k.drawRect({pos:V(x+2,y+2),width:cs-4,height:cs-4,radius:4,color:col.tile,outline:{width:1,color:col.edge}});
    const a=-(tgt[i]-vis[i])*Math.PI/2,lc=isLive?col.mag:col.cyan,lw=Math.max(3,cs*0.16),L=cs/2-2;
    for(const [bit,dr,dc] of DIRS){
      if(!(c.m&bit))continue;
      const ex=dc*Math.cos(a)-dr*Math.sin(a),ey=dc*Math.sin(a)+dr*Math.cos(a);
      k.drawLine({p1:V(cx,cy),p2:V(cx+ex*L,cy+ey*L),width:lw,color:lc});
    }
    k.drawCircle({pos:V(cx,cy),radius:lw*0.62,color:lc});
    if(c.lock){
      k.drawRect({pos:V(x+3,y+3),width:cs-6,height:cs-6,radius:4,fill:false,outline:{width:2.5,color:col.frost}});
      const s=cs*0.16;   // frost corners
      for(const [px,py,sx,sy] of [[x+5,y+5,1,1],[x+cs-5,y+5,-1,1],[x+5,y+cs-5,1,-1],[x+cs-5,y+cs-5,-1,-1]])
        k.drawPolygon({pts:[V(px,py),V(px+s*sx,py),V(px,py+s*sy)],color:col.frost});
    }
    if(hold&&hold.i===i){
      const f=Math.min(1,hold.t/C.holdBreak);
      k.drawRect({pos:V(x+2,y+cs-6),width:(cs-4)*f,height:4,color:breakers>0?col.frost:col.redHi});
    }
  }
  function draw(){
    const w=k.width(),h=k.height(),n=grid.n;
    layout();
    const {x0,y0,cs}=lay;
    // entry point and data core, outside the left and right edges
    const done=mode!=='play'||solved(grid,lv);
    const ey=y0+(grid.r0+0.5)*cs,cy=y0+(grid.r1+0.5)*cs,r=cs*0.22;
    const entryLive=lv.size>0;
    k.drawLine({p1:V(x0-cs*0.45,ey),p2:V(x0+2,ey),width:Math.max(3,cs*0.16),color:entryLive?col.mag:col.cyan});
    k.drawPolygon({pts:[V(x0-cs*0.5-r,ey-r),V(x0-cs*0.5+r*0.6,ey),V(x0-cs*0.5-r,ey+r)],color:entryLive?col.mag:col.cyan});
    const cx=x0+n*cs+cs*0.42;
    k.drawLine({p1:V(x0+n*cs-2,cy),p2:V(cx,cy),width:Math.max(3,cs*0.16),color:done?col.mag:col.dim});
    k.drawPolygon({pts:[V(cx,cy-r*1.3),V(cx+r*1.3,cy),V(cx,cy+r*1.3),V(cx-r*1.3,cy)],color:done?col.mag:col.ink,outline:{width:2.5,color:done?col.mag:col.cyan}});
    for(let i=0;i<n*n;i++)tile(i);
    if(!reducedMotion)for(const f of flashes)if(f.t<0.5){
      const fx=x0+(f.i%n)*cs,fy=y0+Math.floor(f.i/n)*cs;
      k.drawRect({pos:V(fx+2,fy+2),width:cs-4,height:cs-4,radius:4,color:col.frost,opacity:0.6*(1-f.t/0.5)});
    }
    // HUD: the clock as a draining bar, grid number, icebreakers (clear of the frame's corner ornaments)
    const hx=26,hw=w-52,low=clock<=C.beatFrom;
    k.drawRect({pos:V(hx,14),width:hw,height:8,radius:4,color:col.tile,outline:{width:1,color:col.edge}});
    k.drawRect({pos:V(hx,14),width:Math.max(0,hw*clock/C.clockMax),height:8,radius:4,color:low?col.redHi:col.cyan});
    txt(Math.ceil(clock)+' s',hx,40,low?16:14,low?col.redHi:col.text,undefined,'left');
    txt('GRID '+g,w/2,40,12,col.mute);
    for(let i=0;i<C.breakersMax;i++){
      const bx=w-hx-8-i*20,by=40;
      k.drawPolygon({pts:[0,1,2,3,4,5].map(j=>V(bx+Math.cos(j*1.047+0.52)*7,by+Math.sin(j*1.047+0.52)*7)),
        color:i<breakers?col.frost:col.ink,outline:{width:1.5,color:col.frost}});
    }
    // black ICE warning while it arms
    if(mode==='play'&&armT>0)txt('BLACK ICE ARMING',w/2,y0+n*cs+16<h-8?y0+n*cs+16:y0-8,12,col.redHi);
    // grid card
    if(mode==='card'){
      k.drawRect({pos:V(0,0),width:w,height:h,color:col.ink,opacity:0.78});
      const wide=Math.min(w-48,480),top=Math.max(70,h*0.22),gp=Math.max(0.7,Math.min(1,(h-120)/280));
      txt('CORE CRACKED',w/2,top,16,col.mag);
      txt('+'+Math.round(added)+' s',w/2,top+36*gp,26,col.text);
      txt(line,w/2,top+76*gp,15,col.text,wide);
      let yy=top+120*gp;
      if(gained){txt('+1 icebreaker',w/2,yy,14,col.frost);yy+=28*gp}
      for(const s of news){txt(s,w/2,yy,14,col.redHi,wide);yy+=34*gp}
      // how long the card stays, and how to go on sooner
      const bw=Math.min(160,w-80);
      k.drawRect({pos:V(w/2-bw/2,h-34),width:bw*Math.max(0,1-modeT/cardT),height:3,radius:2,color:col.dim});
      if(modeT>=C.cardSkipAfter)txt('Tap to continue',w/2,h-20,12,col.mute);
    }
  }

  return {
    update,draw,
    phase:p=>{playing=p==='play';if(!playing)hold=null},
    state:()=>({g,n:grid.n,cores,clock,added,modeT,cardT,cardEnd,mode,alive,t,breakers,armed:armT<=0,r0:grid.r0,r1:grid.r1,path:grid.path.slice(),
      cells:grid.cells.map(c=>({...c})),live:[...lv],turns:tgt.slice(),layout:{...lay}}),
    destroy(){
      snd.stop();
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);
    }
  };
}
