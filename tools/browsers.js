// Tries the game in every browser it finds (Chrome, Edge, Firefox) at five window sizes: loading, errors, frames a second in a fight, and text that runs off the screen
// or over other text. Writes tools/reports/browsers.md and a picture of anything broken. The browsers are hidden and use empty profiles, your own ones are not touched.
//   node build_game.js && node tools/browsers.js        (about six minutes; leave the computer alone meanwhile, or the frame numbers drop)
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process'),{serve,sideBySide,browser,stop}=require('./browser.js');
const SIZES=[[1280,720],[1600,900],[1920,1080],[2560,1440],[3440,1440]],OUT=path.join(__dirname,'reports'),PICS=path.join(OUT,'browsers'),ALL=process.argv.includes('--all-pictures'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const E=process.env,find=(...l)=>[E.PROGRAMFILES,E['PROGRAMFILES(X86)'],E.LOCALAPPDATA,''].flatMap(d=>l.map(f=>d+f)).find(f=>fs.existsSync(f));
const FREE=['--disable-frame-rate-limit','--disable-gpu-vsync'];      // as many frames as it can, not as many as the screen shows. Only for the speed test: several browsers doing this at once choke the graphics card
const FOUND={Chrome:find('/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome'),Edge:find('/Microsoft/Edge/Application/msedge.exe','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge','/usr/bin/microsoft-edge'),Firefox:find('/Mozilla Firefox/firefox.exe','/Applications/Firefox.app/Contents/MacOS/firefox','/usr/bin/firefox')};

// one way to talk to both kinds: go(size, address), run(code), shot(), errors, version
const chromium=(exe,free)=>(url,use)=>browser(url,async p=>use({errors:p.errors,run:p.run,version:(await p.send('Browser.getVersion')).product.split('/')[1],
  go:async([w,h],hash)=>{p.errors.length=0;await p.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await p.send('Page.navigate',{url:url+'game.html?'+Math.random()+hash})},
  shot:async()=>(await p.send('Page.captureScreenshot',{format:'jpeg',quality:80})).data}),{exe,flags:free?FREE:[]});
const firefox=(exe,free)=>async(url,use)=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mechtest-'));let ws,send;
  try{fs.writeFileSync(path.join(dir,'user.js'),`user_pref("layout.frame_rate",${free?0:30});`+'user_pref("media.volume_scale","0.0");user_pref("datareporting.policy.dataSubmissionEnabled",false);user_pref("app.update.auto",false);user_pref("gfx.canvas.accelerated.force-enabled",true);');
    spawn(exe,['--headless','--wait-for-browser','--no-remote','--profile',dir,'--remote-debugging-port','0','about:blank'],{stdio:'ignore',env:{...E,MOZ_HEADLESS:'1'}}).on('error',()=>{});
    let at;for(let i=0;!at;i++){if(i>150)throw new Error('Firefox did not start');await wait(200);try{const q=JSON.parse(fs.readFileSync(path.join(dir,'WebDriverBiDiServer.json'),'utf8'));at=`ws://${q.ws_host}:${q.ws_port}/session`}catch{}}
    ws=new WebSocket(at);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=()=>no(new Error('no connection to Firefox'))});let n=0;const open=new Map(),errors=[];
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const f=open.get(m.id);open.delete(m.id);f?.(m)}else if(m.method=='log.entryAdded'&&m.params.level=='error')errors.push((m.params.text||'').split('\n')[0].slice(0,300))};ws.onclose=()=>{for(const f of open.values())f({type:'error',message:'Firefox closed'});open.clear()};
    send=(method,params={})=>new Promise((ok,no)=>{const id=++n,t=setTimeout(()=>{open.delete(id);no(new Error('no answer to '+method))},120000);open.set(id,m=>{clearTimeout(t);m.type=='error'?no(new Error(m.message)):ok(m.result)});ws.send(JSON.stringify({id,method,params}))});
    const version=(await send('session.new',{capabilities:{}})).capabilities.browserVersion;await send('session.subscribe',{events:['log.entryAdded']});const context=(await send('browsingContext.create',{type:'tab'})).context;
    await use({errors,version,go:async([width,height],hash)=>{errors.length=0;await send('browsingContext.setViewport',{context,viewport:{width,height},devicePixelRatio:1});await send('browsingContext.navigate',{context,url:url+'game.html?'+Math.random()+hash,wait:'none'})},
      run:async code=>{const r=await send('script.evaluate',{expression:`(async()=>JSON.stringify(await eval(${JSON.stringify(code)})))()`,target:{context},awaitPromise:true});if(r.type=='exception')throw new Error(r.exceptionDetails.text);return r.result.value===undefined?undefined:JSON.parse(r.result.value)},
      shot:async()=>(await send('browsingContext.captureScreenshot',{context,format:{type:'image/jpeg',quality:.8}})).data});
  }finally{if(send)await Promise.race([send('browser.close').catch(()=>{}),wait(4000)]);ws?.close();for(let i=0;i<20;i++)try{fs.rmSync(dir,{recursive:true,force:true});break}catch{await wait(300)}}};
