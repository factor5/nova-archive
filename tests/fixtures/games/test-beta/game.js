/* The beta test game for the shell scenarios (tests/fixtures/games/README.md): never shipped. A line of text, a tap adds a point
   (sound and vibration "point"), the key X ends the run. Implements the engine contract (games/engine/README.md); imports nothing.
   Two custom rows for GM-117 and GM-118: "pick" draws a button per choice plus "Not listed", which reports a value the game does
   not list (the row itself does not filter it, so the engine must); "broken" throws while drawing, so the engine offers it as a text row.
   The frame's hook for GM-122: fills the strip, marks the game screen "playing" while in play and "ended" when X ends the run (it
   never removes "ended": the engine clears the marks for the next run).
   Shared sounds for GM-167: its own for Start, named after the run's "pick"; one for the pause that throws; none for the rest. */
export const rows = {
  pick(el, {value, choices, choose}) {
    let cur = value;
    const draw = () => {
      el.innerHTML = '';
      [...choices, ['zz', 'Not listed']].forEach(([v, label], i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'tpick'; b.textContent = label; b.setAttribute('aria-pressed', String(v === cur));
        b.onclick = () => { cur = v; choose(v); draw(); el.children[i].focus(); };
        el.appendChild(b);
      });
    };
    draw();
    return () => { el.innerHTML = ''; };
  },
  broken() { throw new Error('test row that fails to draw'); },
};

/* The panels' look for GM-152: an element beside the panel, gone with it; it throws on How to play, which the engine must survive. */
export function panel(el,{kind}){
  if(kind==='howto')throw new Error('test panel look that fails');
  const mark=document.createElement('i');
  mark.className='tlook';mark.dataset.kind=kind;el.before(mark);
  return ()=>mark.remove();
}

export default function start(game,{Phaser,fit,canvas,frame,audio,settings,onScore,onGameOver}){
  let t=0,score=0,playing=false;
  class Main extends Phaser.Scene{
    create(){
      const cam=fit(this.cameras.main),refit=()=>fit(cam);
      this.add.text(180,180,'Tap to score',{fontSize:'24px',color:'#e6e6e6',resolution:Math.min(2,window.devicePixelRatio||1)}).setOrigin(0.5);
      this.scale.on('resize',refit);
      this.events.once('destroy',()=>this.scale.off('resize',refit));
    }
  }
  game.scene.add('test',Main,true);
  frame.strip.innerHTML='<span class="tstrip">Test strip</span>';
  const tap=()=>{
    if(!playing)return;
    onScore(++score);
    audio.play('point',()=>audio.tone({f:660,dur:0.08,gain:0.1,type:'triangle'}));
    audio.vibrate('point',20);
  };
  const key=e=>{if(playing&&(e.key==='x'||e.key==='X')){frame.set('ended',true);onGameOver(score,'Ended',{detail:'Three steps',steps:{done:[true,false,true],label:'2 of 3 steps'}})}};
  canvas.addEventListener('pointerdown',tap);
  canvas.addEventListener('keydown',key);
  return {
    update(dt){t+=dt},
    phase(p){playing=p==='play';frame.set('playing',playing)},
    state(){return {t,score,settings}},
    sharedSounds:{
      start(){
        const name='own-start-'+settings.pick;
        audio.play(name,()=>audio.tone({f:220,dur:0.2,gain:0.1,type:'triangle'}));
        audio.vibrate(name,30);
      },
      pause(){throw new Error('test sound that fails')},
    },
    destroy(){
      canvas.removeEventListener('pointerdown',tap);canvas.removeEventListener('keydown',key);
      if(game.scene.getScene('test'))game.scene.remove('test');
    },
  };
}
