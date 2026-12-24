// The hangar: where you pick your mech and your opponent. A working repair hall at night: both machines really stand here, breathing. The one you look at is powered up, the other hangs asleep.
// makeHangar(T, K, R, hall) -> {scene, cam, people, add, crew, focus, mood, dive, tick, far, pointer, pickAt}
// The place itself is hangar.glb: built, painted and lit by hangar_blend.py. Here is only what moves: people, the lamps on the machines, crane, clamps, screens, steam
const makeHangar=(T,K,R,hall)=>{
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),S=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,200),mixN=(a,b,f)=>a+(b-a)*f,ease=x=>x*x*(3-2*x),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),PI=Math.PI;
let seed=7;const rn=(a=1,b)=>{seed=(seed*16807)%2147483647;const r=seed/2147483647;return b===undefined?r*a:a+r*(b-a)};
S.background=new T.Color('#0b0f12');S.fog=new T.Fog('#0b0f12',26,74);
const FONT='"Bahnschrift Condensed",Bahnschrift,"Arial Narrow",sans-serif',worn=m=>{if(typeof detail=='function')detail(m);return m},std=(o,raw)=>raw?new T.MeshStandardMaterial(o):worn(new T.MeshStandardMaterial(o)),lit=(c,k=1)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)});
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
const M={bone:std({color:'#8f8b7c',metalness:.7,roughness:.45}),crate:std({color:'#474c38',metalness:.05,roughness:.8}),ochre:std({color:'#94702c',metalness:.15,roughness:.65}),rubber:std({color:'#121415',metalness:0,roughness:.9},1),amber:lit('#ff9b2e',2.2)};
// a box with its edges broken: nothing out here has a razor edge
const box=(x,y,z,b=Math.min(x,y,z)*.12)=>{b=Math.min(b,.09);const s=new T.Shape(),a=x/2,c=y/2;s.moveTo(-a+b,-c);s.lineTo(a-b,-c);s.lineTo(a,-c+b);s.lineTo(a,c-b);s.lineTo(a-b,c);s.lineTo(-a+b,c);s.lineTo(-a,c-b);s.lineTo(-a,-c+b);const g=new T.ExtrudeGeometry(s,{depth:z,bevelEnabled:false});g.translate(0,0,-z/2);return g},cube=(x,y,z)=>new T.BoxGeometry(x,y,z),cyl=(r,h,n=12,r2=r)=>new T.CylinderGeometry(r2,r,h,n);
const GAP=6.4,BACK=-13,SIDE=24,bays={};
/* ---------- the hall. Its baked light comes in as the 'emissive' picture of each sheet and is moved to the light map here ---------- */
const LAMPS={G_cool:lit('#dcecf6',3.2),G_warm:lit('#ffd79c',2.4),G_amber:lit('#ff9b2e',2.2),G_room:lit('#8f7650',.5)},STILL=6.2,sheets=new Set(),part={};
hall.traverse(o=>{if(!o.isMesh)return;const m=o.material,glow=LAMPS[m.name];if(glow){o.material=glow;return}
  if(!sheets.has(m)){sheets.add(m);m.lightMap=m.emissiveMap;m.emissiveMap=null;m.emissive.set(0);m.lightMapIntensity=STILL;m.side=T.DoubleSide;for(const k of['map','roughnessMap','metalnessMap'])if(m[k])m[k].anisotropy=8;worn(m)}
  o.castShadow=!/^(floor|lines|roof)/.test(o.name);o.receiveShadow=true;const n=o.name.match(/^(clamp_[a-z]+_[LR]|crane|trolley|hook)/)?.[0];if(n)part[n]=o});