const KIND={Chrome:chromium,Edge:chromium,Firefox:firefox};

// ---- in the page ----
// collects every piece of text of every frame, on the page and on the full-screen display canvases, and notes what sticks out or lies over other text for longer than a flicker
const WATCHER=()=>{const seen=new Map();let now=[],label='';window.FOUND={};const P=CanvasRenderingContext2D.prototype,real=P.fillText;
  P.fillText=function(s,x,y,...r){const c=this.canvas,h=document.getElementById('hud');if(this.globalAlpha>.15&&String(s).trim()&&(c.isConnected||h&&Math.abs(c.width/c.height-innerWidth/innerHeight)<.02&&c.width>=innerWidth*.9)){const m=this.measureText(s),t=this.getTransform(),k=innerWidth/c.width,q=[[-m.actualBoundingBoxLeft,-m.actualBoundingBoxAscent],[m.actualBoundingBoxRight,-m.actualBoundingBoxAscent],[m.actualBoundingBoxRight,m.actualBoundingBoxDescent],[-m.actualBoundingBoxLeft,m.actualBoundingBoxDescent]].map(([a,b])=>t.transformPoint(new DOMPoint(x+a,y+b)));
      now.push({s:String(s),l:Math.min(...q.map(p=>p.x))*k,r:Math.max(...q.map(p=>p.x))*k,t:Math.min(...q.map(p=>p.y))*k,b:Math.max(...q.map(p=>p.y))*k})}return real.call(this,s,x,y,...r)};
  const page=()=>{const o=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(!n.data.trim()||/^(SCRIPT|STYLE)$/.test(e.tagName))continue;let v=true;for(let a=e;a;a=a.parentElement){const c=getComputedStyle(a);if(c.display=='none'||c.visibility=='hidden'||+c.opacity<.15)v=false}if(!v)continue;const g=document.createRange();g.selectNodeContents(n);for(const q of g.getClientRects())o.push({s:n.data.trim().slice(0,60),l:q.left,r:q.right,t:q.top+q.height*.15,b:q.bottom-q.height*.15})}return o};
  let i=0;const frame=()=>{requestAnimationFrame(frame);const l=now;now=[];if(!label||i++%3)return;const all=[];for(const a of[...l,...page()]){const k=all.findIndex(b=>b.s==a.s&&Math.abs(b.l-a.l)<6&&Math.abs(b.t-a.t)<6);if(k<0)all.push(a);else all[k]=a}
    const bad=new Set();for(const a of all)if(a.l<-2||a.r>innerWidth+2||a.t<-2||a.b>innerHeight+2)bad.add(`"${a.s}" runs off the screen`);
    for(let x=0;x<all.length;x++)for(let y=0;y<x;y++){const a=all[x],b=all[y],w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(w>2&&h>2&&w*h>.12*Math.min((a.r-a.l)*(a.b-a.t),(b.r-b.l)*(b.b-b.t)))bad.add(`"${b.s}" and "${a.s}" lie over each other`)}
    for(const k of seen.keys())if(!bad.has(k))seen.delete(k);for(const k of bad){const t=seen.get(k)??performance.now();seen.set(k,t);if(performance.now()-t>250)(FOUND[label]??=[]).includes(k)||FOUND[label].push(k)}};
  requestAnimationFrame(frame);window.textsOf=l=>{label=l;seen.clear()}};
