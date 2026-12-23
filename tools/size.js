// Where do the megabytes of game.html go, and what does each way of making it smaller save? Every way is tried on a copy in memory that really loads and plays; the game itself is not changed.
// Writes tools/reports/size.md and close-up pictures.      node build_game.js && node tools/size.js        (--only zip,half tries just those and writes no report)
const fs=require('fs'),path=require('path'),http=require('http'),zlib=require('zlib'),{sideBySide,browser,stop}=require('./browser.js'),{KIND,FOUND}=require('./browsers.js');
const PAGE=path.join(__dirname,'..','game.html'),OUT=path.join(__dirname,'reports'),PICS=path.join(OUT,'size');if(!fs.existsSync(PAGE))stop('Run node build_game.js first');
const html=fs.readFileSync(PAGE,'utf8'),IDS=['glb','glb2','pil'],spot=id=>{const tag=`<script id="${id}" type="text/plain">`,a=html.indexOf(tag)+tag.length;if(a<tag.length)stop('No model "'+id+'" in game.html');return[a,html.indexOf('</script>',a)]};
const ONLY=process.argv.includes('--only')&&process.argv.at(-1),t0=Date.now(),log=m=>console.error(`${Math.round((Date.now()-t0)/1000)} s  ${m}`),mb=n=>(n/1e6).toFixed(1),gz=b=>zlib.gzipSync(b,{level:6}).length,squeeze=b=>zlib.deflateRawSync(b,{level:9});

// ---- a model file, taken apart into numbers and put together again
const WIDE={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},MANY={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function open(b){const n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);return{j,views:j.bufferViews.map(v=>bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength))}}
function close({j,views}){j=structuredClone(j);let off=0;const out=[];views.forEach((d,i)=>{Object.assign(j.bufferViews[i],{byteOffset:off,byteLength:d.length});const pad=(4-d.length%4)%4;out.push(d,Buffer.alloc(pad));off+=d.length+pad});j.buffers=[{byteLength:off}];let s=Buffer.from(JSON.stringify(j));s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]);const h=Buffer.alloc(20),k=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+s.length+off,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);k.writeUInt32LE(off);k.write('BIN\0',4);return Buffer.concat([h,s,k,...out])}
const kindOf=(j,i)=>{if((j.images||[]).some(m=>m.bufferView==i))return'pictures';for(const m of j.meshes)for(const p of m.primitives){if(j.accessors[p.indices].bufferView==i)return'triangles';for(const k in p.attributes)if(j.accessors[p.attributes[k]].bufferView==i)return{POSITION:'positions',NORMAL:'normals',TEXCOORD_0:'picture coordinates'}[k]||k}return'other'};
// rounds positions to a grid (metres)
function round({j,views},grid){j=structuredClone(j);views=views.map((v,i)=>{if(kindOf(j,i)!='positions')return v;const a=j.accessors.find(a=>a.bufferView==i);if(a.componentType!=5126)return v;const d=Buffer.from(v);a.min=[9e9,9e9,9e9];a.max=[-9e9,-9e9,-9e9];for(let k=0;k<d.length/4;k++){d.writeFloatLE(Math.round(d.readFloatLE(k*4)/grid)*grid,k*4);const x=d.readFloatLE(k*4);a.min[k%3]=Math.min(a.min[k%3],x);a.max[k%3]=Math.max(a.max[k%3],x)}return d});return{j,views}}
// the same numbers in an order that compresses well: only the step from one to the next, low and high bytes apart. Positions as whole steps of the grid, or untouched when there is no grid
function arrange({j,views},grid){const how=views.map((d,i)=>{const k=kindOf(j,i),a=j.accessors.find(a=>a.bufferView==i);if(!a)return{n:d.length};let c=MANY[a.type],w=WIDE[a.componentType],f=0,x=[];
    if(a.componentType==5126&&grid){if(k!='positions')return{n:d.length};const lo=[0,1,2].map(q=>Math.round(a.min[q]/grid));for(let i=0;i<a.count*3;i++)x.push(Math.round(d.readFloatLE(i*4)/grid)-lo[i%3]);f=lo;w=x.every(v=>v<65536)?2:4}
    else{const s=j.bufferViews[i].byteStride;if(s)c=s/w;for(let i=0;i<d.length/w;i++)x.push(d.readUIntLE(i*w,w))}
    const half=2**(8*w-1),full=2*half,o=Buffer.alloc(x.length*w),n=x.length;for(let q=0;q<c;q++)for(let i=q,last=0,r=n/c*q;i<n;i+=c,r++){let e=((x[i]-last)%full+full)%full;last=x[i];e=e<half?e*2:(full-e)*2-1;for(let b=0;b<w;b++)o[b*n+r]=Math.floor(e/256**b)&255}
    return{n:o.length,c,w,f,o}});const head=Buffer.from(JSON.stringify({j:{...j},grid,how:how.map(({o,...h})=>h)})),l=Buffer.alloc(4);l.writeUInt32LE(head.length);return Buffer.concat([l,head,...how.map((h,i)=>h.o||views[i])])}

