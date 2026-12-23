// Checks the built game by itself, in a hidden browser, and prints a pass or fail line for each check.
//   node build_game.js && node tools/test.js            all four pairings, 5 bot rounds each
//   node tools/test.js --rounds 1 --only light/first    quicker: fewer rounds, one pairing (your mech/opponent)
//   node tools/test.js some/other.html                  another built file, for example one broken on purpose
// Needs Node 22 or newer and Chrome, Edge or Chromium (or its path in the variable CHROME). Nothing to install. Ends with code 1 if anything failed.
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const ROOT=path.dirname(__dirname),args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args.splice(i,2)[1]};
const ROUNDS=+opt('rounds',5),ONLY=opt('only'),FILE=path.resolve(args[0]||path.join(ROOT,'game.html')),PAIRS=['first/first','first/light','light/first','light/light'].filter(p=>!ONLY||p==ONLY);
const stop=m=>{console.error(m);process.exit(2)};
if(!PAIRS.length||!(ROUNDS>0))stop('Use --only first/first, first/light, light/first or light/light, and --rounds with a number above 0');
if(typeof WebSocket=='undefined')stop('This needs Node 22 or newer, you have '+process.version);
if(!fs.existsSync(FILE))stop('No such file: '+FILE+'. Run node build_game.js first');

// ---- the checks. They run inside the page, with tools/dev.js loaded. Each gives back a list of what is wrong; empty = pass ----
const SETUP=`window.clean=z=>{fight(z);for(const m of[me,foe])m.parts={...FULL};foe.low=foe.aim=0;for(const k in keys)keys[k]=false}`;      // both whole, facing each other
const CHECKS={
  'every punch lands':()=>quick(()=>{const bad=[];
    for(const[a,light,who]of[[me,LIT,'you'],[foe,FLIT,'enemy']])for(const id in K.MOVES){const m=K.MOVES[id];if(!m.at||id.startsWith('l_')!=light)continue;
      for(const s of m.arms){let landed=0;
        for(let n=0;n<2;n++){clean(-2.4);view.pitch=-.2;view.yaw=me.yaw=0;
          const n0=log.length;a.begin(s,id);let g=0;while(a.act&&!a.act.hit&&g++<150){ai.mode='x';view.idle=0;tick(1/60);foe.push.set(0,0,0)}      // 'x' = the enemy stands still, or it would hop away
          if(log.slice(n0).some(l=>l[0]==(a==me?'me':'foe')&&l[1]==K.MOVES[id].id))landed++}
        if(landed<2)bad.push(`${who}: ${id} with ${s} landed ${landed} of 2`)}}
    return bad}),
  // soles against the sand, vertex by vertex, while walking, dashing and punching
  'feet stay above the ground':()=>quick(()=>{const low={},v=V3(),look=what=>{for(const[m,who]of[[me,'you'],[foe,'enemy']]){if(m.height>.01)continue;m.g.updateMatrixWorld(true);for(const s of['L','R'])for(const o of m.skin['ankle'+s]){const q=o.geometry.attributes.position;for(let i=0;i<q.count;i+=3){const y=v.fromBufferAttribute(q,i).applyMatrix4(o.matrixWorld).y,k=who+' '+what;if(y<(low[k]??0))low[k]=y}}}},
      play=(what,s)=>{for(let i=0;i<s*60;i++){tick(1/60);if(i%2==0)look(what)}};
    clean(-2);play('standing',1);clean(6);for(const k of'wasd'){keys[k]=true;play('walking',1);dash();play('dashing',.8);keys[k]=false}
    for(const[a,light]of[[me,LIT],[foe,FLIT]])for(const id in K.MOVES){const m=K.MOVES[id];if(!m.at||id.startsWith('l_')!=light)continue;clean(-2.4);a.begin(m.arms[0],id);play(id,1.6)}
    for(const knee of[true,false]){clean(-2);beat(knee);play('beaten',1)}
    return Object.entries(low).filter(([,y])=>y<-.05).map(([k,y])=>`${k}: ${(-y*100).toFixed(0)} cm under`)}),
  'a new round puts everything back':()=>quick(()=>{const bad=[];clean(-2);
    for(const m of[me,foe]){for(const s of['L','R'])tearOff(m==me?foe:me,m,s,'R');m.J.hatch_top.removeFromParent();m.J.hatch_low.position.y-=1;m.topless=m.open=true}
    round=0;nextRound();till(()=>state=='fight',900);run(1);
    for(const[m,who]of[[me,'you'],[foe,'enemy']]){for(const s of['L','R']){if(m.gone[s]||!m.J['shoulder'+s].visible)bad.push(`${who}: arm ${s} still gone`);if(m.parts['arm'+s]<1)bad.push(`${who}: arm ${s} at ${m.parts['arm'+s]}`)}
      if(m.open||m.topless)bad.push(who+': hatch still open');for(const n of['hatch_top','hatch_low'])if(m.J[n].parent!=m.J.torso||m.J[n].position.distanceTo((m.home||home)[n])>.01)bad.push(`${who}: ${n} not back in place`)}
    if(state!='fight')bad.push('stuck in '+state);return bad}),
  'winning ends in "won"':()=>quick(()=>{const bad=[];for(const knee of[true,false]){clean(-2);beat(knee);if(state!='down'){bad.push('beaten enemy, but the game says '+state);continue}
      till(()=>{if(canRip())want.f=time+1;else if(canGrab())want.e=time+1;else if((me.held||me.job?.heave)&&time%.2<.02)hit('R');return state=='won'},1800);if(state!='won')bad.push(`${knee?'kneeling':'standing'} wreck: still ${state} after 30 s`)}
    return bad}),
  'losing ends in "lost", and Reboot works':()=>{const bad=[];for(const arms of[2,1,0]){const r=loseTo(arms);if(r.state!='lost')bad.push(`enemy with ${arms} arms: ended in ${r.state} after ${r.t} s`);else if(r.afterR=='lost')bad.push(`enemy with ${arms} arms: R did nothing`)}return bad},
};
const BOT=first=>{if(first)round=0;return quick(()=>bot2(1,.6))[0]};