// a stand-in player: walks up, punches, nobody ever dies. Counts frames
const FIGHT=ms=>new Promise(done=>{const t=[],gl=R.getContext(),one=new Uint8Array(4),draw=R.render;let cd=0;
  // reading one dot back makes the browser wait until the graphics card is really done, otherwise it counts frames that were never finished
  R.render=function(...a){draw.apply(this,a);if(!R.getRenderTarget())gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one)};const a=performance.now(),f=()=>{const n=performance.now();t.push(n);st.hp=1;ai.hp=1;keys.w=me.pos.distanceTo(foe.pos)>5.4;view.idle=0;view.yaw=wrap(view.yaw+wrap(Math.atan2(foe.pos.x-me.pos.x,foe.pos.z-me.pos.z)-view.yaw)*.2);if(n>cd){cd=n+400;hit(Math.random()<.5?'L':'R')}if(n-a<ms)return requestAnimationFrame(f);keys.w=false;R.render=draw;const d=t.slice(1).map((x,i)=>x-t[i]).sort((x,y)=>x-y);done({fps:1000*d.length/(t.at(-1)-t[0]),slow:1000/d[Math.floor(d.length*.95)],state})};requestAnimationFrame(f)});

const until=async(p,cond,s=60)=>{for(let i=0;i<s*10;i++){if(await p.run(cond).catch(()=>false))return true;await wait(100)}return false};
const rows={},broken=[],row=(b,s)=>rows[b+s.join('x')]??={b,s,errors:new Set(),text:[]};
const toTitle=async(p,s,hash='')=>{await p.go(s,hash);await wait(300);if(!await until(p,`typeof state!='undefined'&&state=='title'`,90))throw new Error('never got to the title page')};
async function speed(b,p,s){const r=row(b,s);const t=Date.now();await p.go(s,'');let ok=false;while(!ok&&Date.now()-t<90000){ok=await p.run(`typeof state!='undefined'&&state=='title'`).catch(()=>false);if(!ok)await wait(30)}if(!ok)throw new Error('never got to the title page');r.load=(Date.now()-t)/1000;
  await p.run('enter();0');Object.assign(r,await p.run(`(()=>{const g=document.createElement('canvas').getContext('2d'),e=document.createRange();g.font='condensed 700 100px "Bahnschrift"';e.selectNodeContents($('pname'));return{display:g.measureText('HULL DAMAGE').width,name:e.getBoundingClientRect().width/parseFloat(getComputedStyle($('pname')).fontSize),menu:parseFloat(getComputedStyle(document.querySelector('#pkit dd')).fontSize)}})()`));
  await p.run('takeIt();takeIt();0');if(!await until(p,`state=='boot'`,20))throw new Error('no start-up');await p.run('skip();0');if(!await until(p,`state=='fight'`,40))throw new Error('no fight');await wait(700);Object.assign(r,await p.run(`(${FIGHT})(4000)`));p.errors.forEach(e=>r.errors.add(e))}