// ---- the other half of that, in the page. Written as real functions, sent over as text
const PARSE='function parse(id){',unzip=async u=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
const from64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const from7=s=>{const u=new Uint8Array(Math.floor(s.length*7/8));let a=0,n=0,o=0;for(let i=0;i<s.length;i++){a=a<<7|s.charCodeAt(i)&127;n+=7;if(n>=8&&o<u.length){n-=8;u[o++]=a>>n;a&=(1<<n)-1}}return u};
const unarrange=u=>{const n=new DataView(u.buffer).getUint32(0,true),{j,grid,how}=JSON.parse(new TextDecoder().decode(u.subarray(4,4+n))),out=[];let at=4+n,off=0;how.forEach((h,i)=>{let d=u.slice(at,at+h.n);at+=h.n;
    if(h.w){const{c,w,f}=h,m=h.n/w,x=w==4?new Uint32Array(m):w==2?new Uint16Array(m):new Uint8Array(m);for(let q=0;q<c;q++)for(let i=q,last=0,r=m/c*q;i<m;i+=c,r++){let e=0;for(let b=w-1;b>=0;b--)e=e*256+d[b*m+r];last+=e%2?-(e+1)/2:e/2;x[i]=last}
      if(f){const y=new Float32Array(m);for(let i=0;i<m;i++)y[i]=(x[i]+f[i%3])*grid;d=new Uint8Array(y.buffer)}else d=new Uint8Array(x.buffer)}
    Object.assign(j.bufferViews[i],{byteOffset:off,byteLength:d.length});out.push([off,d]);off+=d.length+3&~3});j.buffers=[{byteLength:off}];
  const s=new TextEncoder().encode(JSON.stringify(j)),l=s.length+3&~3,g=new Uint8Array(28+l+off),v=new DataView(g.buffer);g.fill(32,20,20+l);g.set(s,20);v.setUint32(0,0x46546C67,true);v.setUint32(4,2,true);v.setUint32(8,g.length,true);v.setUint32(12,l,true);v.setUint32(16,0x4E4F534A,true);v.setUint32(20+l,off,true);v.setUint32(24+l,0x4E4942,true);for(const[o,d]of out)g.set(d,28+l+o);return g};
const to7=b=>{let s='',a=0,n=0;const put=v=>s+=String.fromCharCode(v==0||v==13||v==60?v+128:v);for(const x of b){a=a<<8|x;n+=8;while(n>=7){n-=7;put(a>>n);a&=(1<<n)-1}}if(n)put(a<<7-n);return s};
// builds the copy: models {glb,glb2,pil} as they are in memory, stored one of these ways
function pack(models,{zip,order,seven,files},grid){const extra={};let page='',from=0;const cut=IDS.map(id=>[id,...spot(id)]).sort((a,b)=>a[1]-b[1]);for(const[id,a,b]of cut){let d=order&&id!='pil'?arrange(models[id],grid):close(models[id]);if(zip)d=squeeze(d);page+=html.slice(from,a);if(files){extra[id+'.bin']=d;page+='separate file '.repeat(20)}else page+=seven?to7(d):d.toString('base64');from=b}page+=html.slice(from);
  if(zip||files){if(page.split(PARSE).length!=2)stop('parse() in the game changed, tools/size.js has to follow');page=page.replace(PARSE,()=>`const unzip=${unzip},from64=${from64},from7=${from7},unarrange=${unarrange};async function parse(id){const s=$(id).textContent;$(id).textContent='';let u=${files?"new Uint8Array(await(await fetch(id+'.bin')).arrayBuffer())":seven?'from7(s)':'from64(s.trim())'};${zip?'u=await unzip(u);':''}${order?"if(id!='pil')u=unarrange(u);":''}return new Promise((ok,no)=>new GLTFLoader().parse(u.buffer,'',g=>ok(g.scene),no))}\nfunction parseOld(id){`)}
  return{page:Buffer.from(page),extra}}

