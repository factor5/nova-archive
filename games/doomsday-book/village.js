/* Hold the Bleed: the village and the rules of a day. Pure functions, no drawing and no KAPLAY. Used by game.js and by the
   logic tests (games/doomsday-book/tests). Spec: README.md 4.2 to 4.5.
   One fixed village (README.md 4.2): houses joined by roads, the same every run, so it can be learned like a puzzle.
   A house is 'well', 'sick', 'sealed', 'dead' (unburied dead: it spreads) or 'empty'; n is the number of people alive in it.
   Nothing here is random except the shuffle of the deck. The spread is decided by the board alone, and `arrows` is exactly what
   `dusk` will spread if nothing else is played. */

/* x, y: the house's centre in world units (the village fits a 360 x 360 square); n: people at the start. Changed after playtests. */
export const HOUSES=[
  {x:60, y:62, kind:'cottage',n:3},
  {x:180,y:58, kind:'church', n:1},
  {x:300,y:62, kind:'cottage',n:2},
  {x:60, y:180,kind:'cottage',n:2},
  {x:180,y:180,kind:'cottage',n:4},
  {x:300,y:180,kind:'cottage',n:3},
  {x:60, y:298,kind:'manor',  n:5},
  {x:180,y:300,kind:'cottage',n:0},
  {x:300,y:298,kind:'cottage',n:2}
];
/* Roads, as pairs of houses. */
export const ROADS=[[0,1],[1,2],[3,4],[4,5],[6,7],[7,8],[0,3],[3,6],[1,4],[4,7],[2,5],[5,8]];
/* Where the plague is on day 1: the house in the middle, where the traveller who brought it stayed. */
export const START_SICK=[4];

export const CARDS=['board','tend','move','bury','seal'];   // the action cards; 'grief' is the sixth kind

export function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}

const shuffle=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* Roads from house i that are open, as [road index, the house at the other end]. */
export function openRoads(run,i){
  const out=[];
  ROADS.forEach(([a,b],r)=>{if(run.boarded[r])return;if(a===i)out.push([r,b]);else if(b===i)out.push([r,a])});
  return out;
}

/* A new run: the village as it is on day 1 and the first hand drawn. C: tuning (days, hand, deck, ...). */
export function newRun(seed,C){
  const R=rng(seed);
  const h=HOUSES.map(H=>({n:H.n,state:H.n>0?'well':'empty',tended:false,nights:0}));
  for(const i of START_SICK)h[i].state='sick';
  let id=0;
  const draw=[];
  for(const kind of [...CARDS,'grief'])for(let j=0;j<(C.deck[kind]||0);j++)draw.push({id:id++,kind});
  const run={C,R,h,boarded:ROADS.map(()=>false),draw:shuffle(draw,R),discard:[],hand:[],nextId:id,day:1,
    deaths:0,griefAdded:0,griefRemoved:0,over:null};
  dawn(run);
  return run;
}

/* Where the plague goes at dusk. A sick house: to one well house by an open road, the one with the most people (ties: the
   first in the list). A dead house: to every well house by an open road. Sealed, well and empty houses spread nothing. */
export function arrows(run){
  const out=[];
  run.h.forEach((p,i)=>{
    if(p.state!=='sick'&&p.state!=='dead')return;
    const can=openRoads(run,i).filter(([,j])=>run.h[j].state==='well'&&run.h[j].n>0);
    if(p.state==='dead')for(const [road,to] of can)out.push({from:i,to,road,dead:true});
    else if(can.length){
      let best=can[0];
      for(const c of can)if(run.h[c[1]].n>run.h[best[1]].n)best=c;
      out.push({from:i,to:best[1],road:best[0],dead:false});
    }
  });
  return out;
}

/* Whether a card can be played on a target. target: {house} for tend, seal, bury; {road} for board; {from, to} for move. */
export function canPlay(run,kind,t){
  if(run.over||!t)return false;
  const p=t.house!=null?run.h[t.house]:null;
  switch(kind){
    case 'board':return t.road!=null&&t.road>=0&&t.road<ROADS.length&&!run.boarded[t.road];
    case 'tend':return !!p&&p.state==='sick'&&!p.tended;
    case 'seal':return !!p&&p.state==='sick';
    case 'bury':return !!p&&p.state==='dead';
    case 'move':return t.from!=null&&t.to!=null&&run.h[t.from]&&run.h[t.to]&&run.h[t.from].state==='well'&&run.h[t.from].n>0&&run.h[t.to].state==='empty';
    default:return false;   // grief does nothing
  }
}

