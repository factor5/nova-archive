/* Long Tour (The Forever War): game logic and drawing. Spec: games/forever-war/README.md. Text: game.json. Tuning: tuning.js. Sound: sounds.js.
   Survive 45 s tours while enemies come in from the edges. Your rifle aims and fires by itself; one thumb moves you.
   After each tour a collapsar jump adds 20 to 300 years at home (the score), the enemy's tech moves ahead with the years,
   and you pick one of two upgrades. From tour 3 a tour may be a stasis field: guns are dead, you fight with a blade.
   World units: the shorter side of the play area is always 360 units, so the game feels the same on any screen.
   Implements the engine contract (games/engine/README.md); imports nothing outside this package. */
import {C} from './tuning.js';
import {sounds} from './sounds.js';

function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const TRAITS=['fast','shielded','ranged','splitter'];

/* Jump card lines, in our own words, from the approved plot moments 2 to 4 (README.md section 2). */
const LINES=[
  'Your squad no longer speaks your language.',
  'You were promoted. Nobody older is left alive.',
  'The letters waiting for you are from people long dead.',
  'The new recruits were born after you shipped out.',
  'Home has changed past recognising.',
  'Your rifle is a museum piece now.',
  'The enemy has had decades to study you.',
  'Everyone you trained with is history.'
];
const INTEL={fast:'Intel: the enemy is faster now.',shielded:'Intel: their troops carry shields. Two hits each.',
  ranged:'Intel: they shoot back now.',splitter:'Intel: some of them split in two when hit.'};
const UPS={
  fire:{name:'Fire rate',desc:'Fire and swing faster'},
  damage:{name:'Damage',desc:'+1 damage per hit'},
  speed:{name:'Move speed',desc:'Move 15% faster'},
  armour:{name:'Armour',desc:'+1 armour point'},
  pierce:{name:'Piercing',desc:'Shots pass through one more'},
  spread:{name:'Spread',desc:'One more shot, longer blade'}
};
/* game-over reasons: one way of losing, the heading names what killed you and picks the tip (game.json tips) */
const REASON={basic:'Killed in action: overrun',fast:'Killed in action: run down',shielded:'Killed in action: shields held',
  ranged:'Killed in action: shot down',splitter:'Killed in action: swarmed',piece:'Killed in action: swarmed',blade:'Killed in action: cut down'};