// a copy with a stopwatch in it: what the time until the title page goes into
function clocked(){let p=html;const put=(a,b)=>{if(p.split(a).length!=2)stop('the game changed, tools/size.js has to follow: '+a.slice(0,40));p=p.replace(a,()=>b)},mk=n=>`mk(${JSON.stringify(n)});`;p=p.replace('<script>',()=>`<script>window.MK=[];window.LT=performance.now();window.mk=n=>{const t=performance.now();MK.push([n,t-LT]);LT=t};${mk('page received')}</script><script>`);
  put('const detailMap=',mk('code, map and effects')+'const detailMap=');put('\nfunction detail(m)','\n'+mk('painting the scratch and chip texture')+'function detail(m)');put('load().then(()=>{',mk('rest of the code')+'load().then(()=>{'+'');put('bay=makeHangar(',mk('unpacking the models and their pictures')+'bay=makeHangar(');put("build(PICK.me,PICK.foe);state='title'",mk('hangar')+"build(PICK.me,PICK.foe);"+mk('arena machines: the rest')+"state='title'");
  put('hud.setBody?.(portrait(m));','mk("arena machines: the rest");hud.setBody?.(portrait(m));mk("small picture of the mech for the display");');put('fx.warm?.(R,cam);R.compile(S,cam)}','mk("arena machines: the rest");fx.warm?.(R,cam);R.compile(S,cam);mk("preparing effects and materials on the graphics card")}');return Buffer.from(p)}

// ---- the same scenes every time, straight from the graphics card
const SAME=()=>{window.redice=()=>{let a=7;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};redice();const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name=='loop'?0:r(f);let c=0;performance.now=()=>c+=.01};      // same dice, same clock, and the game's own loop never starts
const SCENES=async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/dev.js';s.onload=ok;s.onerror=no;document.head.append(s)});const gl=R.getContext(),shot=async name=>{const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,b=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);
      const c=new OffscreenCanvas(w,h),g=c.getContext('2d'),i=new ImageData(new Uint8ClampedArray(b.buffer),w,h);for(let k=3;k<b.length;k+=4)i.data[k]=255;g.putImageData(i,0,0);const o=new OffscreenCanvas(560,420),q=o.getContext('2d');q.translate(0,420);q.scale(1,-1);q.drawImage(c,w/2-280,h/2-210,560,420,0,0,560,420);const j=new Uint8Array(await(await o.convertToBlob({type:'image/jpeg',quality:.88})).arrayBuffer());
      await fetch('shot?'+encodeURIComponent(name),{method:'POST',body:b});await fetch('crop?'+encodeURIComponent(name),{method:'POST',body:j})};
  const near=(m,x,y,z,ly,f=42)=>{m.g.updateMatrixWorld(true);const q=new T.PerspectiveCamera(f,innerWidth/innerHeight,.05,300),c=m.J.torso;q.position.copy(c.localToWorld(V3(x,y,z)));q.lookAt(c.localToWorld(V3(0,ly,0)));q.updateMatrixWorld();R.render(S,q)};
  redice();enter();for(const k of['first','light']){look=k;show(k);bay.focus(k);for(let i=0;i<240;i++)hangar(1/60);await shot('hangar, '+k)}
  for(const k of['first','light']){redice();jobs.length=0;state='ready';build(k,k);$('title').hidden=$('pick').hidden=true;fight(-2);R.render(S,cam);await shot('fight, '+k);me.g.visible=false;near(foe,1.4,2.2,5,1.2);await shot('close, '+k);near(foe,.5,1.9,3.1,1.5,30);await shot('very close, '+k);me.g.visible=true}
  redice();build('first','first');beat(true);begin(me,'rip',foe);till(()=>!me.job);run(.5);R.render(S,cam);await shot('hatch open');return errs.length?errs.join(' | '):''};

