/* Game engine: sound and vibration for every game. All sound is made in code with the Web Audio API (no sound files).
   The shell creates one service per open game and hands it to the game as `audio` (contract: games/engine/README.md).
   - Sound on/off and vibration on/off are the player's settings; the host stores them (one setting for all games).
   - Browsers start audio only after a tap: the shell calls unlock() on the first tap or key press in the game screen.
   - When sound is off, nothing plays and nothing is logged; the audio context is suspended, so it costs no battery.
   - The test hook reads log(): the name of every sound played and every vibration sent ('vibrate:<name>'). */

const AC=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);

export function createAudio({sound=true,vibrate=true}={}){
  let ctx=null,out=null,noiseBuf=null,soundOn=!!sound,vibOn=!!vibrate,running=false;
  const log=[];
  const note=n=>{log.push(n);if(log.length>300)log.shift()};
  try{
    if(AC){
      ctx=new AC();
      out=ctx.createGain();out.gain.value=0.8;
      // a gentle limiter, so several loud sounds at once never clip on a phone speaker
      const lim=ctx.createDynamicsCompressor();lim.threshold.value=-10;lim.knee.value=8;lim.ratio.value=8;lim.attack.value=0.003;lim.release.value=0.2;
      out.connect(lim);lim.connect(ctx.destination);
      noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }
  }catch(e){ctx=null}

  const live=()=>!!(ctx&&soundOn);
  const now=()=>ctx?ctx.currentTime:0;
  // routes a node through an optional stereo pan to the output
  function toOut(node,pan,dest){
    let n=node;
    if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));n.connect(p);n=p}
    n.connect(dest||out);
  }
  // attack-decay envelope on a gain node
  function env(g,at,attack,dur,gain){
    g.gain.setValueAtTime(0.0001,at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002,gain),at+attack);
    g.gain.exponentialRampToValueAtTime(0.0001,at+Math.max(attack+0.01,dur));
  }

  const api={
    get ctx(){return ctx},
    get sound(){return soundOn},
    get vibration(){return vibOn},
    /* true where the device can vibrate (Android phones; not iPhones) */
    canVibrate:typeof navigator!=='undefined'&&typeof navigator.vibrate==='function',
    now,

    /* A named one-shot: fn() makes the sound with tone()/noise(). Skipped (and not logged) while sound is off. */
    play(name,fn){if(!soundOn)return;note(name);if(ctx)try{fn()}catch(e){}},

    /* A short tone. f -> f1 glides the pitch; type: sine, triangle, square, sawtooth; lp: low-pass cutoff. */
    tone({f=440,f1,type='sine',dur=0.2,gain=0.2,attack=0.005,at=0,pan=0,lp,lp1}={}){
      if(!live())return;
      const t=now()+at,o=ctx.createOscillator(),g=ctx.createGain();
      o.type=type;o.frequency.setValueAtTime(f,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
      let n=o;
      if(lp){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(lp,t);if(lp1)fl.frequency.exponentialRampToValueAtTime(lp1,t+dur);o.connect(fl);n=fl}
      env(g,t,attack,dur,gain);n.connect(g);toOut(g,pan);
      o.start(t);o.stop(t+dur+0.05);
    },
    /* A burst of filtered noise (sand, wind, crunch). filter: lowpass, highpass, bandpass; f -> f1 sweeps it. */
    noise({dur=0.2,gain=0.2,attack=0.005,at=0,pan=0,filter='bandpass',f=1000,f1,q=1}={}){
      if(!live())return;
      const t=now()+at,s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
      s.buffer=noiseBuf;s.loop=true;
      fl.type=filter;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(f1)fl.frequency.exponentialRampToValueAtTime(f1,t+dur);
      env(g,t,attack,dur,gain);s.connect(fl);fl.connect(g);toOut(g,pan);
      s.start(t,Math.random()*1.5);s.stop(t+dur+0.05);
    },
    /* A continuous sound the game shapes every frame (a rumble, wind). source: 'noise' or an oscillator type.
       Returns {set({gain, freq, q, pitch, pan, rate, depth}), stop()}; set() glides to the new values.
       rate/depth: a pulse (tremolo) rate in Hz and depth 0..1. Starts silent. */
    layer({source='noise',filter='lowpass',freq=400,q=0.7,pitch=110,rate=0,depth=0}={}){
      const quiet={set(){},stop(){}};
      if(!ctx)return quiet;
      try{
        const src=source==='noise'?ctx.createBufferSource():ctx.createOscillator();
        if(source==='noise'){src.buffer=noiseBuf;src.loop=true}else{src.type=source;src.frequency.value=pitch}
        const fl=ctx.createBiquadFilter();fl.type=filter;fl.frequency.value=freq;fl.Q.value=q;
        const g=ctx.createGain();g.gain.value=0;
        const amp=ctx.createGain();amp.gain.value=1;   // tremolo: 1 +- depth
        const lfo=ctx.createOscillator(),lfoG=ctx.createGain();lfo.frequency.value=rate||0.01;lfoG.gain.value=0;
        lfo.connect(lfoG);lfoG.connect(amp.gain);
        const pan=ctx.createStereoPanner?ctx.createStereoPanner():null;
        src.connect(fl);fl.connect(amp);amp.connect(g);
        if(pan){g.connect(pan);pan.connect(out)}else g.connect(out);
        src.start();lfo.start();
        let stopped=false;
        return {
          set(v,tc=0.08){
            if(stopped)return;const t=now();
            if(v.gain!=null)g.gain.setTargetAtTime(Math.max(0,v.gain),t,tc);
            if(v.freq!=null)fl.frequency.setTargetAtTime(v.freq,t,tc);
            if(v.q!=null)fl.Q.setTargetAtTime(v.q,t,tc);
            if(v.pitch!=null&&src.frequency)src.frequency.setTargetAtTime(v.pitch,t,tc);
            if(v.pan!=null&&pan)pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,v.pan)),t,tc);
            if(v.rate!=null)lfo.frequency.setTargetAtTime(Math.max(0.01,v.rate),t,tc);
            if(v.depth!=null)lfoG.gain.setTargetAtTime(Math.max(0,Math.min(1,v.depth)),t,tc);
          },
          stop(){if(stopped)return;stopped=true;try{g.gain.setTargetAtTime(0,now(),0.05);src.stop(now()+0.3);lfo.stop(now()+0.3)}catch(e){}}
        };
      }catch(e){return quiet}
    },

    /* Vibrate with a pattern (ms, or [on, off, on, ...]) if the player has vibration on and the device supports it. */
    vibrate(name,pattern){
      if(!vibOn||!api.canVibrate)return;
      note('vibrate:'+name);
      try{navigator.vibrate(pattern)}catch(e){}
    },

    /* Shell only: settings, and whether audio should be running (sound on, game visible, not paused). */
    setSound(on){soundOn=!!on;api.run(running)},
    setVibration(on){vibOn=!!on;if(!vibOn&&api.canVibrate)try{navigator.vibrate(0)}catch(e){}},
    run(on){
      running=on;if(!ctx)return;
      const want=on&&soundOn;
      if(want&&ctx.state==='suspended')ctx.resume().catch(()=>{});
      else if(!want&&ctx.state==='running')ctx.suspend().catch(()=>{});
    },
    unlock(){if(ctx&&running&&soundOn&&ctx.state!=='running')ctx.resume().catch(()=>{})},
    log:()=>log.slice(),
    close(){try{if(api.canVibrate)navigator.vibrate(0)}catch(e){}try{if(ctx)ctx.close()}catch(e){}ctx=null}
  };
  return api;
}

