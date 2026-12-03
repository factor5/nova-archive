/* Slippage village logic: pure functions, no drawing and no KAPLAY. Used by game.js and by the logic tests (GM-87, GM-88).
   The village is a fixed set of houses in world units (README.md 4.2 and 4.7: the village fits a 360 x 360 square), each with the
   list of houses next door. The plague starts in one house and only ever passes to a house next door (README.md 4.3).
   A villager is 'well', 'sick' (fever 0..1, 1 is the peak) or 'lost'. Lost is for good. A broken fever leaves the villager well,
   and a well villager can catch it again from next door (first guess, README.md 6), except at the house where she stands. */

/* x, y: the house's centre; kind: drawing only; n: the houses next door (kept symmetric). The historian starts on the green. */
export const HOUSES=[
  {x:180,y:96, kind:'church', n:[1,2,4]},
  {x:72, y:112,kind:'cottage',n:[0,3]},
  {x:288,y:112,kind:'cottage',n:[0,5]},
  {x:62, y:204,kind:'cottage',n:[1,4,6]},
  {x:176,y:196,kind:'cottage',n:[0,3,5,7]},
  {x:292,y:204,kind:'cottage',n:[2,4,8]},
  {x:92, y:300,kind:'manor',  n:[3,7]},
  {x:200,y:304,kind:'cottage',n:[4,6,8]},
  {x:304,y:296,kind:'cottage',n:[5,7]}
];
export const GREEN={x:150,y:254};
/* Where the traveller who brought it may be staying: not next to the green, so the first walk takes a moment. */
const TRAVELLER=[0,1,2,5,8];

export function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}

/* A new village for this seed: everyone well except the traveller's house. */
export function makeVillage(seed,C){
  const R=rng(seed);
  const h=HOUSES.map(()=>({state:'well',fever:0,peakT:0,spreadT:0}));
  const first=TRAVELLER[Math.floor(R()*TRAVELLER.length)];
  Object.assign(h[first],{state:'sick',fever:C.travellerFever});
  return {h,first,R};
}

/* One step of dt seconds; `at` is the house she is standing at (-1 while walking). Returns what happened, in order:
   {type:'break', i}, {type:'spread', from, to}, {type:'lost', i}, {type:'peak', i}. */
export function stepVillage(v,dt,at,C){
  const ev=[],catches=[];
  v.h.forEach((p,i)=>{
    if(p.state!=='sick')return;
    if(i===at){
      p.fever-=C.tend*dt;p.peakT=0;p.spreadT=0;
      if(p.fever<=0){Object.assign(p,{state:'well',fever:0});ev.push({type:'break',i})}
      return;
    }
    const was=p.fever;
    p.fever=Math.min(1,p.fever+C.rise*dt);
    if(p.fever<1)return;
    if(was<1)ev.push({type:'peak',i});
    p.peakT+=dt;p.spreadT+=dt;
    if(p.spreadT>=C.spreadAfter){
      p.spreadT-=C.spreadAfter;
      const can=HOUSES[i].n.filter(j=>j!==at&&v.h[j].state==='well'&&!catches.some(c=>c.to===j));   // not where she stands
      if(can.length)catches.push({from:i,to:can[Math.floor(v.R()*can.length)]});
    }
    if(p.peakT>=C.lostAfter){Object.assign(p,{state:'lost',fever:0});ev.push({type:'lost',i})}
  });
  for(const c of catches){
    const p=v.h[c.to];
    if(p.state!=='well')continue;
    Object.assign(p,{state:'sick',fever:C.caught,peakT:0,spreadT:0});
    ev.push({type:'spread',...c});
  }
  return ev;
}

/* Villagers still alive (well or sick): the score when the rescue window opens. */
export const alive=v=>v.h.filter(p=>p.state!=='lost').length;
