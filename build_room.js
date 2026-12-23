// Packs the light mech, the pilot and Three.js into light_room.html, a stand-alone test room.  node build_room.js
// Uses the packing steps of build_game.js, without running its last lines, so there is one copy of them.
const fs=require('fs'),p=require('path'),src=fs.readFileSync(p.join(__dirname,'build_game.js'),'utf8'),cut=src.indexOf('const parts={');
if(cut<0)throw Error('build_game.js changed: "const parts={" not found');
const {t,g,slim,here,r,b64}=new Function('require','__dirname',src.slice(0,cut)+'return{t,g,slim,here,r,b64}')(require,__dirname);
const parts={LIGHT:r(here('game_light.js')),THREE:t,LOADER:g,GLB:slim(fs.readFileSync(here('mech_light.glb'))).toString('base64'),PILOT:b64('pilot.glb')};let out=r(here('light_room.src.html'));for(const k in parts)out=out.replace(`/*${k}*/`,()=>parts[k]);
fs.writeFileSync(here('light_room.html'),out);console.log('light_room.html',(out.length/1e6).toFixed(1)+' MB');