async function layout(b,p,s,mech){const r=row(b,s),got={};let n=0;const check=async(label,ms=900)=>{const end=Date.now()+ms;await p.run(`textsOf(${JSON.stringify(label)});0`);do{await wait(Math.min(300,ms));const f=await p.run(`FOUND[${JSON.stringify(label)}]||[]`),fresh=f.filter(x=>!(got[label]??=[]).includes(x));
      const keep=mech=='first'&&(label=='badly damaged'&&s[0]==1920||label=='choose your mech'&&s[0]==3440)&&Date.now()>=end;if(fresh.length||(ALL||keep)&&Date.now()>=end){const name=`${b}-${s.join('x')}-${mech}-${label.replace(/\W+/g,'-')}${fresh.length?'-'+ ++n:''}.jpg`.toLowerCase();fs.mkdirSync(PICS,{recursive:true});fs.writeFileSync(path.join(PICS,name),Buffer.from(await p.shot(),'base64'));if(fresh.length){got[label].push(...fresh);for(const x of fresh)r.text.push({mech,label,x,name})}}}while(Date.now()<end)};
  await toTitle(p,s,`#me=${mech}&foe=${mech}`);await p.run(`(${WATCHER})();0`);await check('title page');await p.run('enter();0');await check('choose your mech',1300);await p.run('takeIt();0');await check('choose your opponent',1300);await p.run('takeIt();0');
  await until(p,`state=='boot'`,20);for(let i=0;i<30&&await p.run(`state=='boot'`);i++)await check('start-up',500);await until(p,`state=='fight'`,40);await check('fight',1200);
  // the helpers stop the game's own loop, so it is put back
  await p.run(`window.LOOP=loop;new Promise((ok,no)=>{const s=document.createElement('script');s.src='/dev.js';s.onload=()=>{loop=LOOP;requestAnimationFrame(loop);ok(1)};s.onerror=()=>no(new Error('no dev.js'));document.head.append(s)})`);
  for(const[label,code,ms]of[['badly damaged',`fight(-2);Object.assign(me.parts,{armL:.1,armR:.2,legL:.1,legR:.2,torso:.1,head:.1});Object.assign(foe.parts,{armL:.1});st.hp=.2;st.heat=.95;hud.warn(true);hud.message('Hull damage critical',3)`],['overheated',`fight(-2);st.heat=1;st.hot=true;hud.message('Overheated',3)`],['tearing an arm off',`armSet(1,false,'L',me)`,700],['arm grabbed',`armSet(1,false,'L',foe)`,700],['hatch prompt','beat(true)'],['won',`fight(-2);state='won';hud.prompt('R','Next fight')`],['pause',`fight(-2);setPause(true)`],['lost',`setPause(false);fight(-2);thump()`,3400]]){await p.run(code+';0');await check(label,ms)}
  p.errors.forEach(e=>r.errors.add(e));(await p.run('errs')).forEach(e=>r.errors.add(e))}