S.add(hall);for(const n in part){const g=new T.Group();g.add(part[n]);part[n]=g}
{const w=new T.Mesh(new T.PlaneGeometry(12.3,2.3),new T.MeshStandardMaterial({color:'#9fc4d4',metalness:.1,roughness:.08,transparent:true,opacity:.13,depthWrite:false}));w.position.set(0,12.15,BACK+2.52);S.add(w)}      // the control room window
for(const[id,sx]of[['first',-1],['light',1]]){const x=sx*GAP,g=bays[id]={x,on:0,arms:[],spin:[]};
  for(const k of[-1,1]){const c=part[`clamp_${id}_${k<0?'L':'R'}`];c.userData={x:x+k*3.1,k};c.position.set(x+k*3.1,7.9,-1.7);S.add(c);g.arms.push(c);      // shoulder clamp: it lets go when the machine wakes
    const b=new T.Mesh(cyl(.16,.32,10),new T.MeshBasicMaterial({color:'#2a1604'}));b.position.set(x+k*4.1,12.85,-4);S.add(b);g.spin.push(b)}      // beacon on the tower
  const mk=(c,i,px,py,pz,an,tx,ty)=>{const l=new T.SpotLight(c,0,46,an,.55,1.5);l.position.set(px,py,pz);l.target.position.set(tx,ty,0);l.full=i;S.add(l,l.target);return l};
  g.key=mk('#ffe9cf',id=='first'?300:290,x-5,13,11,.42,x,4);g.key.castShadow=true;g.key.shadow.mapSize.set(1024,1024);g.key.shadow.bias=-.0004;g.key.shadow.normalBias=.03;g.rimA=mk('#9fc6e6',800,x+5.5,5.6,-8,.44,x,6.3);g.rimB=mk('#9fc6e6',650,x-5.5,5.6,-8,.44,x,6.3);g.low=mk('#cfd8dc',110,x+3,1.2,9,.6,x,4.5);
  g.lamp=[-1,1].map(k=>{const m=new T.MeshBasicMaterial({color:'#000'});const o=new T.Mesh(cube(1.7,.1,.4),m);o.position.set(x+k*2.2,11.48,-3.95);S.add(o);return m});
  // the beam of the key light in the dusty air
  const cg=new T.CylinderGeometry(.35,3.7,14.5,28,1,true);cg.translate(0,-7.25,0);g.shaft=new T.Mesh(cg,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:0},c:{value:new T.Color('#ffe9cf')}},vertexShader:'varying vec2 u;varying vec3 n,p;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=normalize(q.xyz);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float k;uniform vec3 c;varying vec2 u;varying vec3 n,p;void main(){float e=pow(abs(dot(normalize(n),p)),2.2);gl_FragColor=vec4(c*k*e*pow(u.y,1.4),1.);}'}));g.shaft.position.set(x-.4,12.4,-3.4);g.shaft.rotation.x=-.27;S.add(g.shaft)}
/* ---------- screens: one live picture shared by every monitor ---------- */
const scr=document.createElement('canvas');scr.width=512;scr.height=288;const sg=scr.getContext('2d'),sT=new T.CanvasTexture(scr);sT.colorSpace=T.SRGBColorSpace;const sM=new T.MeshBasicMaterial({map:sT});sM.color.setScalar(1.5);
const monitor=(x,y,z,w,ry)=>{const o=new T.Mesh(new T.PlaneGeometry(w,w*.5625),sM);o.position.set(x+Math.sin(ry)*.07,y,z+Math.cos(ry)*.07);o.rotation.y=ry;S.add(o)};
const DESK={first:[-3.05,3.6,.55],light:[3.05,3.6,-.55]};for(const id in DESK){const[x,z,a]=DESK[id],o=V(0,0,-.18).applyAxisAngle(V(0,1,0),a);monitor(x+o.x,1.95,z+o.z,1.36,a)}
{const o=V(-.6,0,-.35).applyAxisAngle(V(0,1,0),-.9);monitor(16.8+o.x,1.75,3.2+o.z,1.14,-.9)}for(const x of[-1.75,1.95])monitor(x,12.55,BACK+.8,1.36,0);
let sel=null,stage='far',hot=0,hotT=0,dive=null,t=0,mx=0,my=0,scrT=0;const NAME={first:'FM-07',light:'LM-02'},trace=Array.from({length:3},()=>Array(60).fill(.5));
function screen(){const W=512,H=288,c=hot>.5?'#ff6a3a':sel=='light'?'#7fd0ff':'#ffb35a',b=bays[sel]||bays.first;sg.fillStyle='#05090b';sg.fillRect(0,0,W,H);sg.fillStyle=c;sg.font=`700 58px ${FONT}`;sg.textAlign='left';sg.fillText(NAME[sel]||'DEPOT 7',20,62);sg.font=`600 22px ${FONT}`;sg.fillText(!sel?'Standby':b.on<.9?'Powering up':'Ready',20,92);sg.textAlign='right';sg.fillText((b.on*100|0)+' %',W-20,62);sg.fillRect(W-150,76,130*b.on,12);sg.globalAlpha=.3;sg.fillRect(W-150,76,130,12);sg.globalAlpha=1;
  trace.forEach((L,i)=>{L.shift();L.push(clamp(.5+Math.sin(t*(3+i*2.3)+i)*.22*b.on+(Math.random()-.5)*.35*(.2+b.on)));const y=120+i*54;sg.strokeStyle=c;sg.globalAlpha=.25;sg.strokeRect(20.5,y+.5,W-160,44);sg.globalAlpha=1;sg.lineWidth=2;sg.beginPath();L.forEach((v,k)=>sg.lineTo(20+k*(W-160)/59,y+44-v*44));sg.stroke();sg.font=`600 20px ${FONT}`;sg.textAlign='left';sg.fillText(['Reactor','Hydraulics','Coolant'][i],W-128,y+20);sg.fillText((L[59]*100|0)+'',W-128,y+42)});sT.needsUpdate=true}
