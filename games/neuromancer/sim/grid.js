/* Icebreaker grid logic: pure functions, part of the simulation (repo check DI-19). Used by sim/index.js, the grid scene and the
   tests.
   A grid is n x n tiles. Each tile's lines are a bit mask of the sides it opens to: N=1, E=2, S=4, W=8.
   The entry point sits outside the left edge at row r0, the data core outside the right edge at row r1. Two
   cores: the second one sits there too, at row r2, and the line has to join
   both, so its path splits at a T; the tiles of the second way then follow those of the first.
   Every grid is built from a solution path first (README.md 4.3): the path tiles are straights and bends that join the entry
   to the core; black ICE is never on the path, and a locked tile on the path is locked the right way round, but for the `blocking`
   ones: those are locked the wrong way round, and never point at black ICE. A shard sits off the path, at the end of a short branch
   that can always be joined to it: the path tile where the branch leaves is a T. Linked tiles are two path tiles that turn together;
   the same number of turns puts both where they belong. One-way tiles let the line through in one direction only; those on the path point
   to the core once they stand right. A dark tile hides its lines until it opens; it never points at
   black ICE itself, though the line can run through it to an open tile that does. A crossing tile carries two lanes, left to right and top
   to bottom, that never join: it never turns or locks, and the path runs through it twice, once along each lane. A brittle tile can be turned TURNS times;
   then it is set, and stands as it is until it is freed. */
import {rng} from './rng.js';

export const N=1,E=2,S=4,W=8;
export const DIRS=[[N,-1,0],[E,0,1],[S,1,0],[W,0,-1]];   // bit, row step, column step
const OPP={1:4,2:8,4:1,8:2};
export const rot1=m=>((m<<1)|(m>>3))&15;                  // a quarter turn clockwise
export const rotN=(m,q)=>{for(let i=0;i<(q&3);i++)m=rot1(m);return m};

/* Each grid of a run has its own random stream, so grid g is the same for a seed whatever happens in play. */
export const gridSeed=(seed,g)=>(Math.imul((seed^0x9e3779b9)>>>0,0x85ebca6b)+Math.imul(g,0xc2b2ae35))>>>0;