export default function start(k,{seed,canvas,reducedMotion,audio,onScore,onGameOver}){
  const R=rng(seed);
  const stasisRoll=rng((seed^0x5f3759df)>>>0);   // stasis tours come from their own stream, so they are the same for a seed whatever happens in play
  const snd=sounds(audio);
  let u=1,W=C.side,H=C.side;
  function measure(){u=Math.min(k.width(),k.height())/C.side;W=k.width()/u;H=k.height()/u}
  measure();
  const rnd=(a,b)=>a+R()*(b-a);
  const P={x:W/2,y:H/2};
  let armour=C.armour,hurtT=0,years=0,tour=1,stasis=false,mode='fight',modeT=0,tourT=0,spawnT=C.graceSeconds;
  let fireT=0,swingT=0,swingShow=0,t=0,alive=true,shake=0,lastJump=0,line='',intel=[],offer=[],pending=-1,cards=[];
  const upg={fire:0,damage:0,speed:0,pierce:0,spread:0,armour:0};
  let enemies=[],shots=[],eshots=[];
  const stars=Array.from({length:70},()=>({x:R(),y:R(),s:0.6+R()*1.4,p:R()*6.28}));

  /* Input: one pointer is a floating joystick while fighting, and taps an upgrade card while picking; keyboard as a fallback. */
  const joy={id:null,ox:0,oy:0,dx:0,dy:0};
  const pos=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*k.width()/r.width,(e.clientY-r.top)*k.height()/r.height]};
  const down=e=>{
    const [x,y]=pos(e);
    if(mode==='pick'){cards.forEach((c,i)=>{if(x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h)pending=i});e.preventDefault();return}
    if(joy.id!==null)return;
    joy.id=e.pointerId;joy.ox=x;joy.oy=y;joy.dx=joy.dy=0;try{canvas.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()};
  const move=e=>{
    if(e.pointerId!==joy.id)return;
    const [x,y]=pos(e);let dx=x-joy.ox,dy=y-joy.oy;const len=Math.hypot(dx,dy);
    if(len>C.joyR){const f=1-C.joyR/len;joy.ox+=dx*f;joy.oy+=dy*f;dx=x-joy.ox;dy=y-joy.oy}   // the base follows the thumb
    joy.dx=dx;joy.dy=dy;e.preventDefault()};
  const up=e=>{if(e.pointerId!==joy.id)return;joy.id=null;joy.dx=joy.dy=0};
  const key=e=>{if(mode==='pick'&&(e.key==='1'||e.key==='2'))pending=+e.key-1};
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  window.addEventListener('keydown',key);

  let seenW=k.width(),seenH=k.height();
  const onResize=()=>{   // turning the phone: everything keeps its place relative to the screen
    seenW=k.width();seenH=k.height();
    const W0=W,H0=H;measure();const sx=W/W0,sy=H/H0;
    for(const o of [P,...enemies,...shots,...eshots]){o.x*=sx;o.y*=sy}
    P.x=clamp(P.x,C.playerR,W-C.playerR);P.y=clamp(P.y,C.playerR,H-C.playerR);
  };

  function input(){
    if(joy.id!==null){
      const len=Math.hypot(joy.dx,joy.dy);
      if(len<C.joyDead)return [0,0,0];
      return [joy.dx/len,joy.dy/len,Math.pow(Math.min(1,(len-C.joyDead)/(C.joyR-C.joyDead)),C.joyCurve)];
    }
    let x=0,y=0;
    if(k.isKeyDown('left')||k.isKeyDown('a'))x--;
    if(k.isKeyDown('right')||k.isKeyDown('d'))x++;
    if(k.isKeyDown('up')||k.isKeyDown('w'))y--;
    if(k.isKeyDown('down')||k.isKeyDown('s'))y++;
    if(!x&&!y)return [0,0,0];
    const l=Math.hypot(x,y);return [x/l,y/l,1];
  }

  const unlocked=()=>TRAITS.filter(tr=>years>=C.unlock[tr]);
  function spawn(type,x,y){
    const d=C[type],m=1+years/C.speedYears;
    enemies.push({type,x,y,r:d.r,speed:d.speed*m,hp:d.hp,maxhp:d.hp,fireT:type==='ranged'?C.ranged.every*(0.5+R()):0,side:R()<0.5?-1:1});
  }
  function spawnEdge(){
    const kinds=['basic',...unlocked()];
    let sum=0;for(const kd of kinds)sum+=C.weight[kd];
    let pick=R()*sum,type='basic';
    for(const kd of kinds){pick-=C.weight[kd];if(pick<=0){type=kd;break}}
    const r=C[type].r+4,side=Math.floor(R()*4);
    const x=side===0?-r:side===1?W+r:rnd(0,W),y=side===2?-r:side===3?H+r:rnd(0,H);
    spawn(type,x,y);
  }

  function hurt(by){
    if(hurtT>0||!alive)return;
    armour--;hurtT=C.hurtGrace;snd.hurt();if(!reducedMotion)shake=0.25;
    if(armour<=0){alive=false;snd.kia();onGameOver(years,REASON[stasis?'blade':by])}
  }
  function damage(e,d){
    e.hp-=d;
    if(e.hp>0){snd.hit();return}
    enemies.splice(enemies.indexOf(e),1);snd.kill();
    if(e.type==='splitter')for(let i=0;i<C.splitter.pieces;i++)spawn('piece',e.x+rnd(-8,8),e.y+rnd(-8,8));
  }
  function nearest(maxD){
    let best=null,bd=maxD;
    for(const e of enemies){const d=Math.hypot(e.x-P.x,e.y-P.y)-e.r;if(d<bd&&e.x>-2&&e.x<W+2&&e.y>-2&&e.y<H+2){bd=d;best=e}}
    return best;
  }

  function endTour(){
    lastJump=Math.round(rnd(C.jumpMin,C.jumpMax));
    const before=years;years+=lastJump;onScore(years);
    intel=TRAITS.filter(tr=>before<C.unlock[tr]&&years>=C.unlock[tr]).map(tr=>INTEL[tr]);
    line=LINES[Math.floor(R()*LINES.length)];
    enemies=[];shots=[];eshots=[];swingShow=0;
    const pool=Object.keys(UPS).filter(n=>n!=='armour'||armour<C.armourMax);
    const a=pool.splice(Math.floor(R()*pool.length),1)[0],b=pool[Math.floor(R()*pool.length)];
    offer=[a,b];pending=-1;mode='card';modeT=0;joy.id=null;joy.dx=joy.dy=0;
    snd.jump();
  }
  function choose(i){
    const n=offer[i];upg[n]++;
    if(n==='armour')armour=Math.min(C.armourMax,armour+1);
    snd.pick();
    tour++;stasis=tour>=C.stasisFrom&&stasisRoll()<C.stasisChance;
    if(tour<C.stasisFrom)stasisRoll();   // keep the stream aligned with the tour number
    mode='fight';modeT=0;tourT=0;spawnT=C.graceSeconds;fireT=0;swingT=0;
  }

  function update(dt){
    if(!alive)return;
    t+=dt;modeT+=dt;
    if(mode==='card'){if(modeT>=C.cardSeconds){mode='pick';pending=-1}return}
    if(mode==='pick'){if(pending>=0)choose(pending);return}
    tourT+=dt;hurtT=Math.max(0,hurtT-dt);
    // player
    const [ix,iy,d]=input(),sp=C.speed*Math.pow(C.up.speed,upg.speed)*d;
    P.x=clamp(P.x+ix*sp*dt,C.playerR,W-C.playerR);P.y=clamp(P.y+iy*sp*dt,C.playerR,H-C.playerR);
    // spawning: more of them as the years add up
    spawnT-=dt;
    if(spawnT<=0){spawnEdge();spawnT=Math.max(C.spawnMin,C.spawnEvery/(1+years/C.spawnYears))}
    // enemies
    for(const e of [...enemies]){
      const dx=P.x-e.x,dy=P.y-e.y,dist=Math.hypot(dx,dy)||1;
      let vx=dx/dist,vy=dy/dist;
      if(e.type==='ranged'&&!stasis){
        if(dist<C.ranged.keep){vx=-dy/dist*e.side*0.8-dx/dist*0.3;vy=dx/dist*e.side*0.8-dy/dist*0.3}   // hold the distance, circle round you
        e.fireT-=dt;
        if(e.fireT<=0){
          e.fireT=C.ranged.every;
          eshots.push({x:e.x,y:e.y,vx:dx/dist*C.ranged.shot,vy:dy/dist*C.ranged.shot});snd.enemyShot();
        }
      }
      e.x+=vx*e.speed*dt;e.y+=vy*e.speed*dt;
      if(dist<e.r+C.playerR){   // contact: armour hit, and the enemy is knocked back
        hurt(e.type);if(!alive)return;
        e.x-=dx/dist*C.knock;e.y-=dy/dist*C.knock;
      }
    }
    for(let i=eshots.length-1;i>=0;i--){
      const s=eshots[i];s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(Math.hypot(s.x-P.x,s.y-P.y)<C.playerR+4){eshots.splice(i,1);hurt('ranged');if(!alive)return;continue}
      if(s.x<-20||s.x>W+20||s.y<-20||s.y>H+20)eshots.splice(i,1);
    }
    const dmg=1+upg.damage*C.up.damage,rate=Math.pow(C.up.fire,upg.fire);
    if(stasis){
      // blade: swings by itself when an enemy is within reach
      swingT-=dt;swingShow=Math.max(0,swingShow-dt);
      const reach=C.reach*(1+0.15*upg.spread);
      if(swingT<=0&&nearest(reach)){
        swingT=C.swingEvery*rate;swingShow=C.swingShow;snd.swing();
        for(const e of [...enemies])if(Math.hypot(e.x-P.x,e.y-P.y)-e.r<reach)damage(e,dmg);
      }
    }else{
      // rifle: aims at the nearest enemy and fires by itself
      fireT-=dt;
      const target=fireT<=0&&nearest(C.range);
      if(target){
        fireT=C.fireEvery*rate;
        const base=Math.atan2(target.y-P.y,target.x-P.x),n=1+upg.spread*C.up.spread;
        for(let i=0;i<n;i++){
          const a=base+(i-(n-1)/2)*C.spreadAngle;
          shots.push({x:P.x,y:P.y,vx:Math.cos(a)*C.shotSpeed,vy:Math.sin(a)*C.shotSpeed,pierce:upg.pierce*C.up.pierce,hit:new Set()});
        }
        snd.shot();
      }else if(fireT<0)fireT=0;
    }
    for(let i=shots.length-1;i>=0;i--){
      const s=shots[i];s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(s.x<-10||s.x>W+10||s.y<-10||s.y>H+10){shots.splice(i,1);continue}
      for(const e of [...enemies]){
        if(s.hit.has(e)||Math.hypot(e.x-s.x,e.y-s.y)>e.r+C.shotR)continue;
        s.hit.add(e);damage(e,dmg);
        if(s.pierce--<=0){shots.splice(i,1);break}
      }
    }
    if(tourT>=C.tourSeconds)endTour();
  }

  /* Drawing. Enemy traits are shown by shape as well as colour (diamond, arrowhead, ring, pulsing core, double body). */
  const col={space:k.rgb(14,18,26),star:k.rgb(220,228,240),player:k.rgb(240,236,226),amber:k.rgb(255,176,46),ink:k.rgb(8,10,14),
    enemy:k.rgb(96,214,196),enemyDk:k.rgb(30,90,84),shield:k.rgb(170,240,255),warn:k.rgb(255,90,90),
    stasis:k.rgb(110,80,160),stasisLine:k.rgb(180,150,230),text:k.rgb(232,234,238),dim:k.rgb(150,158,170),card:k.rgb(38,44,56)};
  const V=(x,y)=>k.vec2(x,y);
  function enemyShape(e){
    const p=V(e.x,e.y),r=e.r,a=Math.atan2(P.y-e.y,P.x-e.x);
    if(e.type==='fast'){
      k.drawPolygon({pts:[V(e.x+Math.cos(a)*r*1.5,e.y+Math.sin(a)*r*1.5),V(e.x+Math.cos(a+2.5)*r,e.y+Math.sin(a+2.5)*r),V(e.x+Math.cos(a-2.5)*r,e.y+Math.sin(a-2.5)*r)],color:col.enemy,outline:{width:1.5,color:col.ink}});
    }else if(e.type==='shielded'){
      k.drawCircle({pos:p,radius:r,color:col.enemyDk,outline:{width:1.5,color:col.enemy}});
      if(e.hp>1)k.drawCircle({pos:p,radius:r+4,fill:false,outline:{width:2.5,color:col.shield}});
    }else if(e.type==='ranged'){
      k.drawPolygon({pts:[0,1,2,3,4,5].map(i=>V(e.x+Math.cos(i*1.047)*r,e.y+Math.sin(i*1.047)*r)),color:col.enemyDk,outline:{width:1.5,color:col.enemy}});
      const warn=!stasis&&e.fireT<C.ranged.warn;
      k.drawCircle({pos:p,radius:warn?3+3*(1-e.fireT/C.ranged.warn)+Math.sin(t*30):3,color:warn?col.warn:col.enemy});
    }else if(e.type==='splitter'){
      k.drawCircle({pos:V(e.x-r*0.35,e.y),radius:r*0.7,color:col.enemy,outline:{width:1.5,color:col.ink}});
      k.drawCircle({pos:V(e.x+r*0.35,e.y),radius:r*0.7,color:col.enemy,outline:{width:1.5,color:col.ink}});
    }else if(e.type==='piece'){
      k.drawCircle({pos:p,radius:r,color:col.enemy,outline:{width:1.5,color:col.ink}});
    }else{
      k.drawPolygon({pts:[V(e.x,e.y-r*1.2),V(e.x+r,e.y),V(e.x,e.y+r*1.2),V(e.x-r,e.y)],color:col.enemy,outline:{width:1.5,color:col.ink}});
    }
  }
  const txt=(text,x,y,size,color,width)=>k.drawText({text,pos:V(x,y),size,color:color||col.text,anchor:'center',align:'center',width});
  function draw(){
    if(k.width()!==seenW||k.height()!==seenH)onResize();
    const w=k.width(),h=k.height();
    k.pushTransform();
    if(shake>0){shake=Math.max(0,shake-k.dt());k.pushTranslate(V((R()-0.5)*10*shake/0.25,(R()-0.5)*10*shake/0.25))}
    k.pushScale(V(u,u));
    for(const s of stars)k.drawCircle({pos:V(s.x*W,s.y*H),radius:s.s,color:col.star,opacity:0.25+0.25*Math.sin(t*1.3+s.p)});
    if(stasis&&mode==='fight'){
      k.drawRect({pos:V(0,0),width:W,height:H,color:col.stasis,opacity:0.22});
      for(let x=((t*8)%30)-30;x<W;x+=30)k.drawLine({p1:V(x,0),p2:V(x,H),width:1,color:col.stasisLine,opacity:0.18});
    }
    for(const s of eshots){k.drawCircle({pos:V(s.x,s.y),radius:7,color:col.warn,opacity:0.25});k.drawCircle({pos:V(s.x,s.y),radius:3.5,color:col.warn})}
    for(const e of enemies)enemyShape(e);
    for(const s of shots){const l=Math.hypot(s.vx,s.vy);k.drawLine({p1:V(s.x,s.y),p2:V(s.x-s.vx/l*8,s.y-s.vy/l*8),width:2.5,color:col.amber})}
    if(swingShow>0){
      const reach=C.reach*(1+0.15*upg.spread),f=swingShow/C.swingShow;
      k.drawCircle({pos:V(P.x,P.y),radius:reach,fill:false,outline:{width:3+4*f,color:col.player},opacity:f});
    }
    // player: blinks while the armour recovers from a hit
    if(mode==='fight'&&!(hurtT>0&&Math.floor(t*12)%2)){
      k.drawCircle({pos:V(P.x,P.y),radius:C.playerR+3,color:col.amber,opacity:0.25});
      k.drawCircle({pos:V(P.x,P.y),radius:C.playerR,color:col.player,outline:{width:2.5,color:col.amber}});
    }
    k.popTransform();
    // HUD (screen space): armour, tour and time left, the weapon
    const hud=24;   // clear of the frame's corner ornaments
    for(let i=0;i<Math.max(armour,0);i++)k.drawRect({pos:V(hud+i*16,hud),width:12,height:12,radius:2,color:col.amber,outline:{width:1.5,color:col.ink}});
    k.drawText({text:'TOUR '+tour+(mode==='fight'?'   '+Math.max(0,Math.ceil(C.tourSeconds-tourT))+' s':''),pos:V(hud,hud+18),size:12,color:col.dim});
    if(mode==='fight'&&stasis)k.drawText({text:'STASIS: BLADE',pos:V(hud,hud+34),size:12,color:col.stasisLine});
    if(mode==='fight'&&tourT<2.5)txt(stasis?'STASIS FIELD\nGuns are dead. Blades only.':'TOUR '+tour,w/2,h*0.3,stasis?20:22,stasis?col.stasisLine:col.text,w-40);
    // jump card and upgrade choice
    cards=[];
    if(mode==='card'||mode==='pick'){
      k.drawRect({pos:V(0,0),width:w,height:h,color:col.ink,opacity:0.72});
      const g=clamp((h-140)/300,0.62,1),top=Math.max(18,h*0.14),wide=Math.min(w-48,520);   // squeeze on a landscape phone
      txt('COLLAPSAR JUMP',w/2,top,16,col.amber);
      txt('+'+lastJump+' years at home',w/2,top+34*g,Math.round(26*Math.max(g,0.75)),col.text);
      txt('Total: '+years+' years',w/2,top+64*g,14,col.dim);
      txt(line,w/2,top+96*g,15,col.text,wide);
      intel.forEach((s,i)=>txt(s,w/2,top+(136+i*40)*g,14,col.warn,wide));
      if(mode==='pick'){
        const ch=Math.round(96*Math.max(g,0.75)),cw=Math.min(170,(w-36)/2),gap=12,x0=w/2-cw-gap/2,y0=Math.min(h-ch-16,h*0.62);
        offer.forEach((n,i)=>{
          const c={x:x0+i*(cw+gap),y:y0,w:cw,h:ch};cards.push(c);
          k.drawRect({pos:V(c.x,c.y),width:cw,height:ch,radius:8,color:col.card,outline:{width:2,color:col.amber}});
          txt(UPS[n].name,c.x+cw/2,c.y+ch*0.32,16,col.amber,cw-12);
          txt(UPS[n].desc,c.x+cw/2,c.y+ch*0.66,12,col.text,cw-16);
        });
        txt('Pick an upgrade',w/2,y0-18,13,col.dim);
      }
    }
    // floating joystick
    if(joy.id!==null&&mode==='fight'){
      k.drawCircle({pos:V(joy.ox,joy.oy),radius:C.joyR,fill:false,outline:{width:2,color:col.dim},opacity:0.5});
      const len=Math.hypot(joy.dx,joy.dy),m=Math.min(len,C.joyR),kx=len?joy.ox+joy.dx/len*m:joy.ox,ky=len?joy.oy+joy.dy/len*m:joy.oy;
      k.drawCircle({pos:V(kx,ky),radius:16,fill:false,outline:{width:3,color:col.dim},opacity:0.6});
    }
  }

  return {
    update,draw,
    phase:p=>snd.phase(p),
    state:()=>({x:P.x,y:P.y,armour,years,tour,mode,stasis,weapon:stasis?'blade':'rifle',alive,t,tourT,offer:offer.slice(),
      upgrades:{...upg},cards:cards.map(c=>({...c})),speed:C.speed*Math.pow(C.up.speed,upg.speed),enemies:enemies.map(e=>({x:e.x,y:e.y,type:e.type}))}),
    destroy(){
      snd.stop();
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);
      window.removeEventListener('keydown',key);
    }
  };
}