/* ---------- the overhead crane, carrying a spare arm up and down the hall ---------- */
const{crane,trolley,hook}=part;crane.add(trolley);trolley.add(hook);S.add(crane);
const wires=[-.2,.2].map(x=>{const o=new T.Mesh(new T.CylinderGeometry(.025,.025,1,6),M.rubber);o.userData.x=x;trolley.add(o);return o});
// the hall is lit already. This is only for the machines and the people: a little light from everywhere, and the hall itself mirrored in their metal
S.add(new T.HemisphereLight('#b4c4cc','#4a4238',1.1));const weld=new T.PointLight('#8fc8ff',0,18,1.6);S.add(weld);{const l=new T.PointLight('#ffdcb4',38,15,1.6);l.position.set(0,6.5,6);S.add(l);const w=new T.PointLight('#ffcf9a',26,9,1.6);w.position.set(16.6,8.4,-3.4);S.add(w)}
{const P=new T.PMREMGenerator(R),fog=S.fog;S.fog=null;S.position.set(0,-4.5,-3);S.updateMatrixWorld(true);S.environment=P.fromScene(S,.02,.1,90).texture;S.position.set(0,0,0);S.fog=fog;S.environmentIntensity=.9;P.dispose()}
// steam from the floor vents
const puffT=tex(64,64,g=>{const r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}),puffs=Array.from({length:44},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:puffT,color:'#aeb6ba',transparent:true,depthWrite:false,opacity:0}));s.age=9;s.life=1;s.v=V();S.add(s);return s});let pi=0;
const steam=(x,y,z,v,n=1)=>{for(let i=0;i<n;i++){const s=puffs[pi++%puffs.length];s.position.set(x+(Math.random()-.5)*.6,y,z+(Math.random()-.5)*.6);s.v.set((Math.random()-.5)*.8+v[0],v[1]+Math.random(),(Math.random()-.5)*.8+v[2]);s.age=0;s.life=1.4+Math.random()*1.4;s.big=.6+Math.random()*.9}};
const mechs={},POSE={first:{up:{...K.GUARD,pel:[0,-.12,0],prot:[0,0,-4],tor:[1,0,3],L:[1.75,-2.35,.55,0],R:[1.7,-2.35,.45,0],Lp:[.7,-.2,-1],Rp:[.7,-.2,-1],fL:[.95,.35,0,10,0],fR:[-.95,-.3,0,-14,0]}},light:{up:K.LIGHT&&{...K.clone(K.LIGHT.REST)}}};
for(const id in POSE){const u=POSE[id].up;if(u)POSE[id].off={...K.clone(u),pel:[0,-.75,-.1],prot:[6,0,0],tor:[20,0,0],L:[1.75,-2.2,.95,0],R:[1.75,-2.2,.95,0]}}
// model: a clone of its own. Its eye gets its own light, so it can go out
function add(id,model,spec){let glow=null;model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(o.material.name.startsWith('glow')){glow??=o.material.clone();o.material=glow}}});const P=POSE[id],m=new K.Mech(model,{spec,guard:P.off});m.pos.set(bays[id].x,.16,0);m.lift=.16;m.cur=K.clone(P.off);m.plant();m.grip.L=m.grip.R=.35;m.look=0;S.add(m.g);mechs[id]={m,glow,base:glow&&glow.emissive.clone(),up:0};
  if(id=='first'){// a finished arm on its way across the hall
    const arm=model.getObjectByName('shoulderR')?.clone(true);if(arm){arm.position.set(0,-.75,0);arm.rotation.set(0,.5,0);hook.add(arm);for(const k of[-1,1]){const q=new T.Mesh(new T.CylinderGeometry(.03,.03,.7,6),M.rubber);q.position.set(k*.22,-.45,0);q.rotation.z=k*.3;hook.add(q)}}}
}
const at=V(0,5,0),pos=V(0,4,30),wantA=V(),wantP=V(),RED=new T.Color('#ff3a16'),WARM=new T.Color('#ffe9cf'),COOL=new T.Color('#9fc6e6'),HOT=new T.Color('#ff6a3a'),c1=new T.Color();
/* ---------- the people. Everyone has a job and something under their hands, or stands ready to go to war ---------- */
// poses in degrees [x, y, z]. x minus swings a limb forward, knees bend with plus. `lower` sinks the figure, for kneeling and sitting
const sin=Math.sin,legs=(ph,k,bend)=>({p_thighL:[-k*sin(ph),0,0],p_thighR:[k*sin(ph),0,0],p_shinL:[bend+bend*sin(ph+1.1),0,0],p_shinR:[bend-bend*sin(ph+1.1),0,0]}),
back={p_upperL:[24,0,14],p_foreL:[-38,0,-42],p_upperR:[24,0,-14],p_foreR:[-38,0,42]};
const PEOPLE={
  atEase:t=>({...back,p_thighL:[0,0,7],p_thighR:[0,0,-7],p_head:[sin(t*.4)*2,sin(t*.27)*7,0],p_chest:[-3+sin(t*1.5)*.8,0,0]}),
  wrench:t=>({lower:.42,p_thighL:[-92,0,8],p_shinL:[92,0,0],p_thighR:[4,0,-6],p_shinR:[88,0,0],p_footR:[38,0,0],p_chest:[16,0,0],p_head:[10,sin(t*.7)*8,0],p_upperL:[-62,0,10],p_foreL:[-46,0,0],p_upperR:[-70+sin(t*5)*16,0,-8],p_foreR:[-52-sin(t*5)*18,0,0]}),
  overhead:t=>({p_upperL:[-158,0,12],p_foreL:[-22,0,0],p_upperR:[-150+sin(t*4)*8,0,-12],p_foreR:[-34+sin(t*4+1)*14,0,0],p_chest:[-9,0,0],p_head:[-32,0,0],p_thighL:[-10,0,5],p_shinL:[10,0,0],p_thighR:[8,0,-5]}),
  // at a console; every few seconds the head comes up to look at the machine
  typing:t=>{const up=ease(clamp(sin(t*.55)*3-1.6));return{p_chest:[9-6*up,0,0],p_head:[16-44*up,sin(t*.5)*6*(1-up),0],p_upperL:[-34,0,8],p_foreL:[-62+sin(t*9)*5*(1-up),0,-8],p_upperR:[-34,0,-8],p_foreR:[-62+sin(t*11+1)*5*(1-up),0,8],p_thighL:[0,0,4],p_thighR:[0,0,-4]}},
  // picking through the tools on a cart
  sort:t=>({p_chest:[13,sin(t*.8)*9,0],p_head:[24,sin(t*.8+.4)*14,0],p_upperL:[-44+sin(t*1.7)*9,0,9],p_foreL:[-62-sin(t*1.7)*12,0,-6],p_upperR:[-48+sin(t*2.1+2)*12,0,-9],p_foreR:[-60-sin(t*2.1+2)*16,0,6],p_thighL:[0,0,5],p_thighR:[-6,0,-5],p_shinR:[8,0,0]}),
  signal:t=>({p_upperL:[-150,0,18-sin(t*3)*20],p_foreL:[-20,0,-sin(t*3)*22],p_upperR:[-150,0,-18+sin(t*3)*20],p_foreR:[-20,0,sin(t*3)*22],p_head:[-24,0,0],p_chest:[-5,0,0],p_thighL:[0,0,8],p_thighR:[0,0,-8]}),
  weld:t=>({lower:.42,p_thighL:[-92,0,8],p_shinL:[92,0,0],p_thighR:[4,0,-6],p_shinR:[88,0,0],p_footR:[38,0,0],p_chest:[20,0,0],p_head:[18,0,0],p_upperL:[-58,0,4],p_foreL:[-40,0,0],p_upperR:[-66+sin(t*1.3)*3,sin(t*.9)*6,-4],p_foreR:[-34,0,0]}),
  drive:t=>({lower:-.74,p_thighL:[-88,0,7],p_thighR:[-88,0,-7],p_shinL:[72,0,0],p_shinR:[66+sin(t*2)*3,0,0],p_upperL:[-48,0,8],p_foreL:[-38+sin(t*.6)*6,0,-10],p_upperR:[-48,0,-8],p_foreR:[-38-sin(t*.6)*6,0,10],p_head:[4,sin(t*.45)*46,0]}),
  // on the radio: one hand at the headset, the other on the desk
  radio:t=>({p_chest:[10,0,0],p_head:[16,sin(t*.4)*24,0],p_upperL:[-34,0,8],p_foreL:[-58+sin(t*1.2)*8,0,-8],p_upperR:[-62,0,-34],p_foreR:[-128,0,14]}),
  carry:(t,ph)=>({...legs(ph,24,17),p_chest:[-6,0,0],p_head:[4,0,0],p_upperL:[-32,0,4],p_foreL:[-62,0,-10],p_upperR:[-32,0,-4],p_foreR:[-62,0,10]}),
  walk:(t,ph)=>({...legs(ph,28,20),p_upperL:[24*sin(ph),0,6],p_upperR:[-24*sin(ph),0,-6],p_foreL:[-20,0,0],p_foreR:[-20,0,0]}),
  run:(t,ph)=>({...legs(ph,48,46),p_chest:[14,0,0],p_head:[-8,0,0],p_upperL:[48*sin(ph),0,8],p_upperR:[-48*sin(ph),0,-8],p_foreL:[-88,0,0],p_foreR:[-88,0,0]}),
  climb:(t,ph)=>({p_chest:[4,0,0],p_head:[-18,0,0],p_upperL:[-112-30*sin(ph),0,2],p_foreL:[-44+22*sin(ph),0,0],p_upperR:[-112+30*sin(ph),0,-2],p_foreR:[-44-22*sin(ph),0,0],p_thighL:[-44+30*sin(ph),0,3],p_shinL:[62-34*sin(ph),0,0],p_thighR:[-44-30*sin(ph),0,-3],p_shinR:[62+34*sin(ph),0,0]})};
