/* Game engine: the full-screen layer around every game (top bar, frame, start, pause, game over, best score, auto-pause),
   the loop and the renderer's setup. The game draws in a canvas; everything else here is plain HTML so it stays accessible and testable.
   Knows nothing about the host app: the host passes the game's manifest (game.json) and a few callbacks.
   The contract for game packages is in games/engine/README.md.
   A game's game.json names its renderer ("renderer": "phaser", the only one so far; RENDERERS below), loaded when the game opens. */
import {createAudio,uiSounds} from './audio.js';
import {LEVELS,levelName} from './difficulty.js';

/* The game screen's own data attributes (shell.js and shell.css read them): a game's frame.set cannot change them. */
const RESERVED=new Set(['phase','score','panel']);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Test hook (set by the test suite before the page loads): {seed, speed, game}. Never set in normal use. */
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
/* Canvas pixels per CSS pixel: the screen's, at most 2 to spare the battery (games/README.md 4.5). */
const dpr=()=>Math.min(2,window.devicePixelRatio||1);
const pkg=(g,file)=>new URL('../'+g.slug+'/'+file,import.meta.url).href;   // games/<slug>/<file>, wherever the host page lives

/* The settings a game offers: difficulty if its manifest has "difficulty": true, then its own "settings" (README.md, Settings).
   A setting marked "playtest": true is offered only while the host's playtest tools are on (opts.playtest); otherwise the game
   does not get it at all, so it plays as with that setting's default. */
function settingDefs(g,playtest){
  const defs=g.difficulty?[{id:'difficulty',label:'Difficulty',options:LEVELS,default:'normal'}]:[];
  for(const d of g.settings||[])if(d&&d.id&&d.id!=='difficulty'&&Array.isArray(d.options)&&d.options.length&&(!d.playtest||playtest))defs.push(d);
  return defs;
}
const defaultOf=d=>'default' in d?d.default:d.options[0][0];
const listed=(d,v)=>d.options.some(o=>o[0]===v);
/* Saved values of playtest settings while the playtest tools are off: the game does not get them, but the next save keeps
   them, so switching the tools back on finds the value (only listed choices of settings the game still declares). */
function heldPlaytest(g,playtest,saved){
  const out={};if(playtest||!saved||typeof saved!=='object')return out;
  for(const d of settingDefs(g,true))if(d.playtest&&listed(d,saved[d.id]))out[d.id]=saved[d.id];
  return out;
}
/* Saved values that the game still offers, defaults for the rest; difficulty is always there ('normal' if the game has none). */
function cleanSettings(defs,saved){
  const out={difficulty:'normal'};saved=saved&&typeof saved==='object'?saved:{};
  for(const d of defs)out[d.id]=listed(d,saved[d.id])?saved[d.id]:defaultOf(d);
  return out;
}

/* g: the game's manifest (game.json).
   opts: {best(difficulty, choice) -> n, saveBest(n, difficulty, choice) -> isNewBest, back(), deeper(steps), prefs: {sound, vibrate}, savePrefs(prefs), progress() -> object|null, saveProgress(progress) -> stored,
          settings, saveSettings(settings), playtest}. Returns {close(), stepBack()}.
   playtest: the host's playtest tools are on, so settings marked "playtest" are offered. A run that starts with any of them away
   from its default is a test run: it saves no best score and says so on the start and game-over screens.
   prefs are the player's sound and vibration for all games (default: both on); settings are this game's difficulty and options.
   The host stores both. Best scores are kept per difficulty, and per choice of the setting that the manifest's bestPer names. */
