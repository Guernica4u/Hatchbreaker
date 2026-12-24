// Opens the built game in a hidden browser, for test.js and balance.js. Needs Node 22 or newer and Chrome, Edge or Chromium (or its path in the variable CHROME).
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const stop=m=>{console.error(m);process.exit(2)},wait=ms=>new Promise(r=>setTimeout(r,ms));
if(typeof WebSocket=='undefined')stop('This needs Node 22 or newer, you have '+process.version);
const live=new Set();process.on('exit',()=>{for(const c of live)c.kill()});process.on('SIGINT',()=>process.exit(130));
function findBrowser(){const e=process.env,list=[e.CHROME];for(const d of[e.PROGRAMFILES,e['PROGRAMFILES(X86)'],e.LOCALAPPDATA])if(d)list.push(d+'/Google/Chrome/Application/chrome.exe',d+'/Microsoft/Edge/Application/msedge.exe');
  list.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/microsoft-edge');return list.find(f=>f&&fs.existsSync(f))||stop('No Chrome or Edge found. Put its path in the variable CHROME')}

// a small web server for the game file and the helpers. Gives back its address
const serve=file=>{if(!fs.existsSync(file))stop('No such file: '+file+'. Run node build_game.js first');
  const server=http.createServer((q,r)=>{const u=q.url.split('?')[0],f={'/game.html':file,'/dev.js':path.join(__dirname,'dev.js')}[u];if(!f){r.writeHead(u=='/favicon.ico'?204:404);return r.end()}r.writeHead(200,{'Content-Type':u.endsWith('js')?'text/javascript':'text/html; charset=utf-8'});fs.createReadStream(f).pipe(r)});
  return new Promise(r=>server.listen(0,'127.0.0.1',()=>r(`http://127.0.0.1:${server.address().port}/`)))};

// does the jobs side by side, one browser each, as many at once as the computer has room for
const sideBySide=async(jobs,work,most=99)=>{const left=[...jobs],many=Math.max(1,Math.min(left.length,most,Math.floor(os.cpus().length/3),Math.floor(os.freemem()/1.6e9)));await Promise.all(Array.from({length:many},async()=>{while(left.length)await work(left.shift())}))};

// a hidden browser of its own, given to use(page). page.load('first/light') opens a pairing, page.run(code) runs code in it, page.errors collects what went wrong
async function browser(url,use,{exe,flags=[]}={}){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mechtest-'));let chrome;try{
  chrome=spawn(exe||findBrowser(),['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--no-default-browser-check','--mute-audio','--window-size=1280,720','--enable-unsafe-swiftshader','--disable-background-timer-throttling',...flags,'about:blank'],{stdio:'ignore'});
  live.add(chrome);let gone=false;chrome.on('exit',()=>{gone=true;live.delete(chrome)});chrome.on('error',()=>{gone=true;live.delete(chrome)});
  const portFile=path.join(dir,'DevToolsActivePort');for(let i=0;!fs.existsSync(portFile)||!fs.readFileSync(portFile,'utf8').includes('\n');i++){if(gone||i>150)throw new Error('the browser did not start');await wait(200)}
  const port=fs.readFileSync(portFile,'utf8').split('\n')[0],tab=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type=='page');
  const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=()=>no(new Error('no connection to the browser'))});
  let n=0,loads=0;const errors=[],open=new Map(),drop=why=>{for(const p of open.values())p.no(new Error(why));open.clear()};
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=open.get(m.id);open.delete(m.id);if(!p)return;return m.error?p.no(new Error(m.error.message)):p.ok(m.result)}
    if(m.method=='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push((d.exception?.description||d.text).split('\n').slice(0,2).join(' '))}
    if(m.method=='Runtime.consoleAPICalled'&&m.params.type=='error')errors.push('console: '+m.params.args.map(a=>a.value??a.description??'').join(' ').split('\n')[0].slice(0,300));
    if(m.method=='Log.entryAdded'&&m.params.entry.level=='error')errors.push(m.params.entry.text+' '+(m.params.entry.url||''));
    if(m.method=='Inspector.targetCrashed')drop('the page crashed')};
  ws.onclose=()=>drop('the browser closed');
  const send=(method,params={})=>new Promise((ok,no)=>{open.set(++n,{ok,no});ws.send(JSON.stringify({id:n,method,params}))});
  // gives up after `limit` s, so a loop that never ends is an error and not a tool that hangs
  const run=async(code,limit=180)=>{let t;const late=new Promise((_,no)=>t=setTimeout(()=>{send('Runtime.terminateExecution').catch(()=>{});no(new Error(`no answer after ${limit} s`))},limit*1000));
    try{const r=await Promise.race([send('Runtime.evaluate',{expression:code,awaitPromise:true,returnByValue:true}),late]);if(r.exceptionDetails)throw new Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text).split('\n').slice(0,3).join(' '));return r.result.value}finally{clearTimeout(t)}};
  const load=async pair=>{const[a,b]=pair.split('/');errors.length=0;
    // a new address before the #, or a second load would only jump within the page
    await send('Page.navigate',{url:`${url}game.html?${++loads}#me=${a}&foe=${b}`});
    if(!await run(`new Promise(r=>{const t=Date.now(),f=()=>{let s='load';try{s=state}catch{}if(s!='load')r(true);else if(Date.now()-t>90000||document.getElementById('go')?.textContent.startsWith('Could not load'))r(false);else setTimeout(f,100)};f()})`,120))throw new Error('the game never got to its title page');
    await run(`new Promise((ok,no)=>{const s=document.createElement('script');s.src='/dev.js';s.onload=()=>ok();s.onerror=()=>no(new Error('dev.js did not load'));document.head.append(s)})`);
    const got=await run(`(LIT?'light':'first')+'/'+(FLIT?'light':'first')`);if(got!=pair)throw new Error('the page shows '+got)};
  for(const d of['Runtime','Log','Page','Inspector'])await send(d+'.enable');
  await use({run,load,errors,send});await send('Browser.close').catch(()=>{});
}finally{if(live.has(chrome)){await Promise.race([new Promise(r=>chrome.on('exit',r)),wait(3000)]);if(live.has(chrome))chrome.kill()}for(let i=0;i<10;i++)try{fs.rmSync(dir,{recursive:true,force:true});break}catch{await wait(300)}}}
module.exports={serve,sideBySide,browser,stop,PAIRS:['first/first','first/light','light/first','light/light']};