const people=[],toWorld=PI/180,face=(p,want,d,k=6)=>{const e=want-p.g.rotation.y;p.g.rotation.y+=Math.atan2(sin(e),Math.cos(e))*(1-Math.exp(-k*d))};
// moves: each gets the person and the time step, sets where they are and says what they do
const officer=(p,d)=>{const L=[-1.65,-.55,.55,1.65,.55,-.55];if((p.wait-=d)>0){face(p,PI,d);return PEOPLE.atEase(p.t)}const x=L[p.i],e=x-p.o.x;if(Math.abs(e)<.03){p.wait=2.4;p.i=(p.i+1)%L.length}else{p.o.x+=Math.sign(e)*Math.min(Math.abs(e),.85*d);p.ph+=5*d;face(p,e>0?PI/2:-PI/2,d)}return{...legs(p.ph,20,14),...back,p_head:[0,0,0]}};
// the boxes go from left to right, the empty hands come back
const porter=(p,d)=>{if((p.wait-=d)<=0){p.o.x+=p.dir*1.25*d;p.ph+=5.2*d;if(p.o.x*p.dir>9.2){p.dir*=-1;p.wait=1.6}}p.load.visible=p.dir>0;face(p,p.dir*PI/2,d);return p.wait>0?PEOPLE.sort(p.t):PEOPLE[p.dir>0?'carry':'walk'](p.t,p.ph)};
const climber=(p,d)=>{if((p.wait-=d)<=0){p.o.y+=p.dir*.62*d;p.ph+=p.dir*.62*d*PI/.42;if(p.o.y>4.15&&p.dir>0||p.o.y<.02&&p.dir<0){p.dir*=-1;p.wait=2.5}}return PEOPLE.climb(p.t,p.ph)};
const caller=(p,d)=>{face(p,Math.atan2(trolley.position.x-p.o.x,crane.position.z-p.o.z),d,2);return PEOPLE.signal(p.t)};
// the pilots in line. The outer two are on call: pick a machine and its pilot runs to the ladder, climbs up and waits at the end of the deck
const ready=(p,d)=>{if(!p.path)return PEOPLE.atEase(p.t);const go=stage=='pick'&&sel==p.id,was=p.s,L=p.path;let left=p.s,i=0;while(i<L.length-2&&left>L[i+1][3])left-=L[++i][3];const a=L[i],b=L[i+1],kind=b[4],v={run:3.3,climb:1.5,walk:1.6}[kind];p.s=clamp(p.s+(go?1:-1)*v*d,0,p.len);if(go&&was<=L[1][3]&&people.some(q=>q!=p&&q.path&&q.s>q.path[1][3]))p.s=Math.min(p.s,L[1][3]);  // one ladder: wait beside it until the other is down
  const f=clamp(left/b[3]);p.o.set(mixN(a[0],b[0],f),mixN(a[1],b[1],f),mixN(a[2],b[2],f));
  if(p.s==was){face(p,go?-p.side*PI/2:0,d);return PEOPLE.atEase(p.t)}const w=go?1:-1;p.ph+=(kind=='climb'?w*v*PI/.42:v*3)*d;face(p,kind=='climb'?PI:Math.atan2((b[0]-a[0])*w,(b[2]-a[2])*w),d,12);return PEOPLE[!go&&kind=='run'?'walk':kind](p.t,p.ph)};
