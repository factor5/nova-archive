/* Test game on KAPLAY for the shell scenarios (tests/fixtures/games/README.md): never shipped. A line of text, a tap adds a point
   (sound and vibration "point"), the key X ends the run. Implements the engine contract (games/engine/README.md); imports nothing. */
export default function start(k,{canvas,audio,onScore,onGameOver}){
  let t=0,score=0,playing=false;
  const tap=()=>{
    if(!playing)return;
    onScore(++score);
    audio.play('point',()=>audio.tone({f:660,dur:0.08,gain:0.1,type:'triangle'}));
    audio.vibrate('point',20);
  };
  const key=e=>{if(playing&&(e.key==='x'||e.key==='X'))onGameOver(score,'Ended')};
  canvas.addEventListener('pointerdown',tap);
  canvas.addEventListener('keydown',key);
  return {
    update(dt){t+=dt},
    draw(){k.drawText({text:'Tap to score',pos:k.vec2(k.width()/2,k.height()/2),size:24,anchor:'center',color:k.rgb(230,230,230)})},
    phase(p){playing=p==='play'},
    state(){return {t,score}},
    destroy(){canvas.removeEventListener('pointerdown',tap);canvas.removeEventListener('keydown',key)},
  };
}
