// Packs Three.js, the mech, the pilot and the game scripts into one double-clickable game.html.  node build_game.js
const fs=require('fs'),p=require('path'),L=p.join(__dirname,'lib/three/'),r=f=>fs.readFileSync(f,'utf8'),here=f=>p.join(__dirname,f),opt=f=>fs.existsSync(here(f))?r(here(f)):'';
let t=r(L+'three.module.min.js');const i=t.lastIndexOf('export{'),n=t.slice(i+7,t.lastIndexOf('}')).split(',').map(s=>{const[a,b]=s.trim().split(' as ');return(b||a)+':'+a});
t='const THREE=(()=>{'+t.slice(0,i)+'return{'+n.join(',')+'}})();';
let g=r(L+'addons/loaders/GLTFLoader.js').replace(/import\s*{([^}]*)}\s*from\s*'three';/,(m,a)=>`const {${a}}=THREE;`).replace(/import\s*{[^}]*}\s*from\s*'\.\.\/utils[^;]*;/,'const toTrianglesDrawMode=g=>g;').replace(/export\s*{\s*GLTFLoader\s*};?/,'return GLTFLoader;');
g='const GLTFLoader=(()=>{'+g+'})();';const b64=f=>fs.existsSync(here(f))?fs.readFileSync(here(f)).toString('base64'):'';
const v=r(here('viewer.src.html')),moves=v.slice(v.indexOf('const GUARD={'),v.indexOf('let act=null,queue'));      // the attacks live in one place: the viewer
// smaller mech: normals as signed bytes and texture coordinates as 16-bit (standard KHR_mesh_quantization), same shapes and textures
function slim(b){const n=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+n)),bin=b.slice(28+n),kind={};for(const m of j.meshes)for(const q of m.primitives){kind[q.attributes.NORMAL]='n';kind[q.attributes.TEXCOORD_0]='t'}
  const views=j.bufferViews.map(v=>({v,d:bin.slice(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)}));
  j.accessors.forEach((a,i)=>{const k=kind[i];if(!k||a.componentType!=5126||a.byteOffset||j.accessors.filter(c=>c.bufferView==a.bufferView).length>1)return;const w=views[a.bufferView],s=w.d,o=Buffer.alloc(a.count*4),N=k=='n'?3:2,f=[];for(let x=0;x<a.count*N;x++)f.push(s.readFloatLE(x*4));if(k=='t'&&f.some(x=>x<0||x>1))return;
    for(let e=0;e<a.count;e++)for(let c=0;c<N;c++)k=='n'?o.writeInt8(Math.max(-127,Math.min(127,Math.round(f[e*3+c]*127))),e*4+c):o.writeUInt16LE(Math.round(f[e*2+c]*65535),e*4+c*2);
    a.componentType=k=='n'?5120:5123;a.normalized=true;delete a.min;delete a.max;w.d=o;if(k=='n')w.v.byteStride=4});
  let off=0;const out=[];for(const w of views){w.v.byteOffset=off;w.v.byteLength=w.d.length;const pad=(4-w.d.length%4)%4;out.push(w.d,Buffer.alloc(pad));off+=w.d.length+pad}
  j.buffers=[{byteLength:off}];for(const k of['extensionsUsed','extensionsRequired'])j[k]=[...new Set([...(j[k]||[]),'KHR_mesh_quantization'])];let s=Buffer.from(JSON.stringify(j));s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]);
  const h=Buffer.alloc(20),h2=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+s.length+off,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);h2.writeUInt32LE(off);h2.write('BIN\0',4);return Buffer.concat([h,s,h2,...out])}
// every mech_1.js, mech_2.js ... goes in, and each model they name once, however many share it
const mechs=fs.readdirSync(__dirname).filter(f=>/^mech_\d+\.js$/.test(f)).sort((a,b)=>a.match(/\d+/)-b.match(/\d+/)).map(f=>r(here(f))),models=[...new Set(mechs.flatMap(s=>[...s.matchAll(/\bmodel:'([^']+)'/g)].map(m=>m[1])))].map(f=>[f,slim(fs.readFileSync(here(f))).toString('base64')]);
const parts={THREE:t,LOADER:g,MODELS:models.map(([f,d])=>`<script id="glb-${f}" type="text/plain">${d}</script>`).join(''),PILOT:b64('pilot.glb'),FX:opt('game_fx.js'),SOUND:opt('game_sound.js'),HUD:opt('game_hud.js'),KIT:r(here('game_mech.js')).replace('/*MOVES*/',()=>moves).replace('/*MECHS*/',()=>mechs.join('\n'))};
let out=r(here('game.src.html'));for(const k in parts)out=out.replace(k=='MODELS'?'<!--MODELS-->':`/*${k}*/`,()=>parts[k]);fs.writeFileSync(here('game.html'),out);
console.log('game.html',(out.length/1e6).toFixed(1)+' MB, models: '+models.map(([f,d])=>f+' '+(d.length/1e6).toFixed(1)).join(', '),Object.entries(parts).filter(([,x])=>!x).map(([k])=>'missing '+k).join(' '));