const pages={},shots={},crops={};const server=http.createServer((q,a)=>{const[p,s='']=q.url.split('?'),[,id,f]=p.split('/');if(q.method=='POST'){const c=[];q.on('data',d=>c.push(d));q.on('end',()=>{((f=='shot'?shots:crops)[id]??={})[decodeURIComponent(s)]=Buffer.concat(c);a.end()});return}
  const b=p=='/dev.js'?fs.readFileSync(path.join(__dirname,'dev.js')):p=='/blank'?Buffer.from('<!doctype html><title>x</title>'):f=='game.html'?pages[id]?.page:pages[id]?.extra?.[f];if(p.endsWith('favicon.ico')){a.writeHead(204);return a.end()}if(!b){a.writeHead(404);return a.end()}a.writeHead(200,{'Content-Type':f=='game.html'||p=='/blank'?'text/html; charset=utf-8':f?.endsWith('.webp')?'image/webp':p.endsWith('.js')?'text/javascript':'application/octet-stream','Cache-Control':'no-store'});a.end(b)});
const TITLE=`typeof state!='undefined'&&state=='title'`,wait=ms=>new Promise(r=>setTimeout(r,ms));async function title(p,id){const t=Date.now();while(!await p.run(TITLE).catch(()=>false)){if(Date.now()-t>90000)throw new Error(id+' never got to the title page');await wait(25)}return(Date.now()-t)/1000}