// ---- a small web server for the game file and the helpers, and the browser ----
const server=http.createServer((q,r)=>{const u=q.url.split('?')[0],f={'/game.html':FILE,'/dev.js':path.join(__dirname,'dev.js')}[u];if(!f){r.writeHead(u=='/favicon.ico'?204:404);return r.end()}r.writeHead(200,{'Content-Type':u.endsWith('js')?'text/javascript':'text/html; charset=utf-8'});fs.createReadStream(f).pipe(r)});
function findBrowser(){const e=process.env,list=[e.CHROME];for(const d of[e.PROGRAMFILES,e['PROGRAMFILES(X86)'],e.LOCALAPPDATA])if(d)list.push(d+'/Google/Chrome/Application/chrome.exe',d+'/Microsoft/Edge/Application/msedge.exe');
  list.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/microsoft-edge');return list.find(f=>f&&fs.existsSync(f))||stop('No Chrome or Edge found. Put its path in the variable CHROME')}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let failed=0,checked=0;
const live=new Set();process.on('exit',()=>{for(const c of live)c.kill()});process.on('SIGINT',()=>process.exit(130));
async function test(pair,url){const out=[],line=(name,bad,more='')=>{checked++;if(bad.length)failed++;out.push(`${bad.length?'FAIL':'pass'}  ${pair.padEnd(12)} ${name}${more&&'  ('+more+')'}`);for(const b of bad.slice(0,8))out.push('        '+b);if(bad.length>8)out.push(`        and ${bad.length-8} more`)};
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mechtest-'));let chrome;try{
  chrome=spawn(findBrowser(),['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--no-default-browser-check','--mute-audio','--window-size=1280,720','--enable-unsafe-swiftshader','--disable-background-timer-throttling','about:blank'],{stdio:'ignore'});
  live.add(chrome);let gone=false;chrome.on('exit',()=>{gone=true;live.delete(chrome)});chrome.on('error',()=>gone=true);
  const portFile=path.join(dir,'DevToolsActivePort');for(let i=0;!fs.existsSync(portFile)||!fs.readFileSync(portFile,'utf8').includes('\n');i++){if(gone||i>150)throw new Error('the browser did not start');await wait(200)}
  const port=fs.readFileSync(portFile,'utf8').split('\n')[0],page=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type=='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=()=>no(new Error('no connection to the browser'))});
  let n=0,errors=[];const open=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=open.get(m.id);open.delete(m.id);return m.error?p.no(new Error(m.error.message)):p.ok(m.result)}
    if(m.method=='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push((d.exception?.description||d.text).split('\n').slice(0,2).join(' '))}
    if(m.method=='Runtime.consoleAPICalled'&&m.params.type=='error')errors.push('console: '+m.params.args.map(a=>a.value??a.description??'').join(' ').split('\n')[0].slice(0,300));
    if(m.method=='Log.entryAdded'&&m.params.entry.level=='error')errors.push(m.params.entry.text+' '+(m.params.entry.url||''));
    if(m.method=='Inspector.targetCrashed'){for(const p of open.values())p.no(new Error('the page crashed'));open.clear()}};
  ws.onclose=()=>{for(const p of open.values())p.no(new Error('the browser closed'));open.clear()};
  const send=(method,params={})=>new Promise((ok,no)=>{open.set(++n,{ok,no});ws.send(JSON.stringify({id:n,method,params}))});
  // runs code in the page. Gives up after `limit` s, so a loop that never ends is a failed check and not a test that hangs
  const run=async(code,limit=180)=>{let t;const late=new Promise((_,no)=>t=setTimeout(()=>{send('Runtime.terminateExecution').catch(()=>{});no(new Error(`no answer after ${limit} s`))},limit*1000));
    try{const r=await Promise.race([send('Runtime.evaluate',{expression:code,awaitPromise:true,returnByValue:true}),late]);if(r.exceptionDetails)throw new Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text).split('\n').slice(0,3).join(' '));return r.result.value}finally{clearTimeout(t)}};
  for(const d of['Runtime','Log','Page','Inspector'])await send(d+'.enable');

  {const[a,b]=pair.split('/'),t0=Date.now();errors=[];
    await send('Page.navigate',{url:`${url}game.html#me=${a}&foe=${b}`});let ready=false,why='';
    try{ready=await run(`new Promise(r=>{const t=Date.now(),f=()=>{let s='load';try{s=state}catch{}if(s!='load')r(true);else if(Date.now()-t>90000||document.getElementById('go')?.textContent.startsWith('Could not load'))r(false);else setTimeout(f,100)};f()})`,120);if(ready){await run(`new Promise((ok,no)=>{const s=document.createElement('script');s.src='/dev.js';s.onload=ok;s.onerror=()=>no(new Error('dev.js did not load'));document.head.append(s)}).then(()=>{${SETUP}})`);
      const got=await run(`(LIT?'light':'first')+'/'+(FLIT?'light':'first')`);if(got!=pair)errors.push('the page shows '+got)}}catch(e){why=e.message}
    line('loads without errors',[...new Set(errors),...why?[why]:[],...!ready&&!why?['the game never got to its title page']:[]],((Date.now()-t0)/1000).toFixed(1)+' s');if(!ready||why)return;
    const collect=async()=>{const e=[...errors,...await run('errs.splice(0)')];errors=[];return[...new Set(e)]};
    {const bad=[],said=[];for(let i=0;i<ROUNDS;i++)try{const r=await run(`(${BOT})(${!i})`);said.push(r.split(' ').slice(0,2).join(' ').replace(' ',' in '));if(!/^(won|lost|dead) /.test(r))bad.push(`round ${i+1} never ended: ${r}`)}catch(e){bad.push(`round ${i+1}: ${e.message}`)}
      line(`${ROUNDS} bot round${ROUNDS>1?'s':''}`,[...bad,...await collect()],said.join(', '))}
    for(const name in CHECKS){let bad;try{bad=await run(`(${CHECKS[name]})()`)}catch(e){bad=[e.message]}line(name,[...bad,...await collect()]);}
  }
  await send('Browser.close').catch(()=>{});
  }catch(e){line('the test itself',[e.message])}
  finally{if(live.has(chrome)){await Promise.race([new Promise(r=>chrome.on('exit',r)),wait(3000)]);if(live.has(chrome))chrome.kill()}for(let i=0;i<10;i++)try{fs.rmSync(dir,{recursive:true,force:true});break}catch{await wait(300)}console.log(out.join('\n'))}}

server.listen(0,'127.0.0.1',async()=>{const url=`http://127.0.0.1:${server.address().port}/`,left=[...PAIRS],many=Math.max(1,Math.min(left.length,Math.floor(os.cpus().length/3),Math.floor(os.freemem()/2.5e9)));
  // one browser per pairing, side by side if the computer has the room
  await Promise.all(Array.from({length:many},async()=>{while(left.length)await test(left.shift(),url)}));
  console.log(failed?`\n${failed} of ${checked} checks failed`:`\nAll ${checked} checks passed`);process.exit(failed?1:0)});