export async function open(g,opts){
  if(!Object.hasOwn(RENDERERS,g.renderer))throw new Error(`${g.slug}: unknown renderer "${g.renderer}"`);
  const renderer=RENDERERS[g.renderer];
  const [mod,lib]=await Promise.all([import(pkg(g,'game.js')),renderer.load()]);
  const meta=g;
  const label=esc(g.scoreLabel||'Score');
  const root=document.createElement('div');
  root.id='gameRoot';root.className='game game-'+g.slug;
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',g.title);
  root.innerHTML=`<div class="gbar">
      <button type="button" class="gbtn" data-g="back" aria-label="Back">←<span class="gbl"> Back</span></button>
      <div class="gtitle">${esc(g.title)}</div>
      <div class="gscore" aria-live="off"><span>${label} <b id="gScore">0</b></span><span>Best <b id="gBest">0</b></span></div>
      <button type="button" class="gbtn gicon" data-g="sound"></button>
      <button type="button" class="gbtn" data-g="pause" aria-label="Pause">❚❚</button>
    </div>
    <div class="gstrip" id="gStrip"></div>
    <div class="gframe"><div class="gstage"><canvas id="gCanvas" tabindex="0" aria-label="${esc(g.title)} play area"></canvas><div class="glayer" id="gLayer" hidden inert></div><div class="gpanel" id="gPanel"></div></div>
      <i class="gc tl" aria-hidden="true"></i><i class="gc tr" aria-hidden="true"></i><i class="gc bl" aria-hidden="true"></i><i class="gc br" aria-hidden="true"></i></div>`;
  if(!shellCss||!shellCss.isConnected)shellCss=await sheet(new URL('./shell.css',import.meta.url).href,'engine');
  const css=meta.frame?await sheet(pkg(g,'frame.css'),g.slug):null;
  document.body.appendChild(root);
  document.documentElement.classList.add('game-open');
  const $=s=>root.querySelector(s);
  const canvas=$('#gCanvas'),panel=$('#gPanel'),layer=$('#gLayer'),stage=$('.gstage'),strip=$('#gStrip');
  const view=renderer.view(lib,canvas,stage,meta);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prefs=Object.assign({sound:true,vibrate:true},opts.prefs||{});
  const audio=createAudio(prefs),ui=uiSounds(audio,()=>game&&game.sharedSounds);
  const defs=settingDefs(meta,!!opts.playtest);
  const held=heldPlaytest(meta,!!opts.playtest,opts.settings);   // kept at each save, never given to the game
  let cfg=cleanSettings(defs,opts.settings),runCfg=cfg;   // cfg: the chosen settings; runCfg: the ones the current run started with
  const bestChoice=()=>meta.bestPer?runCfg[meta.bestPer]:undefined;   // the run's choice that has a best score of its own
  const bestFor=d=>Math.max(0,Math.floor(+(typeof opts.best==='function'?opts.best(d,bestChoice()):opts.best)||0));
  let game=null,phase='start',score=0,bestNow=0,closed=false,seedN=0,bestAtStart=0,bestCued=false,quietT=0;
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
  const hardness=()=>meta.difficulty&&runCfg.difficulty!=='normal';   // say the difficulty only when it is not Normal
  const testRun=()=>defs.some(d=>d.playtest&&runCfg[d.id]!==defaultOf(d));   // playtest settings in use: no best score
  const TESTNOTE='Test run: the best score is not saved';
  const seed=()=>TEST&&TEST.seed!=null?TEST.seed:(Math.random()*2**31)|0;

  /* The frame's hook (README.md, The frame's strip and marks): strip is a row under the top bar that shows only while the game fills
     it; set(name, value) puts data-<name> on the game screen for frame.css. Each run starts with an empty strip and no marks. */
  const marks=new Set();let runN=0;
  const frameFor=n=>({strip,set(name,value){
    if(n!==runN)return;   // a finished run's late call
    name=String(name);
    if(!/^[a-z][a-z0-9-]*$/.test(name)||RESERVED.has(name)){console.warn(`frame.set: "${name}" is not a mark a game may set`);return}
    if(value==null||value===false){root.removeAttribute('data-'+name);marks.delete(name)}
    else{root.setAttribute('data-'+name,value===true?'':String(value));marks.add(name)}
  }});
  function clearFrame(){for(const m of marks)root.removeAttribute('data-'+m);marks.clear();strip.replaceChildren()}

  /* choice: what the player picked on the game's own menu (README.md, The game's menu), or null for a run that nobody picked. */
  function newGame(choice=null){
    if(game)game.destroy();
    clearFrame();runN++;
    score=0;$('#gScore').textContent='0';
    runCfg=Object.assign({},cfg);bestNow=bestFor(runCfg.difficulty);$('#gBest').textContent=bestNow;
    seedN=seed();bestAtStart=bestNow;bestCued=false;
    game=mod.default(view.ctx,{...view.extra,seed:seedN,canvas,layer,frame:frameFor(runN),reducedMotion,audio,settings:Object.assign({},runCfg),best:bestAtStart,
      progress:!testRun()&&opts.progress?opts.progress():null,saveProgress:p=>!testRun()&&!!opts.saveProgress&&opts.saveProgress(p),toStart:askLeave,choice,
      onScore:n=>{score=n;$('#gScore').textContent=n;if(!bestCued&&!testRun()&&bestAtStart>0&&n>bestAtStart){bestCued=true;ui.best()}},
      onGameOver:(n,reason,more)=>{score=n;over(reason,more||{})},test:TEST&&TEST.game||{}});
  }
  function setPhase(p){
    phase=p;root.dataset.phase=p;root.dataset.score=score;delete root.dataset.panel;
    runAudio();
    if(game&&game.phase)try{game.phase(p)}catch(e){}
    $('[data-g=pause]').hidden=p!=='play';
    panel.hidden=p==='play';
    layer.hidden=layer.inert=p!=='play';   // the game's HTML layer shows only in play, never over the engine's panel
    view.running(p==='play');
    if(p==='play')canvas.focus({preventScroll:true});
    else{const f=panel.querySelector('button');if(f)f.focus({preventScroll:true})}
  }
  /* The game's own look for the panels (README.md, The panels' look): its panel(el, {kind, first, reason, isNew, reducedMotion}) runs after
     each panel is drawn; what it returns runs before the next one is, when play starts and when the game closes. */
  let undoLook=null;
  function undress(){
    const undo=undoLook;undoLook=null;
    if(undo)try{undo()}catch(e){console.warn('panel cleanup:',e)}
  }
  function dress(kind,first,more){
    undress();
    if(typeof mod.panel!=='function')return;
    try{const undo=mod.panel(panel,{kind,first,reducedMotion,...more});if(typeof undo==='function')undoLook=undo}
    catch(e){console.warn(`The game's panel look failed on "${kind}":`,e)}
  }
  const leaveBtn='<button type="button" class="gbtn ghost" data-g="back">Leave the game</button>';
  const startBtn='<button type="button" class="gbtn ghost" data-g="start">Start screen</button>';
  const setBtn='<button type="button" class="gbtn ghost" data-g="settings">Settings</button>';
  /* How to play (README.md): only for a game with later notes ("helpMore"), so the others keep their start and pause screens. */
  const lines=l=>(l||[]).map(t=>`<p>${esc(t)}</p>`).join('');
  const howBtn=(meta.helpMore||[]).length?'<button type="button" class="gbtn ghost" data-g="howto">How to play</button>':'';
  const runNotes=()=>`${hardness()?`<p class="gdiff">Difficulty: ${levelName(runCfg.difficulty)}</p>`:''}${testRun()?`<p class="gdiff gtest">${TESTNOTE}</p>`:''}`;
  function showStart(first=true){
    trail=[];
    if(game.menu){showMenu(first);return}
    panel.innerHTML=`<h2>${esc(g.title)}</h2>${meta.intro?`<p class="gintro">${esc(meta.intro)}</p>`:''}${lines(meta.help)}
      ${runNotes()}
      <div class="gacts"><button type="button" class="gbtn big" data-g="go">Start</button>${howBtn}${setBtn}${leaveBtn}</div>`;
    setPhase('start');dress('start',first);
  }
  /* The game's menu (README.md, The game's menu): the start screen offers what the game's menu.start() lists, and an item may open a
     screen of its own. trail: the screens opened from the start screen, the last one on top; shown: the one on the panel. */
  let trail=[],shown=null;
  const item=({label,note},i)=>`<button type="button" class="gbtn ${i?'ghost':'big'}" data-g="item" data-i="${i}">${note?`<b>${esc(label)}</b><span class="gwhat">${esc(note)}</span>`:esc(label)}</button>`;
  function showMenu(first=true){
    shown=trail.at(-1)||game.menu.start();
    panel.innerHTML=`<h2>${esc(shown.title||g.title)}</h2>${(shown.text||[]).map(t=>`<p class="gintro">${esc(t)}</p>`).join('')}
      ${runNotes()}${shown.note?`<p>${esc(shown.note)}</p>`:''}
      <div class="gacts gmenu">${shown.items.map(item).join('')}${trail.length?'<button type="button" class="gbtn ghost" data-g="done">Back</button>'
        :howBtn+setBtn+leaveBtn}</div>`;
    setPhase('start');if(trail.length)root.dataset.panel='menu';
    dress(trail.length?'menu':'start',first);deeper();
  }
  function pickItem(i){
    const {screen,choice}=shown.items[i];
    if(screen){ui.click();trail.push(screen);showMenu()}
    else{newGame(choice);ui.start();play()}
  }
  /* The run as it is, for the pause and game-over screens and the question before it is left (README.md, The game's menu, now). */
  const runNow=()=>game.menu?game.menu.now():{again:{label:'Restart',choice:null},
    loses:testRun()?'Your run will end.':'Your run will end, and its score will not count.'};
  function toStart(){newGame();showStart()}
  /* Leaving a run that is not saved up to now asks first. */
  function askLeave(){
    const loses=phase!=='over'&&runNow().loses;
    if(!loses){toStart();return}
    if(phase==='play')showPause();   // a button in the game's own HTML: "No" leads to the pause
    panel.innerHTML=`<h2>Go to the start screen?</h2><p>${esc(loses)}</p>
      <div class="gacts"><button type="button" class="gbtn big" data-g="done">No, stay here</button><button type="button" class="gbtn ghost" data-g="leave">Go to the start screen</button></div>`;
    root.dataset.panel='ask';dress('menu',true);
    panel.querySelector('button').focus({preventScroll:true});
  }
  /* One step back, for the arrow in the top bar and the device's own back button. On the question above it
     goes on to the start screen, so pressing back again and again always leads out of the game. */
  function stepBack(){
    const at=root.dataset.panel;
    if(at==='ask'){ui.click();toStart()}
    else if(at)panelDone();
    else if(phase==='play')pause();
    else if(phase==='start'){ui.click();opts.back()}
    else{ui.click();askLeave()}
  }
  /* Tells the host how many steps back there are from here to the start screen; the host makes the device's back button take them. */
  function deeper(){
    if(!opts.deeper)return;
    const at=root.dataset.panel;
    opts.deeper({start:0,over:1,paused:2,play:3}[phase]+(at==='menu'?trail.length:at==='settings'||at==='howto'?1:0));
  }
  function play(){undress();setPhase('play');deeper()}
  function pause(){
    if(phase!=='play')return;
    ui.pause();showPause();
  }
  const changed=()=>defs.some(d=>cfg[d.id]!==runCfg[d.id]);
  function showPause(first=true){
    const {where,again}=runNow();
    panel.innerHTML=`<h2>Paused</h2>${where?`<p>${esc(where)}</p>`:''}${changed()?`<p class="gnote">The new settings start with the next run. Tap “${esc(again.label)}” to use them now.</p>`:''}
      <div class="gacts"><button type="button" class="gbtn big" data-g="resume">Resume</button><button type="button" class="gbtn${game.menu?' ghost':''}" data-g="restart">${esc(again.label)}</button>${howBtn}${setBtn}${startBtn}</div>`;
    if(game.menu)panel.querySelector('.gacts').classList.add('gmenu');
    setPhase('paused');dress('paused',first);
  }
  /* Settings panel, from the start, pause or game-over screen; the phase stays as it was (README.md, Settings). Two panes: the
     shared settings (Sound, Vibration, Difficulty), then the game's own; shell.css places them. A text row is the engine's buttons
     (aria-pressed); a custom row ("row": "custom") is drawn and controlled by the game's rows[id], its label above it
     if it asks ("labelAbove": true). Every row carries the label of its
     current choice in data-choice. */
  let setFrom='start';
  const choiceLabel=(options,cur)=>{const o=options.find(o=>o[0]===cur);return o?String(o[1]):''};
  const rowShell=(cls,name,options,cur,more,inner)=>
    `<div class="${cls}" role="group" aria-label="${esc(name)}" data-choice="${esc(choiceLabel(options,cur))}"${more}><span class="gsetl">${esc(name)}</span>${inner}</div>`;
  function row(id,name,options,cur){
    return rowShell('gset',name,options,cur,'',`<span class="gseg">${options.map(([v,l])=>
      `<button type="button" class="gbtn${v===cur?'':' ghost'}" data-g="set" data-k="${esc(id)}" data-v="${esc(JSON.stringify(v))}" aria-pressed="${v===cur}">${esc(l)}</button>`).join('')}</span>`);
  }
  /* After a choice on a text row (or the sound button, or M), only that row changes: the panel is not drawn again, so custom rows
     live on and focus stays on the tapped button. */
  function refreshRow(key){
    const v=key==='sound'?audio.sound:key==='vibrate'?audio.vibration:cfg[key];
    const btns=panel.querySelectorAll(`[data-g=set][data-k="${CSS.escape(key)}"]`);if(!btns.length)return;
    for(const b of btns){const on=b.dataset.v===JSON.stringify(v);b.classList.toggle('ghost',!on);b.setAttribute('aria-pressed',String(on));
      if(on)b.closest('.gset').dataset.choice=b.textContent}
  }
  const ONOFF=[[true,'On'],[false,'Off']];
  const isShared=d=>d.id==='difficulty';   // Difficulty is the one shared setting in defs (Sound and Vibration are the engine's own); the rest are the game's
  const customFn=d=>d.row==='custom'&&mod.rows&&typeof mod.rows[d.id]==='function'?mod.rows[d.id]:null;
  for(const d of defs)if(d.row==='custom'&&!customFn(d))console.warn(`Settings row "${d.id}" is marked custom but game.js has no rows.${d.id}; shown as a text row`);
  /* Custom rows live while the panel is open: when it closes, each one's cleanup runs and its element goes. */
  let rowsOpen=[];
  function closeRows(){
    for(const r of rowsOpen){r.live=false;try{if(typeof r.cleanup==='function')r.cleanup()}catch(e){console.warn(`Settings row "${r.d.id}":`,e)}}
    rowsOpen=[];
  }
  function customRow(d){
    return rowShell(`gset gcustom${d.labelAbove?' gabove':''}`,d.label||d.id,d.options,cfg[d.id],` data-custom="${esc(d.id)}"`,'<div class="gcrow"></div>');
  }
  /* Calls rows[id](el, {value, choices, choose}) for each custom row; one that throws is drawn as a text row instead. choose(v) saves
     a listed choice at once and ignores anything else; it does not redraw the row, so focus stays where the row put it. */
  function drawCustomRows(){
    for(const d of defs.filter(customFn)){
      const box=panel.querySelector(`[data-custom="${CSS.escape(d.id)}"]`);if(!box)continue;
      const r={d,live:true,cleanup:null};
      const choose=v=>{
        if(!r.live||!listed(d,v))return;
        setOne(d.id,v);box.dataset.choice=choiceLabel(d.options,v);
      };
      try{r.cleanup=customFn(d)(box.querySelector('.gcrow'),{value:cfg[d.id],choices:d.options.map(o=>[o[0],o[1]]),choose});rowsOpen.push(r)}
      catch(e){r.live=false;console.warn(`Settings row "${d.id}" failed to draw; shown as a text row:`,e);box.outerHTML=row(d.id,d.label||d.id,d.options,cfg[d.id])}
    }
  }
  function showSettings(){
    closeRows();
    const gameDefs=defs.filter(d=>!isShared(d)),defRow=d=>customFn(d)?customRow(d):row(d.id,d.label||d.id,d.options,cfg[d.id]);
    panel.innerHTML=`<h2>Settings</h2><div class="gsets"><div class="gpane gshared">${row('sound','Sound',ONOFF,audio.sound)}${audio.canVibrate?row('vibrate','Vibration',ONOFF,audio.vibration):''}${defs.filter(isShared).map(defRow).join('')}</div>${
      gameDefs.length?`<div class="gpane ggame">${gameDefs.map(defRow).join('')}</div>`:''}</div>
      <div class="gacts"><button type="button" class="gbtn big" data-g="done">Done</button></div>`;
    root.dataset.panel='settings';
    drawCustomRows();dress('settings',true);deeper();
    const f=panel.querySelector('button');if(f)f.focus({preventScroll:true});
  }
  function setOne(key,v){
    if(key==='sound'){if(v!==audio.sound)setSound(v);return}
    if(key==='vibrate'){if(v!==audio.vibration){audio.setVibration(v);savePrefs()}ui.click();if(v)audio.vibrate('switch',30);return}
    if(!defs.some(d=>d.id===key))return;
    cfg[key]=v;if(opts.saveSettings)opts.saveSettings(Object.assign({},held,cfg));ui.click();
  }
  /* Done or Escape: back to the screen that opened Settings, focus on its Settings button. From the start screen a change starts a
     fresh run (the screen names its difficulty); from the game-over screen Play again starts one; from the pause screen the run goes on. */
  function settingsDone(){
    closeRows();
    if(setFrom==='paused')showPause(false);
    else if(setFrom==='over')showOver(false);
    else{if(changed())newGame();showStart(false)}
    const b=panel.querySelector('[data-g=settings]');if(b)b.focus({preventScroll:true});
  }
  /* How to play, from the start or pause screen: every note, those on the start screen first; the phase stays as it was. Done or
     Escape goes back to that screen, scrolled as it was, focus on its How to play button. */
  let howScroll=0;
  function showHowto(){
    howScroll=panel.scrollTop;
    panel.innerHTML=`<h2>How to play</h2>${lines(meta.help)}${lines(meta.helpMore)}
      <div class="gacts"><button type="button" class="gbtn big" data-g="done">Done</button></div>`;
    root.dataset.panel='howto';panel.scrollTop=0;dress('howto',true);deeper();
    panel.querySelector('button').focus({preventScroll:true});
  }
  function howtoDone(){
    if(phase==='paused')showPause(false);else showStart(false);
    panel.scrollTop=howScroll;
    panel.querySelector('[data-g=howto]').focus({preventScroll:true});
  }
  const panelDone=()=>{
    const at=root.dataset.panel;
    ui.click();
    if(at==='howto')howtoDone();
    else if(at==='menu'){trail.pop();showMenu(false)}
    else if(at==='ask'){showPause(false);deeper();panel.querySelector('[data-g=start]').focus({preventScroll:true})}   // back has used up a step on its way to the question
    else settingsDone();
  };
  let ended=null;   // the last run's game-over screen: {reason, detail, steps, test, isNew}, drawn again when Settings closes
  function over(reason,{detail,steps}){
    const test=testRun(),isNew=!test&&opts.saveBest(score,runCfg.difficulty,bestChoice());
    if(isNew){bestNow=score;$('#gBest').textContent=score;ui.newBest()}
    ended={reason,detail,steps,test,isNew};showOver();
  }
  /* A run's record (README.md, The run's record): one mark per step, filled for each one done; the label says it in words. */
  const stepsRow=({done,label})=>`<div class="gsteps" role="img" aria-label="${esc(label)}">${done.map(on=>`<i class="gstep"${on?' data-on':''}></i>`).join('')}</div>`;
  function showOver(first=true){
    const {reason,detail,steps,test,isNew}=ended;
    const per=meta.bestPer&&defs.find(d=>d.id===meta.bestPer),of=[...(per?[per.options.find(([v])=>v===bestChoice())[1]]:[]),...(hardness()?[levelName(runCfg.difficulty)]:[])];
    const bl=esc(of.length?`Best (${of.join(', ')})`:'Best');
    const again=game.menu?runNow().again:{label:'Play again'};   // a game with a menu may have nothing to play again: then the start screen comes first
    const line=detail?`<p class="gdetail">${esc(detail)}</p>`:'';
    const best=test?`<p><span class="gtest">${TESTNOTE}</span></p>`:`<p class="gbest"${isNew?' data-new':''}>${isNew?'New best score!':bl+': '+bestNow}</p>`;
    panel.innerHTML=`<h2>${esc(reason||'Game over')}</h2><p class="gbig">${label}: <b id="gFinal">${score}</b></p>${steps?best+stepsRow(steps)+line:line+best}${meta.tips&&meta.tips[reason]?`<p class="gtip">${esc(meta.tips[reason])}</p>`:''}
      <div class="gacts">${again?`<button type="button" class="gbtn big" data-g="again">${esc(again.label)}</button>`:startBtn.replace('ghost','big')}${setBtn}${again?startBtn:''}</div>`;
    setPhase('over');dress('over',first,{reason:reason||'',isNew});
  }

  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-g]');if(!b)return;
    const a=b.dataset.g;
    if(a==='back'){stepBack();return}
    if(a==='go'){ui.start();play()}
    else if(a==='resume'){ui.resume();play()}
    else if(a==='pause')pause();
    else if(a==='item')pickItem(+b.dataset.i);
    else if(a==='start'){ui.click();askLeave()}
    else if(a==='leave'){ui.click();toStart()}
    else if(a==='restart'||a==='again'){newGame(runNow().again.choice);ui.start();play()}   // the new run's Start sound, not the last one's
    else if(a==='sound'){setSound(!audio.sound);refreshRow('sound')}
    else if(a==='settings'){ui.click();setFrom=phase;showSettings()}
    else if(a==='howto'){ui.click();showHowto()}
    else if(a==='done')panelDone()
    else if(a==='set'){let v;try{v=JSON.parse(b.dataset.v)}catch(x){return}setOne(b.dataset.k,v);refreshRow(b.dataset.k)}
  });
  // browsers start audio only after a tap or key press
  const unlock=()=>audio.unlock();
  root.addEventListener('pointerdown',unlock,true);root.addEventListener('keydown',unlock,true);
  const onKey=e=>{
    if(e.key==='Escape'||e.key==='p'||e.key==='P'){if(phase==='play'){pause();e.preventDefault()}else if(phase==='paused'&&e.key!=='Escape'&&!root.dataset.panel){ui.resume();play()}}
    else if((e.key==='m'||e.key==='M')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){unlock();setSound(!audio.sound);refreshRow('sound')}
  };
  /* Escape closes Settings, How to play, the menu's own screens and the question before a run is left, read in the capture phase so a custom row cannot keep it (README.md, Settings). */
  const onEsc=e=>{if(e.key==='Escape'&&root.dataset.panel){panelDone();e.preventDefault();e.stopPropagation()}};
  const onHide=()=>{if(document.hidden)pause();runAudio()};
  const onBlur=()=>pause();
  document.addEventListener('keydown',onEsc,true);
  document.addEventListener('keydown',onKey);
  document.addEventListener('visibilitychange',onHide);
  window.addEventListener('blur',onBlur);

  view.loop(dt=>{
    if(phase!=='play'||!game||!game.update)return;
    let t=Math.min(dt,0.1)*(TEST&&TEST.speed||1);
    while(t>1e-6&&phase==='play'){const s=Math.min(t,1/30);game.update(s);t-=s}
    root.dataset.score=score;
  },()=>{if(game&&game.draw)game.draw()});
  if(TEST){
    window.__gameState=()=>game&&game.state?game.state():null;
    window.__gameAudio=()=>({log:audio.log(),state:audio.ctx?audio.ctx.state:'none',sound:audio.sound,vibration:audio.vibration});
  }

  soundBtn();newGame();showStart();

  return {stepBack,close(){
    if(closed)return;closed=true;
    document.removeEventListener('keydown',onEsc,true);
    document.removeEventListener('keydown',onKey);
    document.removeEventListener('visibilitychange',onHide);
    window.removeEventListener('blur',onBlur);
    clearTimeout(quietT);
    closeRows();undress();
    try{if(game)game.destroy()}catch(e){}
    audio.close();
    view.close();
    root.remove();
    if(css)css.remove();
    document.documentElement.classList.remove('game-open');
    if(TEST){delete window.__gameState;delete window.__gameAudio}
  }};
}

