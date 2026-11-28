/* Game engine: the full-screen layer around every game (top bar, frame, start, pause, game over, best score, auto-pause),
   the loop and the KAPLAY setup. The game draws in a canvas; everything else here is plain HTML so it stays accessible and testable.
   Knows nothing about the host app: the host passes the game's manifest (game.json) and a few callbacks.
   The contract for game packages is in games/engine/README.md. */
import kaplay,{_k} from './vendor/kaplay.mjs';
import {createAudio,uiSounds} from './audio.js';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Test hook (set by the test suite before the page loads): {seed, speed}. Never set in normal use. */
const TEST=(typeof window!=='undefined'&&window.__gameTest)||null;

/* Waits (briefly) for a stylesheet so the screen does not flash unstyled. */
function sheet(href,tag){
  const l=document.createElement('link');l.rel='stylesheet';l.href=href;l.dataset.gameCss=tag;
  return new Promise(res=>{l.onload=l.onerror=()=>res(l);setTimeout(()=>res(l),1500);document.head.appendChild(l)});
}
let shellCss=null;
/* Speaker icons for the sound button (inline SVG, inherits the button colour). */
const SPK='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>';
const ICON={on:SPK+'<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',off:SPK+'<path d="M17 9l5 6M22 9l-5 6"/></svg>'};
const pkg=(g,file)=>new URL('../'+g.slug+'/'+file,import.meta.url).href;   // games/<slug>/<file>, wherever the host page lives

/* g: the game's manifest (game.json).
   opts: {best, saveBest(n) -> isNewBest, back(), prefs: {sound, vibrate}, savePrefs(prefs)}. Returns {close()}.
   prefs are the player's settings for all games (default: both on); the host stores them. */