const pick=(R,a)=>a[Math.floor(R()*a.length)];
function shuffle(R,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* A random self-avoiding walk from the left edge to the right edge (depth first, random order). Returns cell indexes. */
function walk(R,n,r0,r1){
  const seen=new Uint8Array(n*n),path=[];
  function go(r,c){
    seen[r*n+c]=1;path.push(r*n+c);
    if(c===n-1&&r===r1)return true;
    for(const [,dr,dc] of shuffle(R,DIRS.slice())){
      const rr=r+dr,cc=c+dc;
      if(rr>=0&&rr<n&&cc>=0&&cc<n&&!seen[rr*n+cc]&&go(rr,cc))return true;
    }
    path.pop();return false;
  }
  go(r0,0);return path;
}
/* A random walk like walk's that runs straight through cell x twice, once along each of its lanes; x is then in it twice. At most `most` long;
   null if none was found soon. */
function crossWalk(R,n,r0,r1,x,most){
  const seen=new Set(),path=[];let steps=0;
  function go(r,c,from){
    const i=r*n+c,key=i===x&&from&(N|S)?i+n*n:i;
    if(++steps>4000||seen.has(key)||path.length>=most)return false;
    seen.add(key);path.push(i);
    if(c===n-1&&r===r1&&seen.has(x)&&seen.has(x+n*n))return true;
    for(const [bit,dr,dc] of i===x?DIRS.filter(([bit])=>bit===OPP[from]):shuffle(R,DIRS.slice())){
      const rr=r+dr,cc=c+dc;
      if(rr>=0&&rr<n&&cc>=0&&cc<n&&go(rr,cc,OPP[bit]))return true;
    }
    path.pop();seen.delete(key);return false;
  }
  return go(r0,0,W)?path:null;
}
function dirTo(n,a,b){const d=b-a;return d===-n?N:d===1?E:d===n?S:W}

/* The tiles that are reached from the starts through free ones, each by its shortest way (breadth first): from, Map cell -> the cell before it; far, Map
   cell -> how many tiles from its start. */
function spread(n,starts,free){
  const from=new Map(),far=new Map(starts.map(i=>[i,0])),todo=[...starts];
  while(todo.length){
    const i=todo.shift();
    for(const [,j] of beside(n,i))if(free(j)&&!far.has(j)){far.set(j,far.get(i)+1);from.set(j,i);todo.push(j)}
  }
  return {from,far};
}
/* A second core for a path, APART rows or more from the first, and the shortest way to it: {r2, way: the path tile where it branches off, then the
   tiles off the path that lead on; only the first if the path runs past the core}. null if there is none. */
const APART=2;
function forkFor(R,n,r1,path){
  const on=new Set(path),{from,far}=spread(n,shuffle(R,path.slice()),i=>!on.has(i));
  const r2=shuffle(R,Array.from({length:n},(_,r)=>r)).find(r=>Math.abs(r-r1)>=APART&&far.has(r*n+n-1));
  if(r2===undefined)return null;
  const way=[r2*n+n-1];
  while(from.has(way[0]))way.unshift(from.get(way[0]));
  return {r2,way};
}
/* opts: {n, locked, blocking, black, shard, linked, oneWay, dark, crossing, brittle, twoCores, pathMax} -> {n, r0, r1, r2, path,
   cells:[{m, sol, path, lock, black, shard, link, out, outSol, dark, cross, left}]}
   blocking: how many of the locked tiles block the path, at most; shard: whether it has one; linked: how many pairs, at most; link: the
   number of the pair a tile belongs to, or 0; oneWay: how many one-way tiles, at most; out: the side the line may leave such a tile by, as it stands
   now, and outSol: once it stands right (0 for other tiles and off the path); dark, the option: how many dark tiles, at most; dark, of a cell: whether
   it is one still; crossing: 1 for a crossing tile on the path; cross: whether a cell is it; brittle: how many brittle tiles, at most; left: the turns such a tile has left,
   null for other tiles; twoCores: 1 for a second core, if there is no crossing; r2: its row, or null; the tiles that lead to it follow the others in path; sol: 0 off the path
   and its branch. */
export function makeGrid(seed,{n,locked=0,blocking=0,black=0,shard=false,linked=0,oneWay=0,dark=0,crossing=0,brittle=0,twoCores=0,pathMax=0.6}){
  const R=rng(seed),most=Math.ceil(n*n*pathMax);
  let r0=0,r1=0,path=[],crossAt=-1,fork=null;   // crossAt: the crossing tile, or -1; fork: the way to the second core
  for(let i=0;crossing&&crossAt<0&&i<60;i++){
    const at=()=>1+Math.floor(R()*(n-2)),cell=at()*n+at();   // never at the edge, where a lane would lead nowhere
    r0=Math.floor(R()*n);r1=Math.floor(R()*n);
    const way=crossWalk(R,n,r0,r1,cell,most);
    if(way){path=way;crossAt=cell}
  }
  for(let i=0;crossAt<0&&i<60;i++){   // keep the route from snaking over the whole grid
    r0=Math.floor(R()*n);r1=Math.floor(R()*n);path=walk(R,n,r0,r1);
    fork=twoCores?forkFor(R,n,r1,path):null;
    if(path.length+(fork?fork.way.length-1:0)<=most&&(fork||!twoCores))break;
  }
  const cells=Array.from({length:n*n},()=>({m:0,sol:0,path:false,lock:false,black:false,shard:false,link:0,out:0,outSol:0,dark:false,cross:false,left:null}));
  if(crossAt>=0)cells[crossAt].cross=true;
  /* Draw a way to a core into the tiles; first: the side it comes in by, or 0 if its first tile has one already. */
  const lay=(way,first)=>way.forEach((ix,i)=>{
    cells[ix].sol|=(i?dirTo(n,ix,way[i-1]):first)|(i===way.length-1?E:dirTo(n,ix,way[i+1]));   // a crossing gets both its lanes, and the tile where a fork leaves becomes a T
    cells[ix].path=true;
  });
  lay(path,W);
  if(fork){lay(fork.way,0);path.push(...fork.way.slice(1))}
  const off=shuffle(R,cells.map((c,i)=>i).filter(i=>!cells[i].path));
  for(const i of off){const x=R();cells[i].m=rotN(x<0.45?3:x<0.75?5:7,Math.floor(R()*4))}   // bend, straight or T, any way round
  for(const i of off.slice(0,black))Object.assign(cells[i],{black:true,m:0});
  const lockable=shuffle(R,cells.map((c,i)=>i).filter(i=>!cells[i].black&&!cells[i].cross));
  const g={n,r0,r1,r2:fork&&fork.r2,path,cells},wrong=blocking?blockers(R,g,Math.min(blocking,locked)):new Map();
  for(const i of [...wrong.keys(),...lockable.filter(i=>!wrong.has(i))].slice(0,locked)){cells[i].lock=true;if(cells[i].path)cells[i].m=wrong.get(i)??cells[i].sol}
  for(const i of path)if(!cells[i].lock)cells[i].m=rotN(cells[i].sol,1+Math.floor(R()*3));
  if(shard)addShard(R,g);
  // the scramble must not start solved, nor with a live line already touching black ICE
  for(let i=0;i<50;i++){
    const lv=live(g),bad=touching(g,lv),loose=[...lv].filter(j=>turnable(cells[j]));
    if(i>8&&loose.length&&(bad.length||solved(g,lv))){const j=loose[i%loose.length];cells[j].m=rot1(cells[j].m);continue}   // a tile that touches some whichever way it turns: cut the line before it
    if(bad.length){for(const j of bad){cells[j].lock=cells[j].path&&cells[j].lock;if(!cells[j].lock)cells[j].m=rot1(cells[j].m)}continue}
    if(solved(g,lv)){const j=path.find(j=>turnable(cells[j])&&lv.has(j))??loose[0];if(j===undefined)break;cells[j].m=rot1(cells[j].m);continue}
    break;
  }
  for(let k=1;k<=linked;k++)link(R,g,k);
  if(oneWay)addArrows(R,g,oneWay);
  if(dark)darken(R,g,dark);
  if(brittle)weaken(R,g,brittle);
  return g;
}

const twoEnded=m=>DIRS.filter(([bit])=>m&bit).length===2;   // a straight or a bend
const turnable=c=>!c.lock&&!c.cross,plain=c=>!c.lock&&!c.black&&!c.shard;   // plain: free to get a rule of its own
/* Whether a path or branch tile stands as it belongs: its lines, and its arrow if it has one. */
export const stands=c=>c.m===c.sol&&c.out===c.outSol;
/* Turn a tile a quarter turn clockwise, its arrow with it. */
export const turnCell=c=>{c.m=rot1(c.m);c.out=rot1(c.out)};

/* Take count of the free tiles, half of them or one more on the path and the rest off it, so that a rule's tiles do not give the path away: [on, off]. */
function halves(cells,free,count){
  const on=free.filter(i=>cells[i].path).slice(0,Math.ceil(count/2));
  return [on,free.filter(i=>!cells[i].path).slice(0,count-on.length)];
}
/* Make free straights and bends one-way, half of them or one more on the path, the others off it and its branch. No tile is turned for it,
   and an arrow only ever stops the line, so the grid still starts neither solved nor touching black ICE. */
function addArrows(R,g,count){
  const {n,path,cells}=g;
  const free=shuffle(R,cells.map((c,i)=>i).filter(i=>plain(cells[i])&&twoEnded(cells[i].m))).filter(i=>cells[i].path||!cells[i].sol);
  const [on,off]=halves(cells,free,count);
  for(const i of on){
    const c=cells[i],at=path.indexOf(i);
    c.outSol=at===path.length-1?E:dirTo(n,i,path[at+1]);
    c.out=rotN(c.outSol,pick(R,[0,1,2,3].filter(q=>rotN(c.sol,q)===c.m)));   // a straight may look right and point back
  }
  for(const i of off)cells[i].out=pick(R,DIRS.map(([bit])=>bit).filter(bit=>cells[i].m&bit));
}

/* Make free tiles dark, half of them or one more on the path, the others off it. Never the entry's tile, which the line is always beside, nor
   one that would open at once; nor one that points at black ICE. */
function darken(R,g,count){
  const {n,path,cells}=g,lv=live(g);
  const free=shuffle(R,cells.map((c,i)=>i).filter(i=>{const c=cells[i];return i!==path[0]&&plain(c)&&!pointsAtBlack(g,i,c.m)&&!inSight(n,i,lv)}));
  for(const i of halves(cells,free,count).flat())cells[i].dark=true;
}
const inSight=(n,i,lv)=>lv.has(i)||beside(n,i).some(([,j])=>lv.has(j));   // on the live line lv, or beside it
/* The dark tiles that the live line lv opens. */
export const openedBy=({n,cells},lv)=>cells.flatMap((c,i)=>c.dark&&inSight(n,i,lv)?[i]:[]);

/* The turns a brittle tile has: as many as put any tile right, whichever way round it starts, and no more. */
export const TURNS=3;
/* Make free tiles brittle, half of them or one more on the path, the others off it. Never the first or last tile of the path, which there is no way round. */
function weaken(R,g,count){
  const {path,cells}=g,ends=[path[0],path.at(-1)];
  const free=shuffle(R,cells.map((c,i)=>i).filter(i=>plain(cells[i])&&!ends.includes(i)));
  for(const i of halves(cells,free,count).flat())cells[i].left=TURNS;
}
/* Whether a brittle tile has used up its turns. */
export const isSet=c=>c.left===0;
/* Whether a tile takes a hold, which costs, and no turn. */
export const needsHold=c=>c.lock||isSet(c);

/* The cells that turn when this one does: itself and the one linked to it. */
export const turnsWith=({cells},i)=>cells[i].link?cells.flatMap((c,j)=>c.link===cells[i].link?[j]:[]):[i];

/* Link two path tiles as pair k, if there are two that fit, and turn both the same way from where they belong. Never the entry's tile, a
   locked one or one beside black ICE, where a turn made for the other tile could burn the line. A straight with another kind comes
   first: it looks right every second turn, while the other does not. */
function link(R,g,k){
  const {n,path,cells}=g,free=shuffle(R,path.slice(1).filter(i=>!cells[i].lock&&!cells[i].link&&!beside(n,i).some(([,j])=>cells[j].black)));
  const straight=i=>cells[i].sol===rotN(cells[i].sol,2),pairs=free.flatMap((a,x)=>free.slice(x+1).map(b=>[a,b])),mixed=([a,b])=>straight(a)!==straight(b);
  for(const pair of [...pairs.filter(mixed),...pairs.filter(p=>!mixed(p))]){
    const was=pair.map(i=>cells[i].m),turns=shuffle(R,mixed(pair)?[1,2]:straight(pair[0])?[1]:[1,2,3]);
    for(const q of turns){
      for(const i of pair)cells[i].m=rotN(cells[i].sol,q);
      const lv=live(g);
      if(!solved(g,lv)&&!touches(g,lv)){for(const i of pair)cells[i].link=k;return}
    }
    pair.forEach((i,x)=>{cells[i].m=was[x]});
  }
}

export const beside=(n,i)=>DIRS.flatMap(([bit,dr,dc])=>{const r=Math.floor(i/n)+dr,c=i%n+dc;return r>=0&&r<n&&c>=0&&c<n?[[bit,r*n+c]]:[]});   // [side, cell]
const pointsAtBlack=({n,cells},i,m)=>beside(n,i).some(([bit,j])=>m&bit&&cells[j].black);

/* The path tiles that are locked the wrong way round, 1 to most of them: Map cell -> how it stands. */
function blockers(R,g,most){
  const out=new Map(),want=1+Math.floor(R()*most);
  for(const i of shuffle(R,g.path.filter(i=>!g.cells[i].cross))){
    if(out.size>=want)break;
    const {sol}=g.cells[i],ways=[1,2,3].map(q=>rotN(sol,q)).filter(m=>m!==sol&&!pointsAtBlack(g,i,m));
    if(ways.length)out.set(i,pick(R,ways));
  }
  return out;
}

/* Put a shard off the path, BRANCH tiles from it if there is room (else one), every second time beside black ICE if it can be. The tiles
   to it are made to fit, then scrambled. A grid without room for one stays without. */
const BRANCH=[3,2];
function addShard(R,g){
  const {n,cells,path}=g,free=i=>!cells[i].path&&!cells[i].lock&&!cells[i].black,risk=R()<.5;
  const {from,far}=spread(n,shuffle(R,path.filter(i=>turnable(cells[i])&&twoEnded(cells[i].sol))),free);   // a T has no side left for a branch
  /* How the shard's own tile can stand at the end of its branch: pointing at no black ICE, nor at a locked tile, which could lead to some. */
  const ends=i=>{const back=dirTo(n,i,from.get(i));return [cells[i].m,3,5,7].flatMap(k=>[0,1,2,3].map(q=>rotN(k,q))).filter(m=>m&back&&beside(n,i).every(([bit,j])=>!(m&bit)||bit===back||!(cells[j].black||cells[j].lock)))};
  const all=shuffle(R,[...from.keys()].filter(i=>ends(i).length)),risky=all.filter(i=>beside(n,i).some(([,j])=>cells[j].black));
  const choose=list=>[...BRANCH,1].map(d=>list.find(i=>far.get(i)===d)).find(i=>i!==undefined);
  const cell=(risk?choose(risky):undefined)??choose(all);
  if(cell===undefined)return;
  const scramble=(i,sol)=>{cells[i].sol=sol;cells[i].m=rotN(sol,Math.floor(R()*4))};
  cells[cell].shard=true;scramble(cell,ends(cell)[0]);
  for(let i=cell,on;(on=from.get(i))!==undefined;i=on){
    const back=dirTo(n,on,i);
    if(cells[on].path)scramble(on,cells[on].sol|back);
    else scramble(on,back|dirTo(n,on,from.get(on)));
  }
}

/* Whether two tiles' lines meet where tile a opens to side `bit` and b lies there; and whether the line also passes from a into b: it leaves a one-way tile
   only by its `out` side, and never comes in by it. */
export const meets=(a,bit,b)=>!!(a.m&bit&&b.m&OPP[bit]);
export const passes=(a,bit,b)=>meets(a,bit,b)&&(!a.out||a.out===bit)&&b.out!==OPP[bit];
/* The sides a tile joins for a line that has come in by side `from`: all it opens to, or a crossing's one lane. */
export const sidesFrom=(c,from)=>c.cross?from|OPP[from]:c.m;
/* A key for the lane of cell i that the line runs along once it has come in by side `from`: the cell itself, or for a crossing's lane from
   top to bottom the cell + n * n. */
export const laneOf=({n,cells},i,from)=>cells[i].cross&&from&(N|S)?i+n*n:i;
/* The live network: every tile the line reaches from the entry point through matching lines on both sides, and never against an arrow. */
export function live(g){
  const {n,cells}=g,start=g.r0*n,out=new Set();
  if(cells[start].black||!(cells[start].m&W)||cells[start].out===W)return out;
  const todo=[[start,W]],seen=new Set([start]);out.add(start);
  while(todo.length){
    const [i,from]=todo.pop(),r=Math.floor(i/n),c=i%n,sides=sidesFrom(cells[i],from);
    for(const [bit,dr,dc] of DIRS){
      const rr=r+dr,cc=c+dc,j=rr*n+cc;
      if(!(sides&bit)||rr<0||rr>=n||cc<0||cc>=n||cells[j].black||!passes(cells[i],bit,cells[j]))continue;
      const lane=laneOf(g,j,OPP[bit]);
      if(seen.has(lane))continue;
      seen.add(lane);out.add(j);todo.push([j,OPP[bit]]);
    }
  }
  return out;
}
/* Live tiles with a line pointing into a black ICE cell. */
export function touching(g,lv){
  const {n,cells}=g,bad=[];
  for(const i of lv){
    const r=Math.floor(i/n),c=i%n;
    for(const [bit,dr,dc] of DIRS){const rr=r+dr,cc=c+dc;if((cells[i].m&bit)&&rr>=0&&rr<n&&cc>=0&&cc<n&&cells[rr*n+cc].black){bad.push(i);break}}
  }
  return bad;
}
export const touches=(g,lv)=>touching(g,lv).length>0;
/* The tiles beside a core: one, or two with a second core. */
export const coreCells=({n,r1,r2})=>(r2===null?[r1]:[r1,r2]).map(r=>r*n+n-1);
/* Solved: the tile beside every core is live and opens to it. */
export const solved=(g,lv)=>coreCells(g).every(i=>lv.has(i)&&!!(g.cells[i].m&E));

/* Where frost grows next: {cell, from}, a random tile that is neither locked, dark, a crossing, brittle nor black ICE, and a locked one beside it; null if there is none. */
export function frostPick({n,cells},random){
  const next=cells.flatMap((c,cell)=>{
    const from=c.lock||c.black||c.dark||c.cross||c.left!==null?[]:beside(n,cell).map(([,j])=>j).filter(j=>cells[j].lock);
    return from.length?[{cell,from:from[0]}]:[];
  });
  return next.length?pick(random,next):null;
}
