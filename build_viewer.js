// Packs Three.js, the glTF loader and mech.glb into one double-clickable viewer.html.  node build_viewer.js
const fs=require('fs'),p=require('path'),L=p.join(__dirname,'lib/three/'),r=f=>fs.readFileSync(f,'utf8');
let t=r(L+'three.module.min.js');const i=t.lastIndexOf('export{'),n=t.slice(i+7,t.lastIndexOf('}')).split(',').map(s=>{const[a,b]=s.trim().split(' as ');return(b||a)+':'+a});
t='const THREE=(()=>{'+t.slice(0,i)+'return{'+n.join(',')+'}})();';
let g=r(L+'addons/loaders/GLTFLoader.js').replace(/import\s*{([^}]*)}\s*from\s*'three';/,(m,a)=>`const {${a}}=THREE;`).replace(/import\s*{[^}]*}\s*from\s*'\.\.\/utils[^;]*;/,'const toTrianglesDrawMode=g=>g;').replace(/export\s*{\s*GLTFLoader\s*};?/,'return GLTFLoader;');
g='const GLTFLoader=(()=>{'+g+'})();';const b=fs.readFileSync(p.join(__dirname,'mech.glb')).toString('base64');
fs.writeFileSync(p.join(__dirname,'viewer.html'),r(p.join(__dirname,'viewer.src.html')).replace('/*THREE*/',()=>t).replace('/*LOADER*/',()=>g).replace('/*GLB*/',()=>b));