/* Play the card in hand slot `slot` on a target. Returns the event, or null if it cannot be played there. */
export function play(run,slot,t){
  const card=run.hand[slot];
  if(!card||!canPlay(run,card.kind,t))return null;
  const ev={type:card.kind,...t};
  switch(card.kind){
    case 'board':run.boarded[t.road]=true;break;
    case 'tend':run.h[t.house].tended=true;break;
    case 'seal':Object.assign(run.h[t.house],{state:'sealed',tended:false,nights:0});break;
    case 'bury':{
      Object.assign(run.h[t.house],{state:'empty',n:0});
      // one grief card goes: from the hand first (so she sees it go), then the discards, then the draw pile
      for(const pile of [run.hand,run.discard,run.draw]){
        const g=pile.findIndex((c,j)=>c.kind==='grief'&&!(pile===run.hand&&j===slot));
        if(g>=0){const [gone]=pile.splice(g,1);run.griefRemoved++;ev.grief=gone.id;break}
      }
      break;
    }
    case 'move':{
      const a=run.h[t.from],b=run.h[t.to];
      Object.assign(b,{n:a.n,state:'well',tended:false,nights:0});
      Object.assign(a,{n:0,state:'empty',tended:false,nights:0});
      break;
    }
  }
  const at=run.hand.indexOf(card);
  run.hand.splice(at,1);
  run.discard.push(card);
  return ev;
}

/* Alive: people in well, sick and sealed houses. The score when the net opens. */
export const alive=run=>run.h.reduce((s,p)=>s+(p.state==='well'||p.state==='sick'||p.state==='sealed'?p.n:0),0);

/* End the day: the spread along the arrows, deaths, recoveries, grief. Returns the events in order:
   {type:'spread', from, to, road, dead}, {type:'death', i, sealed}, {type:'recover', i}, {type:'emptied', i}.
   Sets run.over to 'net' after the last day's dusk, or 'silent' when no one is left. */
export function dusk(run){
  const C=run.C,ev=[];
  const arr=arrows(run);
  const caught=new Set();
  for(const a of arr){ev.push({type:'spread',...a});caught.add(a.to)}
  // deaths and recoveries, in the houses that were sick or sealed before tonight's spread
  run.h.forEach((p,i)=>{
    if(p.state==='sick'){
      if(p.tended){
        p.nights++;
        if(p.nights>=C.recoverNights){Object.assign(p,{state:'well',nights:0});ev.push({type:'recover',i})}
        return;
      }
      const d=Math.min(p.n,C.deathsPerNight);
      for(let j=0;j<d;j++)ev.push({type:'death',i,sealed:false});
      p.n-=d;
      if(p.n===0){p.state='dead';ev.push({type:'emptied',i})}
    }else if(p.state==='sealed'&&p.n>0){
      const d=Math.min(p.n,C.deathsPerNight);
      for(let j=0;j<d;j++)ev.push({type:'death',i,sealed:true});
      p.n-=d;
    }
  });
  for(const i of caught){const p=run.h[i];if(p.state==='well'&&p.n>0)Object.assign(p,{state:'sick',nights:0})}
  // grief: one card (C.griefPerDeath) for each death, shuffled into the draw pile
  const deaths=ev.filter(e=>e.type==='death').length;
  run.deaths+=deaths;
  for(let j=0;j<deaths*C.griefPerDeath;j++){
    run.draw.splice(Math.floor(run.R()*(run.draw.length+1)),0,{id:run.nextId++,kind:'grief'});
    run.griefAdded++;
  }
  for(const p of run.h)p.tended=false;
  run.discard.push(...run.hand.splice(0));
  if(alive(run)===0)run.over='silent';
  else if(run.day>=C.days)run.over='net';
  else run.day++;
  return ev;
}

/* Dawn: draw the hand, shuffling the discards back in when the draw pile runs out. A hand with no card but grief is Broken. */
export function dawn(run){
  if(run.over)return run.over;
  while(run.hand.length<run.C.hand){
    if(!run.draw.length){
      if(!run.discard.length)break;
      run.draw=shuffle(run.discard.splice(0),run.R);
    }
    run.hand.push(run.draw.pop());
  }
  if(!run.hand.some(c=>c.kind!=='grief'))run.over='broken';
  return run.over;
}

/* Every card the run holds: draw pile, hand and discards. */
export const allCards=run=>[...run.draw,...run.hand,...run.discard];