server.listen(0,'127.0.0.1',async()=>{const base=`http://127.0.0.1:${server.address().port}/`,M={};for(const id of IDS){const[a,b]=spot(id);M[id]=open(Buffer.from(html.slice(a,b).trim(),'base64'))}
  // the pictures again, smaller or stronger compressed, made by the browser
  const want=[],mechs=['glb','glb2'];pages.img={extra:{}};for(const id of mechs)M[id].j.images.forEach((m,i)=>pages.img.extra[`${id}-${i}.webp`]=M[id].views[m.bufferView]);const colour=m=>/color/.test(m.name);
  const PIC={q80:[1,.8],q60:[1,.6],half:[.5,.85],quarter:[.25,.85]},done={};for(const v in PIC)for(const id of mechs)M[id].j.images.forEach((m,i)=>want.push([v,id,i]));
  await sideBySide([0,1,2],async part=>browser(base,async p=>{await p.send('Page.navigate',{url:base+'blank'});await wait(400);for(let i=part;i<want.length;i+=3){const[v,id,k]=want[i],[s,q]=PIC[v];done[v+id+k]=Buffer.from(await p.run(`(async()=>{const b=await createImageBitmap(await(await fetch('/img/${id}-${k}.webp')).blob()),c=new OffscreenCanvas(b.width*${s},b.height*${s}),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(b,0,0,c.width,c.height);const u=new Uint8Array(await(await c.convertToBlob({type:'image/webp',quality:${q}})).arrayBuffer());let s='';for(let i=0;i<u.length;i+=9000)s+=String.fromCharCode(...u.subarray(i,i+9000));return btoa(s)})()`),'base64')}}),3);log('pictures made');
  const pics=(m,v,which=()=>true)=>{const r={...m};for(const id of mechs){const views=[...m[id].views];m[id].j.images.forEach((x,i)=>{if(which(x))views[x.bufferView]=done[v+id+i]});r[id]={...m[id],views}}return r};
  const shape=grid=>({...M,glb:round(M.glb,grid),glb2:round(M.glb2,grid)});
  const Z={zip:1},O={zip:1,order:1};
  // name, what it is, models, how stored, grid, time it
  const S7={...O,seven:1},WAYS=[['today','As it is now',M,{},0,1],
    ['zip','Compress the models inside the page',M,Z],['seven','Compress them, and store them as 7-bit text instead of base64',M,{...Z,seven:1}],['exact','Compress them, with their numbers put in a better order first',M,O],
    ['mm01','Better order, positions rounded to 0.1 mm',shape(1e-4),O,1e-4],['mm2','Better order, positions rounded to 2 mm',shape(.002),O,.002],['mm5','Better order, positions rounded to 5 mm',shape(.005),O,.005],
    ['q80','Pictures at quality 80, same size',pics(M,'q80'),{}],['q60','Pictures at quality 60, same size',pics(M,'q60'),{}],['orm','Only the roughness and metal pictures half size (1024)',pics(M,'half',m=>!colour(m)),{}],['half','All mech pictures half size (colour 2048, the others 1024)',pics(M,'half'),{},0,1],['quarter','All mech pictures quarter size',pics(M,'quarter'),{}],
    ['files','Models as separate compressed files next to the page',M,{files:1,zip:1}],['files2','Separate files, better order',M,{files:1,...O}],
    ['safe','Together: better order, 7-bit text',M,S7,0,1],['safe80','Together: better order, 7-bit text, pictures at quality 80',pics(M,'q80'),S7],['small','Together: better order, 7-bit text, all pictures half size',pics(M,'half'),S7]].map(([id,what,m,how,grid,time])=>({id,what,m,how,grid,time})).filter(w=>!ONLY||w.id=='today'||ONLY.split(',').includes(w.id));
  for(const w of WAYS){pages[w.id]=pack(w.m,w.how,w.grid);const all=[pages[w.id].page,...Object.values(pages[w.id].extra)];w.file=all.reduce((s,b)=>s+b.length,0);w.wire=gz(all[0])+all.slice(1).reduce((s,b)=>s+b.length,0);w.fail=[]}pages.again=pages.today;pages.clock={page:clocked()};log('copies built');
  const look=async id=>browser(base,async p=>{await p.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});await p.send('Page.enable');await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`(${SAME})()`});await p.send('Page.navigate',{url:base+id+'/game.html'});await title(p,id);const e=await p.run(`(${SCENES})()`);if(e||p.errors.length)throw new Error(e+' '+p.errors.join(' | '));log('looked at '+id)});
  await look('today');const cmp=(a,b)=>{let any=0,see=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));if(d)any++;if(d>12)see++}return[any*400/a.length,see*400/a.length]};
  await sideBySide(['again',...WAYS.slice(1).map(w=>w.id)],async id=>{const w=WAYS.find(w=>w.id==id)||{};try{await look(id);w.diff=Object.fromEntries(Object.keys(shots.today).map(k=>[k,cmp(shots.today[k],shots[id][k])]))}catch(e){(w.fail??=[]).push(e.message)}if(id=='again')WAYS[0].diff=w.diff;delete shots[id]},4);
  const clock={};if(!ONLY)for(const b of['Chrome','Firefox'])if(FOUND[b])await KIND[b](FOUND[b])(base+'clock/',async p=>{await p.go([1920,1080],'');await title(p,'clock');await p.run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{R.getContext().finish();mk("first picture of the hangar");r(1)})))');clock[b]={};for(const[n,t]of await p.run('MK'))clock[b][n]=(clock[b][n]||0)+t}).catch(e=>clock[b]={error:e.message});console.log(clock);
  if(!ONLY)for(const w of WAYS.filter(w=>w.time))for(const b of['Chrome','Firefox'])if(FOUND[b])await KIND[b](FOUND[b])(base+w.id+'/',async p=>{const t=[];for(let i=0;i<2;i++){await p.go([1920,1080],'');t.push(await title(p,w.id))}(w.open??={})[b]=Math.min(...t);log(`${w.id} opens in ${t.map(x=>x.toFixed(1))} s, ${b}`)}).catch(e=>w.fail.push(b+': '+e.message));
  for(const w of WAYS)if(w.diff){const v=Object.entries(w.diff),top=v.reduce((a,b)=>b[1][1]>a[1][1]?b:a);w.any=v.reduce((s,x)=>s+x[1][0],0)/v.length;w.see=v.reduce((s,x)=>s+x[1][1],0)/v.length;w.top=top[1][1];w.where=top[0]}
  const pc=x=>x==0?'0':x<.01?'under 0.01':x.toFixed(2),now=WAYS[0];if(ONLY){for(const w of WAYS)console.log(w.id.padEnd(8),mb(w.file),mb(w.wire),w.diff?`any ${pc(w.any)} visible ${pc(w.see)} worst ${pc(w.top)} ${w.where}`:'',w.fail.join(' '));process.exit(0)}
  // what everything weighs
  const NAMES={glb:'First mech',glb2:'Light mech',pil:'Pilot'},rows=[];let models=0;for(const id of IDS){const[a,b]=spot(id),all=b-a,q={};models+=all;M[id].views.forEach((d,i)=>{const k=kindOf(M[id].j,i);(k=='pictures'?rows:null)?.push([`${NAMES[id]}: picture \`${M[id].j.images.find(m=>m.bufferView==i).name}\``,d.length*4/3]);if(k!='pictures')q[k]=(q[k]||0)+d.length*4/3});for(const k in q)rows.push([`${NAMES[id]}: ${k}`,q[k]])}
  const three=fs.statSync(path.join(__dirname,'..','lib/three/three.module.min.js')).size;rows.push(['Three.js',three],["The game's own code, page and loader",html.length-models-three]);rows.sort((a,b)=>b[1]-a[1]);const big=rows.filter(r=>r[1]>=1e5),rest=rows.filter(r=>r[1]<1e5).reduce((s,r)=>s+r[1],0);
  fs.rmSync(PICS,{recursive:true,force:true});fs.mkdirSync(PICS,{recursive:true});const pic=w=>w.id=='today'||w.see>=.05&&crops[w.id];for(const w of WAYS)if(pic(w))fs.writeFileSync(path.join(PICS,w.id+'.jpg'),crops[w.id]['close, first']);
  const B=Object.keys(clock).filter(b=>!clock[b].error),steps=[...new Set(B.flatMap(b=>Object.keys(clock[b])))],sum=b=>Object.values(clock[b]).reduce((s,x)=>s+x,0);
  const md=`# Where do the 34 MB go?

Made by \`node tools/size.js\` (build the game first). Nothing in the game was changed: every way below was tried on a copy that really loads and plays.

**Two sizes matter.** The file is ${mb(now.file)} MB. GitHub compresses pages while sending them, so somebody who plays the web version downloads about ${mb(now.wire)} MB.

## What everything weighs

| Part | MB in the page |
|---|---|
${big.map(([n,b])=>`| ${n} | ${(b/1e6).toFixed(2)} |`).join('\n')}
| Everything else | ${(rest/1e6).toFixed(2)} |

The models are stored as text (base64), which makes them a third bigger than they are. That is ${mb(models/4)} MB of the page.

## Ways to make it smaller, biggest saving first

| Way | File, MB | Saves in the file, MB | Saves in the download, MB | Visibly changed pixels, % | Worst scene, % | Changed at all, % | Picture |
|---|---|---|---|---|---|---|---|
${WAYS.slice(1).sort((a,b)=>a.file-b.file).map(w=>`| ${w.what} | ${mb(w.file)} | ${mb(now.file-w.file)} | ${mb(now.wire-w.wire)} | ${w.fail.length?'**did not work: '+w.fail.join(' ').slice(0,200)+'**':`${pc(w.see)} | ${pc(w.top)}${w.top?' ('+w.where+')':''} | ${pc(w.any)}`} | ${pic(w)?`[close-up](size/${w.id}.jpg)`:''} |`).join('\n')}

- Compare the close-ups with [how it looks now](size/today.jpg).
- **Changed pixels**: ${Object.keys(now.diff).length} scenes at 1920 x 1080 (hangar, fight, close and very close to both mechs, open hatch), the same moment every time. "Visibly" means more than 12 of 255 steps in red, green or blue. Two pictures of today's page differ by ${pc(now.see)}% visibly and ${pc(now.any)}% at all, so what the table shows comes from the change.
- **7-bit text** uses the characters of the page better than base64, but the result is not readable text any more. It helps the file and not the download.
- **Separate files** no longer open by double-clicking \`game.html\`: a browser refuses to read files next to a page from the disk. It only suits the web version.
- The pictures were compressed a second time here. Made again from Blender they would look slightly better at the same size.
- All of these need a few more lines in \`parse()\` in \`game.src.html\`, except the ones that only change pictures. \`tools/size.js\` has working code for them.

## Why it opens slowly

Not because of its size, once it is downloaded. Time until the title page, opened from this computer, best of two:

| | ${B.join(' | ')} |
|---|${B.map(()=>'---|').join('')}
${WAYS.filter(w=>w.open).map(w=>`| ${w.what} | ${B.map(b=>w.open[b]?.toFixed(1)+' s').join(' | ')} |`).join('\n')}

Where the time goes until the hangar is on the screen, today's page opened for the first time:

| Step | ${B.join(' | ')} |
|---|${B.map(()=>'---|').join('')}
${steps.map(n=>`| ${n} | ${B.map(b=>((clock[b][n]||0)/1000).toFixed(2)+' s').join(' | ')} |`).join('\n')}
| **Together** | ${B.map(b=>(sum(b)/1000).toFixed(1)+' s').join(' | ')} |

The last two steps are the slow part, and they happen on the graphics card: most likely the browser preparing every material and loading the mech pictures before it can draw. Packing the models does not help there; smaller pictures help a little. Firefox was measured hidden. Over the internet the download comes on top, and there a smaller page helps directly: at 50 Mbit a second ${mb(now.wire)} MB take about ${Math.round(now.wire*8/5e7)} s.
`;
  fs.writeFileSync(path.join(OUT,'size.md'),md);console.log(md);console.log(`Took ${Math.round((Date.now()-t0)/1000)} s`);process.exit(0)});