/* The shared sounds, played for every game: buttons, pause, start, new best. own() gives the running game's replacements
   (README.md, The shared sounds): one it has is played instead, with its vibration; one that is missing or throws leaves the engine's. */
export function uiSounds(a,own){
  const shared={
    click(){a.play('click',()=>a.tone({f:620,f1:540,dur:0.05,gain:0.08,type:'triangle'}))},
    pause(){a.play('pause',()=>{a.tone({f:520,dur:0.09,gain:0.12,type:'triangle'});a.tone({f:390,dur:0.14,gain:0.12,type:'triangle',at:0.09})})},
    resume(){a.play('resume',()=>{a.tone({f:390,dur:0.09,gain:0.12,type:'triangle'});a.tone({f:520,dur:0.14,gain:0.12,type:'triangle',at:0.09})})},
    start(){a.play('start',()=>[330,440,660].forEach((f,i)=>a.tone({f,dur:0.22,gain:0.12,type:'triangle',at:i*0.08})))},
    best(){   // the moment the running score passes the best score
      a.play('best',()=>[784,988,1319].forEach((f,i)=>a.tone({f,dur:0.18,gain:0.1,type:'square',lp:3000,at:i*0.07})));
      a.vibrate('best',[30,40,30,40,90]);
    },
    newBest(){   // flourish on the game-over screen
      a.play('newbest',()=>{[523,659,784,1047].forEach((f,i)=>a.tone({f,dur:0.3,gain:0.11,type:'triangle',at:0.15+i*0.11}));
        a.tone({f:1047,dur:0.9,gain:0.08,type:'sine',at:0.6});a.tone({f:1568,dur:0.9,gain:0.04,type:'sine',at:0.6})});
      a.vibrate('newbest',[40,40,40,40,140]);
    }
  };
  const play=name=>{
    const game=own();
    if(game&&typeof game[name]==='function')try{game[name]();return}catch(e){console.warn(`The game's own "${name}" sound failed:`,e)}
    shared[name]();
  };
  return Object.fromEntries(Object.keys(shared).map(name=>[name,()=>play(name)]));
}