const names=Object.keys(FOUND).filter(b=>FOUND[b]),version={},t0=Date.now(),log=m=>console.error(`${Math.round((Date.now()-t0)/1000)} s  ${m}`),fail=(b,s,what)=>e=>row(b,s).errors.add(what+': '+e.message);
module.exports={KIND,FOUND};
if(require.main===module&&!names.length)stop('None of Chrome, Edge and Firefox found');
if(require.main===module)serve(path.join(__dirname,'..','game.html')).then(async url=>{fs.rmSync(PICS,{recursive:true,force:true});
  for(const b of names)await KIND[b](FOUND[b],true)(url,async p=>{version[b]=p.version;for(const s of SIZES){await speed(b,p,s).catch(fail(b,s,'fight'));log(`speed ${b} ${s.join('x')}: ${Math.round(rows[b+s.join('x')].fps)} frames a second`)}}).catch(e=>SIZES.forEach(s=>fail(b,s,'browser')(e)));
  await sideBySide(names.flatMap(b=>SIZES.flatMap(s=>['first','light'].map(m=>[b,s,m]))),([b,s,m])=>KIND[b](FOUND[b])(url,p=>layout(b,p,s,m)).catch(fail(b,s,`text check, ${m} mech`)).then(()=>log(`text ${b} ${s.join('x')} ${m}`)),4);
  const R=Object.values(rows),T=R.flatMap(r=>r.text.map(t=>({...t,r}))),same=new Map();for(const t of T){const k=t.mech+'|'+t.label+'|'+t.x;(same.get(k)||same.set(k,{...t,at:[]}).get(k)).at.push(t.r.b+' '+t.r.s.join('x'))}
  const md=`# Does it run everywhere?

Made by \`node tools/browsers.js\` (build the game first).

Computer: ${os.cpus()[0].model.trim()}, ${Math.round(os.totalmem()/2**30)} GB memory, ${os.type()} ${os.release()}. Browsers: ${names.map(b=>b+' '+version[b]).join(', ')}.${Object.keys(FOUND).some(b=>!FOUND[b])?' **Not tested, not on this computer: '+Object.keys(FOUND).filter(b=>!FOUND[b]).join(', ')+'.**':''}

| Browser | Window | Loads | Time to title page | Errors | Frames a second in a fight | Slowest 5% of frames | Text off screen or overlapping |
|---|---|---|---|---|---|---|---|
${R.map(r=>`| ${r.b} | ${r.s.join(' x ')} | ${r.load?'yes':'**no**'} | ${r.load?r.load.toFixed(1)+' s':'-'} | ${r.errors.size||'none'} | ${r.fps?Math.round(r.fps):'-'} | ${r.slow?Math.round(r.slow):'-'} | ${r.text.length||'none'} |`).join('\n')}

- **Time to title page** is from this computer's own disk. The first size of each browser starts with an empty profile, so it can be slower. Over the internet the download comes on top.
- **Frames a second** is what the computer could draw in 4 seconds of fighting, first mech against first, measured one browser at a time. A real screen never shows more than its own rate, often 60. "Slowest 5%" is the rate during the slowest frames, which is what stutter feels like. The numbers swing: two runs on the same computer, with other programs open, differed by up to 60%, so read them as rough. Every frame waits until the graphics card is done with it, so these are careful numbers. The browsers were hidden. Hidden Firefox draws the cockpit display without the graphics card unless told otherwise, so a setting switches that on; a normal Firefox window was not measured.
- **Text** was checked for both mechs on the title page, both choices, start-up, a fight, badly damaged, overheated, both arm grabs, the hatch prompt, won, pause and lost. Something counts when it lasts longer than a quarter of a second. Text drawn into small pictures first is not seen by this check.

## Looks different, but works

**The lettering is not equally wide in every browser.** Same words, same size:

| Browser | Cockpit display, "HULL DAMAGE" | Mech name in the hangar | Picture |
|---|---|---|---|
${names.map(b=>{const r=rows[b+'1920x1080'];return`| ${b} | ${Math.round(r.display)} | ${Math.round(r.name*100)} | [display](browsers/${b.toLowerCase()}-1920x1080-first-badly-damaged.jpg) |`}).join('\n')}

(Width in dots for letters 100 dots high.) Nothing runs over its edge because of it. Cause: the font Bahnschrift has a narrow form, and the browsers answer differently when a page asks for it.

**The text in the hangar does not grow with the window.** The cockpit display does. Smallest hangar text, as a share of the window height:

| Window | Letters | Share of the height |
|---|---|---|
${SIZES.map(z=>{const r=rows[names[0]+z.join('x')];return`| ${z.join(' x ')} | ${r.menu} dots | ${(100*r.menu/z[1]).toFixed(1)}% |`}).join('\n')}

At 3440 x 1440 it looks small: [picture](browsers/${names[0].toLowerCase()}-3440x1440-first-choose-your-mech.jpg).

## Errors

${R.some(r=>r.errors.size)?R.flatMap(r=>[...r.errors].map(e=>`- ${r.b} ${r.s.join('x')}: ${e}`)).join('\n'):'None.'}

## Text problems

${same.size?['| What | When | Mech | Where | Picture |','|---|---|---|---|---|',...[...same.values()].map(t=>`| ${t.x.replace(/\|/g,'/')} | ${t.label} | ${t.mech} | ${t.at.join(', ')} | [picture](browsers/${t.name}) |`)].join('\n'):'None.'}
`;
  if(!ALL)for(const f of fs.readdirSync(PICS))if(/-\d+\.jpg$/.test(f)&&![...same.values()].some(t=>t.name==f))fs.unlinkSync(path.join(PICS,f));
  fs.writeFileSync(path.join(OUT,'browsers.md'),md);console.log(md);console.log(`Took ${Math.round((Date.now()-t0)/1000)} s`);process.exit(0)});
