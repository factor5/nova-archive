/* Icebreaker grid logic: pure functions, no drawing and no KAPLAY. Used by game.js and by the logic tests (GM-36, GM-37).
   A grid is n x n tiles. Each tile's lines are a bit mask of the sides it opens to: N=1, E=2, S=4, W=8.
   The entry point sits outside the left edge at row r0, the data core outside the right edge at row r1.
   Every grid is built from a solution path first (README.md 4.3): the path tiles are straights and bends that join the entry
   to the core; black ICE is never on the path, and a locked tile on the path is locked the right way round. */
export const N=1,E=2,S=4,W=8;
export const DIRS=[[N,-1,0],[E,0,1],[S,1,0],[W,0,-1]];   // bit, row step, column step
const OPP={1:4,2:8,4:1,8:2};
export const rot1=m=>((m<<1)|(m>>3))&15;                  // a quarter turn clockwise
export const rotN=(m,q)=>{for(let i=0;i<(q&3);i++)m=rot1(m);return m};

export function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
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
function dirTo(n,a,b){const d=b-a;return d===-n?N:d===1?E:d===n?S:W}

/* opts: {n, locked, black, pathMax} -> {n, r0, r1, path, cells:[{m, sol, path, lock, black}]} */
export function makeGrid(seed,{n,locked=0,black=0,pathMax=0.6}){
  const R=rng(seed);
  let r0=0,r1=0,path=[];
  for(let i=0;i<60;i++){   // keep the route from snaking over the whole grid
    r0=Math.floor(R()*n);r1=Math.floor(R()*n);path=walk(R,n,r0,r1);
    if(path.length<=Math.ceil(n*n*pathMax))break;
  }
  const cells=Array.from({length:n*n},()=>({m:0,sol:0,path:false,lock:false,black:false}));
  path.forEach((ix,i)=>{
    const a=i===0?W:dirTo(n,ix,path[i-1]),b=i===path.length-1?E:dirTo(n,ix,path[i+1]);
    Object.assign(cells[ix],{sol:a|b,path:true});
  });
  const off=shuffle(R,cells.map((c,i)=>i).filter(i=>!cells[i].path));
  for(const i of off){const x=R();cells[i].m=rotN(x<0.45?3:x<0.75?5:7,Math.floor(R()*4))}   // bend, straight or T, any way round
  for(const i of off.slice(0,black))Object.assign(cells[i],{black:true,m:0});
  const lockable=shuffle(R,cells.map((c,i)=>i).filter(i=>!cells[i].black));
  for(const i of lockable.slice(0,locked)){cells[i].lock=true;if(cells[i].path)cells[i].m=cells[i].sol}
  for(const i of path)if(!cells[i].lock)cells[i].m=rotN(cells[i].sol,1+Math.floor(R()*3));
  const g={n,r0,r1,path,cells};
  // the scramble must not start solved, nor with a live line already touching black ICE
  for(let i=0;i<50;i++){
    const lv=live(g),bad=touching(g,lv);
    if(bad.length){for(const j of bad){cells[j].lock=cells[j].path&&cells[j].lock;if(!cells[j].lock)cells[j].m=rot1(cells[j].m)}continue}
    if(solved(g,lv)){const j=path.find(j=>!cells[j].lock);if(j===undefined)break;cells[j].m=rot1(cells[j].m);continue}
    break;
  }
  return g;
}

/* The live network: every tile joined to the entry point through matching lines on both sides. */
export function live(g){
  const {n,cells}=g,start=g.r0*n,out=new Set();
  if(cells[start].black||!(cells[start].m&W))return out;
  const todo=[start];out.add(start);
  while(todo.length){
    const i=todo.pop(),r=Math.floor(i/n),c=i%n;
    for(const [bit,dr,dc] of DIRS){
      const rr=r+dr,cc=c+dc,j=rr*n+cc;
      if(!(cells[i].m&bit)||rr<0||rr>=n||cc<0||cc>=n||out.has(j)||cells[j].black||!(cells[j].m&OPP[bit]))continue;
      out.add(j);todo.push(j);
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
/* Solved: the core's tile is live and opens to the core. */
export function solved(g,lv){const i=g.r1*g.n+g.n-1;return lv.has(i)&&!!(g.cells[i].m&E)}

/* Creeping ICE: a random tile that is not on the solution path, not locked and not black ICE; -1 if there is none. */
export function creepPick(g,R){
  const c=g.cells.map((x,i)=>i).filter(i=>!g.cells[i].path&&!g.cells[i].lock&&!g.cells[i].black);
  return c.length?pick(R,c):-1;
}