const cast=[];let shade=null;
function crew(src){if(!src)return;const who=(does,x,y,z,ry,tint='#ffffff',more={})=>{const p=src.clone(true),J={},parts=[];p.traverse(o=>{if(o.name)J[o.name]=o;if(o.isMesh)parts.push(o)});const g=new T.Group();g.add(p);g.position.set(x,y,z);g.rotation.y=ry;const q={does,g,J,parts,o:V(x,y,z),t:people.length*3.7,ph:0,wait:0,i:0,dir:1,now:{},tint:new T.Color(tint),tools:[],...more};people.push(q);return q},
    hold=(p,joint,g,m,at,rot=[0,0,0])=>{const o=new T.Mesh(g,m);o.matrixAutoUpdate=false;o.castShadow=true;S.add(o);p.tools.push([o,p.J[joint],new T.Matrix4().compose(V(...at),new T.Quaternion().setFromEuler(new T.Euler(...rot)),V(1,1,1))]);return o};
  const crewC='#e8c9a0',spanner=()=>box(.05,.42,.03,.01);
  for(const k of[-1,1]){const x=k*GAP;hold(who(PEOPLE.wrench,k<0?-8.62:8.3,.16,k<0?-.1:.5,-k*PI/2,crewC),'p_handR',spanner(),M.bone,[0,-.24,.05],[.3,0,0]);who(PEOPLE.sort,k*8.75,.16,2.75,0,crewC);who(PEOPLE.overhead,x+k*4.78,4.48,-2.3,-k*PI/2,crewC);const D=DESK[k<0?'first':'light'],n=V(0,0,.66).applyAxisAngle(V(0,1,0),D[2]);who(PEOPLE.typing,D[0]+n.x,0,D[1]+n.z,D[2]+PI,'#cfd4d0')}
  [-1.65,-.55,.55,1.65].forEach((x,i)=>{const p=who(ready,x,0,-.6,0);if(i==0||i==3){const k=i?1:-1,L=[[x,0,-.6],[k*1.15,0,-1.05,0,'run'],[0,0,-1.12,0,'run'],[0,4.48,-1.12,0,'climb'],[0,4.48,-2.1,0,'walk'],[k*1.8,4.48,-2.25,0,'walk']];p.len=0;for(let j=1;j<L.length;j++)p.len+=L[j][3]=Math.hypot(L[j][0]-L[j-1][0],L[j][1]-L[j-1][1],L[j][2]-L[j-1][2]);p.path=L;p.s=0;p.side=-k;p.id=k<0?'first':'light'}});
  who(officer,-1.65,0,.85,PI,'#a9b2b4');const c=who(caller,2.1,0,5.6,PI,'#f0b060');for(const s of['L','R'])hold(c,'p_hand'+s,cyl(.03,.42,8),M.amber,[0,-.3,.02]);
  const b=who(porter,-9,0,-6.3,PI/2,crewC);b.load=hold(b,'p_chest',box(.6,.36,.4),M.crate,[0,.08,.52]);who(climber,14.53,0,-2.6,-PI/2,crewC);
  hold(who(PEOPLE.weld,18.3,6.15,-5.75,PI,'#b9a58c'),'p_handR',cyl(.025,.36,8),M.ochre,[0,-.12,.1],[1.1,0,0]);{const o=V(0,0,-.3).applyAxisAngle(V(0,1,0),.75);who(PEOPLE.drive,-15.9+o.x,0,2.6+o.z,.75,crewC)}
  who(PEOPLE.typing,-3.35,10.55,BACK+1.38,0,'#cfd4d0');who(PEOPLE.radio,.4,10.55,BACK+1.38,0,'#cfd4d0');who(PEOPLE.typing,4.5,10.55,BACK+1.38,-.2,'#cfd4d0');
  // all of them drawn together: one call for each body part, however many people. Their shadows come from plain boxes inside the limbs
  const n=people.length;people[0].parts.forEach((o,i)=>{const m=new T.InstancedMesh(o.geometry,o.material,n);m.frustumCulled=false;m.receiveShadow=true;people.forEach((p,k)=>m.setColorAt(k,p.tint));S.add(m);o.geometry.computeBoundingBox();cast.push({m,big:o.geometry.boundingBox.max.clone().multiplyScalar(.68)})});
  shade=new T.InstancedMesh(new T.BoxGeometry(2,2,2),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),n*cast.length);shade.castShadow=true;shade.frustumCulled=false;S.add(shade);life(0)}