/* The renderer behind the canvas. Each view gives the game its first argument (ctx) and extra start options, runs the engine's
   loop (step(dt) while there is time to spend, draw() every frame), pauses the game's own clocks outside play, and closes. */
const RENDERERS={
  phaser:{load:()=>import('./vendor/phaser-4.3.0.mjs'),view:phaserView},
};

/* One Phaser.Game per open game screen, on the engine's canvas (games/engine/README.md, Phaser). The game adds its scenes to it;
   Play again keeps the instance (recreating it leaks WebGL contexts) and the game restarts its scenes. Phaser draws no sound
   (noAudio: the engine's audio service keeps all sound) and reads no keys (touch only; the engine owns Escape, P and M). */
function phaserView(Phaser,canvas,stage,meta){
  const speed=TEST&&TEST.speed||1;
  const size=()=>[Math.max(1,Math.round(stage.clientWidth*dpr())),Math.max(1,Math.round(stage.clientHeight*dpr()))];
  const [w,h]=size();
  const pg=new Phaser.Game({type:Phaser.WEBGL,canvas,parent:null,width:w,height:h,backgroundColor:meta.background||'#000000',
    scale:{mode:Phaser.Scale.NONE},audio:{noAudio:true},input:{keyboard:false},banner:false,autoFocus:false,
    // Phaser counts at most one 60 fps tick per frame for its first panicMax frames after it starts or resumes. Under the test hook
    // a slow CI runner then needed seconds of real time for a short title card (issue #94), so a sped-up test lets each frame count
    // its real time (Phaser still caps one frame at 200 ms). Normal play keeps Phaser's default.
    fps:{limit:60,...(speed!==1?{panicMax:0}:{})},
    seed:[String((Math.random()*2**31)|0)]});   // Phaser's own generator, for looks only; game rules use the engine's seed
  // Phaser has no pixel-ratio support: the canvas keeps its CSS size (shell.css) and its pixel size follows the stage times dpr.
  // Phaser keeps the canvas's page position (scroll included) for mapping taps; measured while the book page was still scrolling
  // into view, it put taps hundreds of pixels off. Measure again on every resize, page scroll, and whenever play starts.
  const bounds=()=>{if(pg.scale&&pg.scale.canvas)pg.scale.updateBounds()};
  window.addEventListener('scroll',bounds,{passive:true,capture:true});
  const fitAll=()=>{const [nw,nh]=size();if(nw!==pg.scale.width||nh!==pg.scale.height)pg.scale.resize(nw,nh);bounds()};
  const ro=new ResizeObserver(fitAll);ro.observe(stage);
  /* fit(camera, box): the 360-unit world rule for one camera. box is a rectangle in CSS pixels relative to the stage (default: the
     whole stage), for example the map area of the game's HTML layer; the camera shows it with its shorter side 360 world units. */
  const fit=(cam,box)=>{
    const r=stage.getBoundingClientRect(),b=box||{x:0,y:0,width:r.width,height:r.height},d=dpr();
    const x=Math.round(b.x*d),y=Math.round(b.y*d),bw=Math.max(1,Math.round(b.width*d)),bh=Math.max(1,Math.round(b.height*d));
    cam.setViewport(x,y,bw,bh).setOrigin(0,0).setZoom(Math.min(bw,bh)/360).setScroll(0,0);
    return cam;
  };
  let run=false;const held=new Set();   // the scenes the engine paused (a game may pause its own scenes; those stay paused)
  const syncScenes=()=>{
    for(const s of pg.scene.getScenes(false)){
      const sys=s.sys;
      if(speed!==1){if(s.time)s.time.timeScale=speed;if(s.tweens)s.tweens.timeScale=speed}
      if(!run&&sys.isActive()){sys.pause();held.add(s)}
      else if(run&&held.has(s)){if(sys.isPaused())sys.resume();held.delete(s)}
    }
  };
  let step=null,draw=null;
  pg.events.on('step',(time,delta)=>{syncScenes();if(step)step(delta/1000)});
  pg.events.on('postrender',()=>{if(draw)draw()});
  return {ctx:pg,extra:{Phaser,fit},
    running(on){run=on;if(pg.isBooted){syncScenes();if(on)bounds()}},
    loop(s,d){step=s;draw=d},
    close(){
      ro.disconnect();window.removeEventListener('scroll',bounds,{capture:true});
      const gl=pg.renderer&&pg.renderer.gl;
      // destroy() runs on Phaser's next frame; then give the WebGL context back now rather than at garbage collection
      pg.events.once('destroy',()=>setTimeout(()=>{try{const x=gl&&gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}catch(e){}},0));
      try{pg.destroy(false)}catch(e){}
    }};
}
