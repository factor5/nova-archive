/* The released test game for the shell scenarios (tests/fixtures/games/README.md): never shipped. A line of text, a tap adds a point
   (sound and vibration "point"), the key X ends the run. Implements the engine contract (games/engine/README.md); imports nothing. */
export default function start(game,{Phaser,fit,canvas,audio,onScore,onGameOver}){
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
    phase(p){playing=p==='play'},
    state(){return {t,score}},
    destroy(){
      canvas.removeEventListener('pointerdown',tap);canvas.removeEventListener('keydown',key);
      if(game.scene.getScene('test'))game.scene.remove('test');
    },
  };
}