export async function open(g,opts){
  const mod=await import(pkg(g,'game.js'));
  const meta=g;
  const label=esc(g.scoreLabel||'Score');
  const root=document.createElement('div');
  root.id='gameRoot';root.className='game game-'+g.slug;
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',g.title);
  root.innerHTML=`<div class="gbar">
      <button type="button" class="gbtn" data-g="back" aria-label="Back to book">←<span class="gbl"> Book</span></button>
      <div class="gtitle">${esc(g.title)}</div>
      <div class="gscore" aria-live="off"><span>${label} <b id="gScore">0</b></span><span>Best <b id="gBest">${opts.best}</b></span></div>
      <button type="button" class="gbtn gicon" data-g="sound"></button>
      <button type="button" class="gbtn" data-g="pause" aria-label="Pause">❚❚</button>
    </div>
    <div class="gframe"><div class="gstage"><canvas id="gCanvas" tabindex="0" aria-label="${esc(g.title)} play area"></canvas><div class="gpanel" id="gPanel"></div></div>
      <i class="gc tl" aria-hidden="true"></i><i class="gc tr" aria-hidden="true"></i><i class="gc bl" aria-hidden="true"></i><i class="gc br" aria-hidden="true"></i></div>`;
  if(!shellCss||!shellCss.isConnected)shellCss=await sheet(new URL('./shell.css',import.meta.url).href,'engine');
  const css=meta.frame?await sheet(pkg(g,'frame.css'),g.slug):null;
  document.body.appendChild(root);
  document.documentElement.classList.add('game-open');
  const $=s=>root.querySelector(s);
  const canvas=$('#gCanvas'),panel=$('#gPanel');
  const k=kaplay({canvas,root:root.querySelector('.gstage'),global:false,debug:false,loadingScreen:false,burp:false,backgroundAudio:false,touchToMouse:false,
    maxFPS:60,pixelDensity:Math.min(2,window.devicePixelRatio||1),background:meta.background||'#000000',focus:false});
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prefs=Object.assign({sound:true,vibrate:true},opts.prefs||{});
  const audio=createAudio(prefs),ui=uiSounds(audio);
  let game=null,phase='start',score=0,bestNow=opts.best,closed=false,seedN=0,bestAtStart=0,bestCued=false,quietT=0;
  function savePrefs(){if(opts.savePrefs)opts.savePrefs({sound:audio.sound,vibrate:audio.vibration})}
  function soundBtn(){const b=$('[data-g=sound]');const on=audio.sound;b.innerHTML=on?ICON.on:ICON.off;
    b.setAttribute('aria-label',on?'Sound on, tap to mute':'Sound off, tap to turn on');b.setAttribute('aria-pressed',on?'false':'true');b.dataset.on=on?'1':'0'}
  function setSound(on){audio.setSound(on);if(on)audio.unlock();soundBtn();savePrefs();if(on)ui.click()}
  /* Audio runs while the game is visible and not paused; on pause it stops a moment later, after the pause sound. */
  function runAudio(){
    clearTimeout(quietT);
    if(document.hidden)audio.run(false);
    else if(phase==='paused')quietT=setTimeout(()=>{if(phase==='paused')audio.run(false)},350);
    else audio.run(true);
  }
  const vibBtn=()=>audio.canVibrate?`<button type="button" class="gbtn ghost gvib" data-g="vibrate" aria-pressed="${audio.vibration}">Vibration: ${audio.vibration?'on':'off'}</button>`:'';
  const seed=()=>TEST&&TEST.seed!=null?TEST.seed:(Math.random()*2**31)|0;

  function newGame(){
    if(game)game.destroy();
    score=0;$('#gScore').textContent='0';
    seedN=seed();bestAtStart=bestNow;bestCued=false;
    game=mod.default(k,{seed:seedN,canvas,reducedMotion,audio,
      onScore:n=>{score=n;$('#gScore').textContent=n;if(!bestCued&&bestAtStart>0&&n>bestAtStart){bestCued=true;ui.best()}},
      onGameOver:(n,reason)=>{score=n;over(reason)}});
  }
  function setPhase(p){
    phase=p;root.dataset.phase=p;root.dataset.score=score;
    runAudio();
    if(game&&game.phase)try{game.phase(p)}catch(e){}
    $('[data-g=pause]').hidden=p!=='play';
    panel.hidden=p==='play';
    if(p==='play')canvas.focus({preventScroll:true});
    else{const f=panel.querySelector('button');if(f)f.focus({preventScroll:true})}
  }
  const backBtn='<button type="button" class="gbtn ghost" data-g="back">Back to book</button>';
  function showStart(){
    panel.innerHTML=`<h2>${esc(g.title)}</h2>${meta.intro?`<p class="gintro">${esc(meta.intro)}</p>`:''}${(meta.help||[]).map(l=>`<p>${esc(l)}</p>`).join('')}
      <div class="gacts"><button type="button" class="gbtn big" data-g="go">Start</button>${vibBtn()}${backBtn}</div>`;
    setPhase('start');
  }
  function play(){setPhase('play')}
  function pause(){
    if(phase!=='play')return;
    ui.pause();
    panel.innerHTML=`<h2>Paused</h2><div class="gacts"><button type="button" class="gbtn big" data-g="resume">Resume</button><button type="button" class="gbtn" data-g="restart">Restart</button>${vibBtn()}${backBtn}</div>`;
    setPhase('paused');
  }
  function over(reason){
    const isNew=opts.saveBest(score);
    if(isNew){bestNow=score;$('#gBest').textContent=score;ui.newBest()}
    panel.innerHTML=`<h2>${esc(reason||'Game over')}</h2><p class="gbig">${label}: <b id="gFinal">${score}</b></p>
      <p>${isNew?'New best score!':'Best: '+bestNow}</p>${meta.tips&&meta.tips[reason]?`<p class="gtip">${esc(meta.tips[reason])}</p>`:''}
      <div class="gacts"><button type="button" class="gbtn big" data-g="again">Play again</button>${backBtn}</div>`;
    setPhase('over');
  }

  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-g]');if(!b)return;
    const a=b.dataset.g;
    if(a==='back'){ui.click();opts.back();return}
    if(a==='go'){ui.start();play()}
    else if(a==='resume'){ui.resume();play()}
    else if(a==='pause')pause();
    else if(a==='restart'||a==='again'){ui.start();newGame();play()}
    else if(a==='sound')setSound(!audio.sound);
    else if(a==='vibrate'){audio.setVibration(!audio.vibration);b.setAttribute('aria-pressed',audio.vibration);b.textContent='Vibration: '+(audio.vibration?'on':'off');
      savePrefs();ui.click();audio.vibrate('switch',30)}
  });
  // browsers start audio only after a tap or key press
  const unlock=()=>audio.unlock();
  root.addEventListener('pointerdown',unlock,true);root.addEventListener('keydown',unlock,true);
  const onKey=e=>{
    if(e.key==='Escape'||e.key==='p'||e.key==='P'){if(phase==='play'){pause();e.preventDefault()}else if(phase==='paused'&&e.key!=='Escape'){ui.resume();play()}}
    else if((e.key==='m'||e.key==='M')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){unlock();setSound(!audio.sound)}
  };
  const onHide=()=>{if(document.hidden)pause();runAudio()};
  const onBlur=()=>pause();
  document.addEventListener('keydown',onKey);
  document.addEventListener('visibilitychange',onHide);
  window.addEventListener('blur',onBlur);

  k.onUpdate(()=>{
    if(phase!=='play'||!game)return;
    let t=Math.min(k.dt(),0.1)*(TEST&&TEST.speed||1);
    while(t>1e-6&&phase==='play'){const s=Math.min(t,1/30);game.update(s);t-=s}
    root.dataset.score=score;
  });
  k.onDraw(()=>{if(game)game.draw()});
  if(TEST){
    window.__gameState=()=>game&&game.state?game.state():null;
    window.__gameAudio=()=>({log:audio.log(),state:audio.ctx?audio.ctx.state:'none',sound:audio.sound,vibration:audio.vibration});
  }

  soundBtn();newGame();showStart();

  return {close(){
    if(closed)return;closed=true;
    document.removeEventListener('keydown',onKey);
    document.removeEventListener('visibilitychange',onHide);
    window.removeEventListener('blur',onBlur);
    clearTimeout(quietT);
    try{if(game)game.destroy()}catch(e){}
    audio.close();
    try{k.quit()}catch(e){}
    _k.k=null;   // KAPLAY keeps its last instance in module state; clear it so the next Play starts clean (no re-init warning)
    root.remove();
    if(css)css.remove();
    document.documentElement.classList.remove('game-open');
    if(TEST){delete window.__gameState;delete window.__gameAudio}
  }};
}