const seen=new T.Frustum(),ball=new T.Sphere(V(),1.4),m4=new T.Matrix4();
const sparks=Array.from({length:26},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:puffT,color:new T.Color(5,3.4,1.6),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0}));o.scale.setScalar(.06);o.v=V();o.age=9;S.add(o);return o});let si=0,arc=0;
// where it sparks: mostly bay 3, now and then at the couplings the two fitters have open
const ARC=[[18.3,6.9,-6.6],[-GAP-4.42,6.4,-2.3],[GAP+4.42,6.4,-2.3]];let ai=0;
function life(d){let n=0,b=0;seen.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for(const p of people){p.t+=d;const P=p.does.length<2?p.does(p.t):p.does(p,d),k=d?1-Math.exp(-16*d):1;for(const j in p.J)if(j[1]=='_'&&j[0]=='p'){const v=P[j]||[0,0,0],w=p.now[j]??=[0,0,0];for(let i=0;i<3;i++)w[i]+=(v[i]-w[i])*k;p.J[j].rotation.set(w[0]*toWorld,w[1]*toWorld,w[2]*toWorld)}
    p.g.position.copy(p.o);p.g.position.y-=P.lower||0;p.g.updateMatrixWorld(true);for(const[o,j,l]of p.tools)o.matrix.multiplyMatrices(j.matrixWorld,l);
    // whoever is out of the picture isn't drawn
    ball.center.copy(p.o).y+=1;if(!seen.intersectsSphere(ball))continue;cast.forEach((c,i)=>{const w=p.parts[i].matrixWorld;c.m.setMatrixAt(n,w);c.m.setColorAt(n,p.tint);shade.setMatrixAt(b++,m4.copy(w).scale(c.big))});n++}
  for(const c of cast){c.m.count=n;c.m.instanceMatrix.needsUpdate=true;if(c.m.instanceColor)c.m.instanceColor.needsUpdate=true}if(shade){shade.count=b;shade.instanceMatrix.needsUpdate=true}
  // welding: a stutter of blue light, sparks falling off the scaffold
  arc-=d;const on=arc>0&&Math.random()<.8;if(arc<-2.2-Math.random()*3){ai=Math.random()<.6?0:1+(Math.random()*2|0);arc=ai?.35:.7+Math.random()*1.8;weld.position.set(ARC[ai][0]-.1,ARC[ai][1],ARC[ai][2]+.5)}weld.intensity=on?(120+Math.random()*190)*(ai?.25:1):0;if(on)for(let i=0;i<2;i++){const o=sparks[si++%sparks.length];o.position.set(...ARC[ai]);o.v.set((Math.random()-.5)*2.6,1+Math.random()*2,(Math.random()-.2)*2.4);o.age=0}for(const o of sparks){o.age+=d;if(o.age>1.1){o.material.opacity=0;continue}o.v.y-=9*d;o.position.addScaledVector(o.v,d);o.material.opacity=1-o.age/1.1}
  // the crane crawls to one end, stops, lowers a little, crawls back
  const cz=1.5+Math.sin(t*.055)*8,cx=Math.sin(t*.083+1)*15,low=3.4+Math.sin(t*.13)*.8;crane.position.z=cz;hook.rotation.set(Math.sin(t*1.1)*.018,Math.sin(t*.35)*.5,Math.cos(t*.083+1)*.05+Math.sin(t*1.3)*.012);trolley.position.x=cx;hook.position.y=15.4-low;for(const w of wires){w.position.set(w.userData.x,15.4-low/2+.2,0);w.scale.y=low}
  if((scrT-=d)<0){scrT=.12;screen()}}
