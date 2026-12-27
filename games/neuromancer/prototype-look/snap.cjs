/* PROTOTYPE, throwaway: screenshots that freeze at a condition, not after a fixed wait (run build.mjs first). OUT=folder THEME=id */
// node snap.cjs 'name|query|script|condition that freezes the frame|x,y,w,h crop in css px' ...  (all at once)
const {chromium}=require('playwright'),S=(process.env.OUT||'.')+'/';
(async()=>{const b=await chromium.launch();await Promise.all(process.argv.slice(2).map(async a=>{const [name,qs,js,cond,crop]=a.split('|');
 const side=qs.includes('side=1');const p=await b.newPage({viewport:side?{width:844,height:390}:{width:390,height:844},deviceScaleFactor:2,hasTouch:true});p.on('pageerror',e=>console.log('ERR',name,e.message));
 await p.goto('file://'+require('path').join(__dirname,'../prototype-look-2.html')+'?theme='+(process.env.THEME||'biomech')+'&'+qs);await p.waitForFunction(()=>window.__proto?.ready,null,{timeout:50000});
 await p.evaluate(([js,c])=>{(0,eval)(`window.__froze=false;{const F=frame,t0=now;frame=d=>{if(window.__froze)return;F(d);if(now-t0>.02&&(${c||'now-t0>1.2'}))window.__froze=true}};${js}`)},[js||'',cond]);
 await p.waitForFunction(()=>window.__froze,null,{timeout:40000}).catch(()=>console.log('no freeze',name));
 const o={path:S+name+'.png'};if(crop){const [x,y,width,height]=crop.split(',').map(Number);o.clip={x,y,width,height}}await p.screenshot(o);console.log(name,await p.evaluate(()=>window.__bakeMs))}));await b.close()})();