const focus=id=>{if(sel==id&&stage=='pick')return;sel=id;stage='pick';const b=bays[id];steam(b.x-2.6,.3,1.6,[-1,1.6,1],5);steam(b.x+2.6,.3,1.6,[1,1.6,1],5)};
function tick(d){t+=d;life(d);hot+=(hotT-hot)*(1-Math.exp(-3.5*d));const asp=cam.aspect,wide=clamp((asp-.9)/.9);
  for(const id in mechs){const b=bays[id],q=mechs[id],w=stage=='far'?.0:id==sel?1:0;b.on+=(w-b.on)*(1-Math.exp(-(w?3.2:5)*d));const fl=w&&b.on<.75?(Math.sin(t*47+b.x)>-.2?1:.35):1,k=(stage=='far'?.34:.1)+b.on*fl;
    for(const n of['key','rimA','rimB','low']){b[n].intensity=b[n].full*k;c1.copy(n=='key'||n=='low'?WARM:COOL).lerp(n=='key'?HOT:RED,hot*(n=='key'?.55:.9)*(id==sel?1:.4));b[n].color.copy(c1)}b.shaft.material.uniforms.k.value=.17*k;b.shaft.material.uniforms.c.value.copy(b.key.color);for(const c of b.arms){const u=ease(clamp(b.on*1.3));c.position.x=c.userData.x+c.userData.k*(.05+1.15*u);c.rotation.y=c.userData.k*.3*u}for(const[i,m]of b.spin.entries()){const on_=w&&(b.on<.97||hot>.4)?Math.max(0,Math.sin(t*7+i*2))**6:0;m.material.color.setRGB(.17+5*on_,.08+(2.2-1.8*hot)*on_,.02)}for(const l of b.lamp)l.color.setRGB(2.6*b.on*fl,(2.4-1.7*hot)*b.on*fl,(2.1-1.9*hot)*b.on*fl);
    q.up+=((w?1:0)-q.up)*(1-Math.exp(-(w?2.2:3)*d));const u=ease(clamp(q.up)),P=POSE[id],G={};for(const n in P.up)G[n]=P.up[n].map((v,i)=>mixN(P.off[n][i],v,u));q.m.guard=G;q.m.ease=30;q.m.yaw=(id=='first'?.16:-.16)*(1-u*.4);q.m.update(d,t,null);q.m.g.position.y+=.16;if(q.glow){q.glow.emissive.copy(q.base).lerp(RED,hot);q.glow.emissiveIntensity=(id=='light'?2.4:4.5)*(u>.35?1:u>.2&&Math.random()<.5?.6:.0)*(w?1:.0)}}
  if(Math.random()<d*1.6)steam((Math.random()<.5?-1:1)*(GAP+(Math.random()-.5)*7),.3,2.4,[0,1,.4]);for(const s of puffs){s.age+=d;const k=s.age/s.life;if(k>=1){s.material.opacity=0;continue}s.position.addScaledVector(s.v,d);s.v.multiplyScalar(Math.exp(-1.2*d));s.scale.setScalar(s.big*(1+3*k));s.material.opacity=.2*(1-k)**1.5}
  if(stage=='far'){wantP.set(Math.sin(t*.09)*3,3.4,25);wantA.set(-2*wide,5.4,-2)}else{const b=bays[sel],z=mixN(23,15.6,wide),off=mixN(0,3.1,wide);wantP.set(b.x-off*.35+(b.x>0?-1.9:1.9)+Math.sin(t*.23)*.25,3.5+Math.sin(t*.31)*.12,z);wantA.set(b.x-off,mixN(3.3,4.0,wide),0)}
  if(dive){dive.t+=d;const q=mechs[dive.id].m,e=q.w('eye').add(V(0,0,.25)),u=clamp(dive.t/dive.T)**2.4;wantA.copy(e);at.lerp(e,1-Math.exp(-7*d));pos.lerpVectors(dive.from,e.clone().add(V(0,0,.9)),u);cam.fov=mixN(34,64,u)}
  else{const k=1-Math.exp(-3.1*d);pos.lerp(wantP,k);at.lerp(wantA,k);cam.fov+=(34-cam.fov)*k}
  cam.position.copy(pos).add(V(mx*.5,-my*.25,0));cam.lookAt(at);cam.updateProjectionMatrix()}
return{scene:S,cam,people,add,crew,focus,tick,far(){stage='far';dive=null;hotT=0},mood(h){hotT=h?1:0},dive(id,T_=1.15){dive={id,t:0,T:T_,from:pos.clone()};sel=id},pointer(x,y){mx+=(x-mx)*.3;my+=(y-my)*.3},pickAt(x,y){const r=new T.Raycaster();r.setFromCamera(new T.Vector2(x,y),cam);let best=null;for(const id in mechs){const h=r.intersectObject(mechs[id].m.g,true)[0];if(h&&(!best||h.distance<best[1]))best=[id,h.distance]}return best&&best[0]}}};
