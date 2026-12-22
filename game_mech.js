// The fighting mech: the viewer's animation (its moves are pasted in by build_game.js) turned into something
// there can be two of, plus footwork, body springs, hit boxes, fists that stop on contact, and armour that dents.
const makeMechKit=T=>{
const D=Math.PI/180,V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V3(0,1,0),X=V3(1,0,0),clampN=(v,a,b)=>Math.min(b,Math.max(a,v)),clone=o=>JSON.parse(JSON.stringify(o));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/*MOVES*/
// punches thrown from behind the guard: shorter and lighter than the open ones, but whole-body punches. The other arm stays up
{const[,a,,,b,c]=MOVES.hook.keys;a.L=[.1,-.02,3.0,1];a.Larc=[1.9,.05,1.5,1];a.pel=[-.12,-.76,.42];b.L=[-.5,-.05,2.95,1];c.L=[-.55,-.1,2.9,1];c.pel=[-.12,-.76,.46]}
Object.assign(BLOCK,{L:[.84,.22,1.72,0],R:[.84,.17,1.72,0]});
const GP={};{
GP.gRam=['L',.62,.3,[{t:.17,e:'out',pel:[-.12,-.7,-.2],prot:[4,0,9],tor:[10,0,20],L:[1.25,-.55,.75,0],Lp:[.6,-.6,-1]},{t:.31,e:'in',pel:[.08,-.78,.45],prot:[6,0,-14],tor:[9,0,-22],L:[.3,-.4,3.45,1],Lp:[1,-.6,0],Lw:[0,0,-40]},{t:.31,e:'lin',ram:[0]},{t:.35,e:'out',ram:[1]},{t:.42,e:'out',tor:[9,0,-26],L:[.28,-.45,3.55,1],ram:[1]},{t:.75,e:'io',ram:[0]}]];
GP.gHookL=['L',.64,.33,[{t:.19,e:'out',pel:[.16,-.75,-.1],prot:[4,-2,12],tor:[11,-3,26],L:[2.0,-.35,.8,0],Lp:[.8,.1,-1]},{t:.34,e:'in',pel:[-.1,-.8,.3],prot:[6,2,-16],tor:[11,3,-28],L:[.3,-.1,3.05,1],Larc:[1.7,0,1.4,1],Lp:[1,.12,.1],Lw:[0,0,-70]},{t:.46,e:'out',tor:[11,4,-36],L:[.05,-.1,3.0,1]}]];
GP.gUpL=['L',.68,.35,[{t:.2,e:'out',pel:[.15,-1.1,0],prot:[8,3,8],tor:[16,4,16],L:[1.2,-1.55,.8,0],Lp:[.5,-.4,-1]},{t:.36,e:'in',pel:[0,-.45,.38],prot:[0,-2,-12],tor:[0,-2,-18],L:[.35,.35,2.75,1],Larc:[.9,-1.7,2.7,1],Lp:[.6,-1,-.1]},{t:.48,e:'out',pel:[0,-.35,.42],tor:[-5,-3,-22],L:[.36,1.0,2.4,1]}]];
GP.gCross=['R',.62,.29,[{t:.16,e:'out',pel:[.12,-.7,-.2],prot:[4,0,-9],tor:[10,0,-20],R:[1.25,-.5,.75,0],Rp:[.6,-.6,-1]},{t:.3,e:'in',pel:[-.05,-.78,.45],prot:[6,0,14],tor:[9,0,24],R:[.27,-.38,3.45,1],Rp:[1,-.55,0],Rw:[0,0,60]},{t:.41,e:'out',tor:[9,0,29],R:[.23,-.42,3.55,1]}]];
GP.gHookR=['R',.64,.33,[{t:.19,e:'out',pel:[-.16,-.75,-.1],prot:[4,2,-12],tor:[11,3,-26],R:[2.0,-.35,.8,0],Rp:[.8,.1,-1]},{t:.34,e:'in',pel:[.1,-.8,.3],prot:[6,-2,16],tor:[11,-3,28],R:[.1,.05,2.7,1],Rarc:[2.5,.1,2.2,1],Rp:[1,.18,.1],Rw:[0,0,60]},{t:.46,e:'out',tor:[11,-4,36],R:[.02,0,2.85,1]}]];
GP.gChop=['R',.68,.36,[{t:.21,e:'out',pel:[-.08,-.5,-.2],prot:[-2,1,-8],tor:[0,2,-16],R:[1.2,1.45,.7,0],Rp:[1,.2,.2]},{t:.37,e:'in',pel:[.05,-.95,.42],prot:[12,-1,12],tor:[18,-2,18],R:[.3,-.75,2.85,1],Rarc:[.7,1.7,2.7,1],Rp:[1,-.1,.1]},{t:.49,e:'out',tor:[22,-2,20],R:[.25,-1.2,2.6,1]}]]}
const SLOW=1.42;for(const k in GP){const[h,pw,at,keys]=GP[k];for(const q of keys)q.t*=SLOW;MOVES[k]={name:'Guard punch',jab:1,chain:.8,end:1.3,keys,ev:[[at*SLOW,'hit',h,pw+.18]]}}
const GSET={L:['gRam','gHookL','gUpL'],R:['gCross','gHookR','gChop']};
// beaten: down on the right knee, left foot forward, arms hanging. Both feet and the knee sit on the ground
const KNEEL={...GUARD,pel:[0,-2.12,0],prot:[5,0,0],tor:[13,3,4],L:[1.75,-2.25,.75,0],R:[1.7,-2.3,.55,0],Lp:[1,-.3,-.8],Rp:[1,-.3,-.8],fL:[1.0,1.3,0,8,0],fR:[-.95,-3.0,0,-6,105]};
const chans=m=>{m.ch={};for(const q of m.keys)for(const n in q)if(n!='t'&&n!='e'&&!n.endsWith('arc'))(m.ch[n]??=[]).push({t:q.t,e:E[q.e],v:q[n],arc:q[n+'arc']});return m};
const BUCKLE=chans({name:'Buckle',chain:9,end:1.5,keys:[{t:.3,e:'out',pel:[.18,-.7,-.4],prot:[-3,4,6],tor:[-10,5,10],L:[2.0,-1.0,.9,0],R:[2.0,-.9,.7,0]},{t:.4,e:'io',fL:[1.0,1.3,0,8,0]},{t:.82,e:'in',pel:[.05,-2.02,-.05],prot:[8,-2,2],tor:[24,-2,6],L:[1.9,-1.9,1.1,0],R:[1.9,-1.9,.9,0],fR:KNEEL.fR},{t:.95,e:'out',pel:[.05,-2.16,0],tor:[31,-3,5],L:[1.7,-2.3,1.2,0],R:[1.7,-2.3,1.0,0]},{t:1.45,e:'io',pel:KNEEL.pel,prot:KNEEL.prot,tor:KNEEL.tor,L:KNEEL.L,R:KNEEL.R}],ev:[[.38,'stomp','L',.7],[.82,'stomp','R',1.5]]});
const SLUMP={...GUARD,pel:[.12,-1.0,-.12],prot:[7,3,3],tor:[25,6,5],L:[1.7,-2.35,.7,0],R:[1.6,-2.35,.5,0],Lp:[1,-.3,-.8],Rp:[1,-.3,-.8],fL:[1.25,.8,0,20,0],fR:[-1.2,-.75,0,-26,0]};
const REEL=chans({name:'Reel',chain:9,end:1.6,keys:[{t:.2,e:'out',pel:[.1,-.6,-.55],prot:[-5,3,-6],tor:[-15,4,-10],L:[2.2,-.7,.8,0],R:[2.1,-.6,.6,0]},{t:.42,e:'io',fR:SLUMP.fR},{t:.62,e:'in',pel:[.15,-1.2,-.2],prot:[9,3,4],tor:[31,6,8],L:[1.9,-2.0,1.2,0],R:[1.8,-2.0,1.0,0]},{t:.7,e:'io',fL:SLUMP.fL},{t:.95,e:'out',pel:[.1,-.93,-.1],tor:[20,5,3],L:[1.7,-2.4,.6,0],R:[1.6,-2.4,.45,0]},{t:1.55,e:'io',pel:SLUMP.pel,prot:SLUMP.prot,tor:SLUMP.tor,L:SLUMP.L,R:SLUMP.R}],ev:[[.42,'stomp','R',1],[.7,'stomp','L',.8]]});
// coming down out of the sky: slam into a deep crouch on one knee and a fist, hold it, then get up
const FALLING={...GUARD,pel:[0,-.5,0],prot:[-6,0,0],tor:[10,0,0],L:[2.3,.1,-.2,0],R:[2.2,.2,-.3,0],Lp:[.6,-.6,-1],Rp:[.6,-.6,-1],fL:[.95,.75,.35,10,30],fR:[-.95,-.55,.7,-12,45]};
const LAND=chans({name:'Land',chain:9,end:2.75,keys:[{t:.02,e:'lin',fL:[1.15,1.35,0,12,0],fR:[-1.05,-1.9,0,-10,80]},{t:.09,e:'out',pel:[0,-2.15,.25],prot:[15,-6,0],tor:[44,-13,-16],L:[2.35,-.35,-.6,0],R:[.55,-3.0,1.3,0],Lp:[.5,-.4,-1],Rp:[1,-.2,-.4]},{t:.32,e:'io',pel:[0,-2.05,.22],prot:[13,-6,0],tor:[40,-12,-15]},{t:1.15,e:'io',pel:[0,-2.0,.2],prot:[12,-5,0],tor:[37,-11,-14],L:[2.2,-.6,-.4,0],R:[.6,-2.95,1.25,0]},{t:1.45,e:'io',pel:[0,-1.9,.25],prot:[8,-2,0],tor:[12,-2,-4],L:[1.9,-1.3,.4,0],R:[1.4,-2.2,.9,0]},{t:2.0,e:'io',fR:GUARD.fR,pel:[-.12,-1.05,.12],prot:[6,0,0],tor:[17,0,5]},{t:2.35,e:'io',fL:GUARD.fL,pel:[.05,-.5,0],prot:[3,0,0],tor:[4,0,-4]}],ev:[[2.0,'stomp','R',.9],[2.35,'stomp','L',.7]]});
const REST=new T.Quaternion(),qa=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),eu=new T.Euler(),m1=new T.Matrix4(),m2=new T.Matrix4(),v1=V3(),v2=V3(),v3=V3();
for(const k in MOVES){const m=MOVES[k],c=m.ch={};for(const q of m.keys)for(const n in q)if(n!='t'&&n!='e'&&!n.endsWith('arc'))(c[n]??=[]).push({t:q.t,e:E[q.e],v:q[n],arc:q[n+'arc']});
  // arm, strength and the time window in which the fist can connect
  const ev=m.ev.find(e=>e[1]=='hit'||e[1]=='slam');m.id=k;m.k=ev[3];m.at=ev[0];m.arms=ev[1]=='slam'?['L','R']:[ev[2]];const K=c[m.arms[0]],i=K.findIndex(q=>q.t>=ev[0]-.035),a=K[i-1].t;m.swing=a;m.from=a+(ev[0]-a)*.3;m.until=ev[0]+.18}
const STUN={...GUARD,pel:[.05,-.85,-.12],prot:[4,2,4],tor:[8,4,3],L:[1.55,-2.35,.55,0],R:[1.5,-2.3,.5,0],Lp:[1,-.2,-.8],Rp:[1,-.2,-.8]};
const HULL=[1.32,1.5,-2.2,.8];
// hit boxes in rest-pose metres (x mirrored where 'm'), stored relative to their joint when a mech is made
const BOX=[['torso','body',-.6,.6,5.2,6.5,-1,1.05],['torso','body',-.94,.94,5.3,6.95,-1.2,.72],['torso','head',-.55,.55,6.5,7.2,-.8,1.04],['torso','head',-.42,.42,7.2,7.75,-.7,.5],['torso','body',-1,1,6.9,7.55,-.66,.5],['torso','body',-.66,.66,5.5,7.2,-1.6,-.9],['pelvis','body',-.66,.66,3.55,4.7,-.6,.75]];
const LIMB=[['shoulder','arm',.82],['elbow','arm',.85],['wrist','arm',.8],['hip','body',.8],['knee','body',.8]];
const PROBE={L:[['wristL',V3(0,-.76,0),.34],['ramL',V3(-.01,-.4,0),.27]],R:[['wristR',V3(0,-.76,0),.36]]};

class Mech{
  constructor(model,o={}){this.g=new T.Group();this.g.add(model);this.J={};model.traverse(n=>{if(n.isMesh){n.castShadow=n.receiveShadow=true}if(n.name)this.J[n.name]??=n});
    this.model=model;this.pos=V3();this.yaw=0;this.vel=V3();this.push=V3();this.height=0;this.fall=0;this.twist=0;this.aim=0;this.rate=1;
    this.guard=o.guard||GUARD;this.guardUp=o.block||BLOCK;this.idle=null;this.block=false;this.cur=clone(this.guard);this.act=null;this.queue=[];this.combo=0;this.rest=9;this.next={L:0,R:0};this.on=o.on||(()=>{});
    this.sp={tor:[0,0,0],torv:[0,0,0],pel:[0,0,0],pelv:[0,0,0]};this.jit=0;this.hands={L:{w:0,p:V3(),pole:null},R:{w:0,p:V3(),pole:null}};this.grip={L:1,R:1};this.gripNow={L:-1,R:-1};this.fan={L:0,R:0};this.fanNow={L:0,R:0};this.hatT=0;this.hatL=0;this.parts={armL:1,armR:1,legL:1,legR:1,torso:1,head:1};this.limp={L:0,R:0};this.gone={L:false,R:false};this.yank={L:V3(),R:V3()};this.lame={L:0,R:0};this.sway={L:[0,0,0,0],R:[0,0,0,0]};this.low=this.lowN=0;this.TF={p:V3(),q:new T.Quaternion()};
    this.dentable=!!o.dent;this.rig();this.grips();this.plant()}
  // Blender angles (Z up) to three.js (Y up)
  set(n,x,y,z){const j=this.J[n];if(!j)return;eu.set(x*D,y*D,z*D,'ZYX');qa.setFromEuler(eu);j.quaternion.set(qa.x,qa.z,-qa.y,qa.w)}
  w(n,o=V3()){return this.J[n].getWorldPosition(o)}
  rig(){const J=this.J,R=this.R={};this.g.updateMatrixWorld(true);R.pel=J.pelvis.position.clone();R.C=this.w('shoulderL').add(this.w('shoulderR')).multiplyScalar(.5);R.chest=R.C.clone().sub(this.w('torso'));R.shL=J.shoulderL.position.clone();R.shR=J.shoulderR.position.clone();
    for(const s of['L','R']){const b=new T.Box3().setFromObject(J['ankle'+s],true),a=this.w('ankle'+s);R['foot'+s]=a.y-b.min.y;R.toe=b.max.z-a.z-.06}R.ram=J.ramL.position.y;
    const b=new T.Box3().setFromObject(J.ramL,true),c=J.ramL.worldToLocal(b.getCenter(V3())),z=b.getSize(V3()),mt=new T.MeshStandardMaterial({color:'#8d9092',metalness:.9,roughness:.32});
    for(const i of[-1,1]){const r=new T.Mesh(new T.CylinderGeometry(.05,.05,.55,10),mt);r.position.set(c.x,c.y+.27,c.z+i*z.z*.24);r.castShadow=true;J.ramL.add(r)}
    this.boxes=BOX.map(([j,zone,x0,x1,y0,y1,z0,z1])=>{const o=this.w(j);return{j,zone,a:V3(x0,y0,z0).sub(o),b:V3(x1,y1,z1).sub(o)}});
    for(const[j,zone,f]of LIMB)for(const s of['L','R']){const m=J[`mesh_${j}_${s}`],b=new T.Box3().setFromObject(m,true),o=this.w(j+s),c=b.getCenter(V3()).sub(o),h=b.getSize(V3()).multiplyScalar(f/2);this.boxes.push({j:j+s,zone,a:c.clone().sub(h),b:c.clone().add(h)})}
    this.skin={};for(const n in J)if(n.startsWith('mesh_')&&!/_\d+$/.test(n)){const j=n.slice(5).replace(/_([LR])$/,'$1');this.skin[j]=[];J[n].traverse(m=>{if(m.isMesh){if(this.dentable){const g0=m.geometry,flat=a=>{const o=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){o[i*3]=a.getX(i);o[i*3+1]=a.getY(i);o[i*3+2]=a.getZ(i)}return new T.BufferAttribute(o,3)};m.geometry=new T.BufferGeometry();m.geometry.setIndex(g0.index);m.geometry.setAttribute('uv',g0.attributes.uv);m.geometry.setAttribute('position',flat(g0.attributes.position));m.geometry.setAttribute('normal',flat(g0.attributes.normal));m.geometry.userData={p0:m.geometry.attributes.position.array.slice(),n0:m.geometry.attributes.normal.array.slice()}}this.skin[j].push(m)}})}}
  grips(){for(const[s,k]of[['L',1],['R',-1]]){let a=this.grip[s];const w=this.fan[s];if(Math.abs(a-this.gripNow[s])+Math.abs(w-this.fanNow[s])<.004)continue;this.gripNow[s]=a;this.fanNow[s]=w;const a0=a;for(let f=0;f<4;f++){a=clampN(a0+w*(f-1.5),-.15,1);this.set(`finger${f}a${s}`,0,k*(72*a-(1-a)*8),0);this.set(`finger${f}b${s}`,0,k*(84*a+(1-a)*6),0)}a=a0;this.set('thumba'+s,48*a,k*(42*a-(1-a)*25),0);this.set('thumbb'+s,40*a,k*-30*a,0)}}
  local(p,o=V3()){return o.copy(p).sub(this.g.position).applyQuaternion(q1.copy(this.g.quaternion).invert())}
  facing(o=V3()){return o.set(Math.sin(this.yaw),0,Math.cos(this.yaw))}
  /* ---- footwork: each foot is planted in the world and only moves by stepping ---- */
  plant(){this.feet={};for(const s of['L','R']){const f=this.cur['f'+s],c=Math.cos(this.yaw),n=Math.sin(this.yaw);this.feet[s]={x:this.pos.x+f[0]*c+f[1]*n,z:this.pos.z-f[0]*n+f[1]*c,yaw:this.yaw,lift:0,u:-1,lx:f[0],lz:f[1],still:0}}}
  walk(d){const c=Math.cos(this.yaw),n=Math.sin(this.yaw),sp=Math.hypot(this.vel.x,this.vel.z);
    for(const s of['L','R']){const F=this.feet[s],O=this.feet[s=='L'?'R':'L'],f=this.cur['f'+s],dx=f[0]-F.lx,dz=f[1]-F.lz;F.lx=f[0];F.lz=f[1];F.x+=dx*c+dz*n;F.z+=-dx*n+dz*c;
      const X0=this.pos.x+f[0]*c+f[1]*n,Z0=this.pos.z-f[0]*n+f[1]*c;
      if(F.u>=0){F.u+=d/F.dur;const u=Math.min(1,F.u),e=u*u*(3-2*u),left=(1-u)*F.dur+F.dur*.55,tx=X0+this.vel.x*left,tz=Z0+this.vel.z*left;F.x=F.fx+(tx-F.fx)*e;F.z=F.fz+(tz-F.fz)*e;F.yaw=F.fy+wrap(this.yaw-F.fy)*e;F.lift=Math.sin(Math.PI*u)*F.h;
        if(u>=1){F.u=-1;F.lift=0;F.still=0;if(this.lame[s]>.5){this.sp.pelv[1]-=2;this.sp.torv[1]+=(s=='L'?1:-1)*34}this.sp.pelv[1]-=.9+sp*.16;this.sp.torv[1]+=(s=='L'?1:-1)*(5+sp*2);this.on('step',s,clampN(.4+sp*.09,.4,1))}}
      else{const ex=F.x-X0,ez=F.z-Z0,er=Math.hypot(ex,ez),ey=Math.abs(wrap(this.yaw-F.yaw));F.still+=d;
        if(O.u<0&&!this.fall&&(er>.5||ey>.42||(F.still>.45&&!this.act&&(er>.14||ey>.12))||(sp>1.5&&F.still>.05&&O.still<F.still&&er>.25))){F.u=0;F.fx=F.x;F.fz=F.z;F.fy=F.yaw;F.dur=clampN(.42-sp*.035,.2,.42);F.h=clampN(.16+sp*.06,.16,.5)*(1-.93*this.lame[s])}
        else if(er>1.35){const k=1-1.35/er;F.x-=ex*k;F.z-=ez*k}}}}
  footLocal(s){const F=this.feet[s],f=this.cur['f'+s],c=Math.cos(this.yaw),n=Math.sin(this.yaw),x=F.x-this.pos.x,z=F.z-this.pos.z;return[x*c-z*n,x*n+z*c,f[2]+F.lift,f[3]+wrap(F.yaw-this.yaw)/D,f[4]+(F.u>0?Math.sin(Math.min(1,F.u)*Math.PI)*14:0)]}
  /* ---- broken limbs: a dead arm hangs off its shoulder and swings, a dead leg is dragged ---- */
  dead(s){return this.parts['arm'+s]<=0}
  sag(d){const e=1-Math.exp(-7*d);this.lowN+=((this.act?.m.at?this.low:0)-this.lowN)*(1-Math.exp(-13*d));const vx=this.vel.x+this.push.x,vz=this.vel.z+this.push.z,c=Math.cos(this.yaw),n=Math.sin(this.yaw),lx=vx*c-vz*n,lz=vx*n+vz*c;
    for(const s of['L','R']){this.limp[s]+=((this.dead(s)&&this.gripBy?.vs!=s?1:0)-this.limp[s])*e;this.lame[s]+=((this.parts['leg'+s]<=0?1:0)-this.lame[s])*e;const w=this.sway[s];
      for(let r=d;r>0;r-=.01){const h=Math.min(.01,r);w[2]+=(-22*(w[0]+clampN(lx*.09,-.7,.7)+this.sp.torv[1]*.002)-2.6*w[2])*h;w[3]+=(-22*(w[1]+clampN(lz*.09,-.8,.8)+this.sp.torv[0]*.002)-2.6*w[3])*h;w[0]=clampN(w[0]+w[2]*h,-.9,.9);w[1]=clampN(w[1]+w[3]*h,-1.2,1.2)}
      if(this.limp[s]>.01&&!this.hands[s].w)this.grip[s]=1-.62*this.limp[s]}}
  hang(s,k,p){const l=this.limp[s];if(l<.005)return p;const w=this.sway[s],q=v3.set(k*.22+w[0],-2.58,.12+w[1]);if(q.x*k<.02)q.x=k*.02;return p.lerp(q.setLength(2.6).add(this.w('shoulder'+s,v1)),l)}
  /* ---- moves ---- */
  goal(){return this.idle||(this.block?this.guardUp:this.guard)}
  punch(s,k){if(!this.act)this.begin(s,k);else if(this.queue.length<1)this.queue.push([s,k])}
  begin(s,k){if(k=='guard')k=GSET[s][this.next[s]++%3];if(!k){if(this.combo>=4&&!this.dead('L')&&!this.dead('R')){k='smash';this.combo=0}else{k=SETS[s][this.next[s]++%SETS[s].length];this.combo++}}this.act={m:MOVES[k],t:0,from:clone(this.cur),to:this.goal(),n:0,hit:false,swung:false};this.rest=0;this.on('begin',s,k)}
  stop(end=.5){const m={ch:{},ev:[],chain:9,end};this.act={m,t:0,from:clone(this.cur),to:this.goal(),n:0,hit:true,swung:true};this.queue.length=0}
  // out of the fight: a heavy last hit takes it to a knee, a lighter one leaves it slumped on its feet
  kneelDown(knee=true){this.kneel=knee;this.pose=this.idle=knee?KNEEL:SLUMP;this.block=false;this.queue.length=0;this.act={m:knee?BUCKLE:REEL,t:0,from:clone(this.cur),to:this.pose,n:0,hit:true,swung:true}}
  touchDown(){this.idle=null;this.queue.length=0;this.act={m:LAND,t:0,from:clone(this.cur),to:this.goal(),n:0,hit:true,swung:true}}
  stand(){this.kneel=false;this.idle=null;this.rag=null;this.act=null}
  // the fist has met something solid: hold it there, let the ram fire, then throw the arm back
  recoil(arms,hard){const c=clone(this.cur),L=E.lin,O=E.out,ch={};for(const s of arms){const A=c[s],z=Math.max(.8,A[2]-(hard?1.25:.95)),p=[A[0]+.18,A[1]-(hard?-.12:.1),z,0];ch[s]=s=='L'?[{t:.05,e:L,v:A},{t:.09,e:O,v:[A[0]+.02,A[1],A[2]-.3,0]},{t:.27,e:O,v:p}]:[{t:.05,e:L,v:A},{t:.24,e:O,v:p}];ch[s+'p']=[{t:.05,e:L,v:c[s+'p']}]}
    if(arms.includes('L'))ch.ram=[{t:.05,e:L,v:[0]},{t:.09,e:O,v:[1]},{t:.26,e:L,v:[1]},{t:.5,e:E.io,v:[0]}];
    ch.tor=[{t:.05,e:L,v:c.tor},{t:.24,e:O,v:[c.tor[0]*.3-(hard?7:3),c.tor[1]*.3,c.tor[2]*(hard?-.1:.25)]}];ch.pel=[{t:.05,e:L,v:c.pel},{t:.24,e:O,v:[c.pel[0]*.5,c.pel[1],c.pel[2]*.3-(hard?.25:.1)]}];
    const jab=this.act?.m.jab,m={ch,ev:[],jab,chain:hard?.42:.2,end:hard?.8:.6};this.act={m,t:0,from:c,to:this.goal(),n:0,hit:true,swung:true};this.rest=0}
  // shove the body: f = world force direction * strength, at = where (world)
  hitBy(f,at,k){const l=v1.copy(f).applyAxisAngle(UP,-this.yaw),a=v2.copy(at).sub(this.pos).applyAxisAngle(UP,-this.yaw),hi=clampN((a.y-5.4)/1.6,-.8,1);
    this.sp.torv[0]+=l.z*k*(95+70*hi);this.sp.torv[1]+=-l.x*k*85;this.sp.torv[2]+=(l.x*a.z*.6-l.z*a.x)*k*170+l.x*k*40;this.sp.pelv[0]+=l.x*k*2.1;this.sp.pelv[2]+=l.z*k*2.6;this.sp.pelv[1]-=k*1.5;this.push.addScaledVector(f,k*3.1)}
  springs(d){for(const[n,w,z]of[['tor',11,.42],['pel',12,.5]]){const x=this.sp[n],v=this.sp[n+'v'];for(let r=d;r>0;r-=.008){const h=Math.min(.008,r);for(let i=0;i<3;i++){v[i]+=(-w*w*x[i]-2*z*w*v[i])*h;x[i]+=v[i]*h}}const m=n=='tor'?34:.75;for(let i=0;i<3;i++)x[i]=clampN(x[i],-m,m)}}
  /* ---- pose solving, done with the mech standing at the origin ---- */
  spot(a,s,b){const p=V3(a[0]*s,a[1]+(a[3]<2?(this.aim-.8*this.lowN)*Math.max(0,a[2]-1):0),a[2]),w=a[3];return w==0?p.applyQuaternion(this.TF.q).add(this.TF.p):w==1?p.applyAxisAngle(UP,this.twist*D).add(this.R.C).add(v3.set(b[0],b[1],b[2])):p}
  unspot(p,s){const v=v3.copy(p).sub(this.TF.p).applyQuaternion(q1.copy(this.TF.q).invert());return[v.x*s,v.y-(this.aim-.8*this.lowN)*Math.max(0,v.z-1),v.z,0]}
  clear(p){const v=v3.copy(p).sub(this.TF.p).applyQuaternion(q1.copy(this.TF.q).invert()),r=((v.x/HULL[0])**4+(v.z/HULL[1])**4)**.25,w=E.io(clampN(Math.min(v.y-HULL[2],HULL[3]-v.y)/.45,0,1));if(r<1&&w>0){const k=1+(1/Math.max(r,.35)-1)*w;v.x*=k;v.z*=k;p.copy(v.applyQuaternion(this.TF.q).add(this.TF.p))}return p}
  span(a,n,t){const K=a.m.ch[n]||[],x=t+(LEAD[n]||0);let p={t:0,v:a.from[n]};for(const k of K){if(x<k.t)return[p,k,k.e((x-p.t)/(k.t-p.t))];p=k}const end=a.m.end;return[p,{v:a.to[n]},x>=end||p.t>=end?1:E.io(Math.max(0,(x-p.t)/(end-p.t)))]}
  foot(a,n,t){const[p,k,f]=this.span(a,n,t),g=(i,q)=>p.v[i]+(k.v[i]-p.v[i])*q;if(k.t!==undefined&&k.t<a.m.end)return p.v.map((v,i)=>g(i,f));const u=E.io(clampN((t-p.t)/.32,0,1)),w=E.io(clampN((t-Math.max(p.t,a.m.end-.5))/.44,0,1)),far=Math.hypot(k.v[0]-p.v[0],k.v[1]-p.v[1]);return[g(0,w),g(1,w),p.v[2]*(1-u)+Math.sin(w*Math.PI)*Math.min(.24,far*.5),g(3,u),g(4,u)]}
  turn(node,rest,a,n){basis(rest,X,m1).transpose();basis(a,n,m2).multiply(m1);q1.setFromRotationMatrix(m2);node.parent.getWorldQuaternion(q2).invert();node.quaternion.copy(q2.multiply(q1));node.updateMatrixWorld(true)}
  limb(a,b,c,target,pole,arm){const J=this.J,A=this.w(a),r1=J[b].position,r2=J[c].position,l1=r1.length(),l2=r2.length(),dir=target.clone().sub(A);let d=dir.length();dir.normalize();d=clampN(d,Math.abs(l1-l2)+.35,(l1+l2)*.992);
    const x=(l1*l1-l2*l2+d*d)/(2*d),y=Math.sqrt(Math.max(0,l1*l1-x*x)),pp=pole.addScaledVector(dir,-pole.dot(dir)).normalize(),M=A.clone().addScaledVector(dir,x).addScaledVector(pp,y),En=A.clone().addScaledVector(dir,d),n=arm?V3().crossVectors(dir,pp):V3().crossVectors(pp,dir);
    this.turn(J[a],r1.clone().normalize(),M.clone().sub(A).normalize(),n);this.turn(J[b],r2.clone().normalize(),En.sub(M).normalize(),n)}
  body(t){const c=this.cur,J=this.J,s=this.sp,br=Math.sin(t*1.5),sw=Math.sin(t*.75),j=this.jit,r=()=>(Math.random()-.5)*j;this.g.position.set(0,0,0);this.g.quaternion.identity();
    J.pelvis.position.set(this.R.pel.x+c.pel[0]+s.pel[0]+sw*.03+r(),this.R.pel.y+c.pel[1]+clampN(s.pel[1],this.kneel?-.03:-.6,.25)+br*.018-(this.kneel?0:.3*(this.lame.L+this.lame.R))-1.05*this.lowN,this.R.pel.z+c.pel[2]+s.pel[2]+r());J.pelvis.quaternion.setFromEuler(eu.set((c.prot[0]+s.tor[0]*.3)*D,(c.prot[2]+s.tor[2]*.35)*D,-(c.prot[1]+s.tor[1]*.3+(this.kneel?0:5*(this.lame.L-this.lame.R)))*D,'YXZ'));for(const[q,k]of[['L',1],['R',-1]])J['shoulder'+q].position.copy(this.R['sh'+q]).add(v1.set(-k*.05,-.17,.03).multiplyScalar(this.limp[q])).add(this.yank[q]);
    J.torso.quaternion.setFromEuler(eu.set((c.tor[0]+s.tor[0]+br*.7+21*this.lowN)*D,(c.tor[2]+s.tor[2]+this.twist)*D,-(c.tor[1]+s.tor[1]+sw*.8)*D,'YXZ'));J.torso.getWorldQuaternion(this.TF.q);this.TF.p.copy(this.R.chest).applyQuaternion(this.TF.q).add(this.w('torso',v1))}
  limbs(t,arms){const c=this.cur,J=this.J,R=this.R;for(const[s,k]of[['L',1],['R',-1]]){
      const f=this.footLocal(s),yaw=f[3]*D,hh=R['foot'+s],pi=f[4]*D*.62,toe=R.toe,fq=new T.Quaternion().setFromEuler(eu.set(pi,yaw,0,'YXZ')),piv=V3(0,-hh,toe).applyAxisAngle(UP,yaw).add(v1.set(f[0],hh+f[2],f[1])),an=V3(0,hh,-toe).applyQuaternion(fq).add(piv);
      this.limb('hip'+s,'knee'+s,'ankle'+s,an,V3(Math.sin(yaw)*.8+k*.12,0,1),false);J['ankle'+s].quaternion.copy(J['knee'+s].getWorldQuaternion(q2).invert().multiply(fq));
      const H=this.hands[s],pole=V3(c[s+'p'][0]*k,c[s+'p'][1],c[s+'p'][2]).applyQuaternion(this.TF.q);if(this.limp[s]>.005)pole.lerp(v1.set(k*.35,0,-1),this.limp[s]);if(H.w>0&&H.pole)pole.lerp(H.pole,H.w);this.limb('shoulder'+s,'elbow'+s,'wrist'+s,arms[s],pole,true);const wk=(1-H.w)*(1-this.limp[s]);this.set('wrist'+s,c[s+'w'][0]*wk,c[s+'w'][1]*wk,c[s+'w'][2]*wk);if(H.w>0&&H.palm){const n=J['wrist'+s],y=v1.set(0,1,0).applyQuaternion(J['elbow'+s].getWorldQuaternion(q2));if(H.aim)y.copy(H.aim).normalize().negate();const x=v2.copy(H.palm).multiplyScalar(s=='R'?1:-1);x.addScaledVector(y,-x.dot(y)).normalize();m1.makeBasis(x,y,v3.crossVectors(x,y));q1.setFromRotationMatrix(m1);n.quaternion.slerp(q2.invert().multiply(q1),H.w)}
      // a wrist that is being aimed turns at a real speed, it never flips over in one frame
      const W=J['wrist'+s].quaternion;H.q??=W.clone();if(H.w>0&&H.aim){q1.copy(W);W.copy(H.q).rotateTowards(q1,(H.turn||15)*clampN(t-(H.t??t),0,.05))}H.q.copy(W);H.t=t}
    J.ramL.position.y=R.ram-c.ram[0]*.36;if(!this.topless){this.set('hatch_top',-72*this.hatT,0,0);this.set('hatch_low',78*this.hatL,0,0)}if(this.look!==0)this.set('eye',Math.sin(t*.9)*3+Math.sin(t*2.3)*1.2,0,Math.sin(t*.6)*9+Math.sin(t*1.7+1)*4)}
  /* ---- no power, no pilot: every joint goes slack and the body falls as weights on rods ---- */
  ragdoll(push,onLand){const J=this.J,P={},W=(n,o,r,k)=>P[n]={p:o,o:o.clone(),r,k,hit:0,m:{e:2,w:3,k:2,a:3}[n[0]]||1,up:{e:'s',w:'e',k:'h',a:'k'}[n[0]]},tl=(x,y,z)=>J.torso.localToWorld(V3(x,y,z));this.place();
    W('hL',this.w('hipL'),.6,.25);W('hR',this.w('hipR'),.6,.25);W('sL',this.w('shoulderL'),.72,1);W('sR',this.w('shoulderR'),.72,1);W('F',tl(0,1.3,.95),.08,.8);W('B',tl(0,1.7,-1.45),.08,.8);W('T',tl(0,2.9,.1),.12,1.2);
    for(const q of['L','R']){W('e'+q,this.w('elbow'+q),.45,.7);W('w'+q,this.w('wrist'+q),.42,.5);W('k'+q,this.w('knee'+q),.5,.1);W('a'+q,this.w('ankle'+q),.5,0)}
    const links=[],core=['hL','hR','sL','sR','F','B','T'],ln=(a,b,min)=>links.push([P[a],P[b],P[a].p.distanceTo(P[b].p),min]);for(let i=0;i<7;i++)for(let j=0;j<i;j++)ln(core[i],core[j]);
    for(const q of['L','R']){ln('s'+q,'e'+q);ln('e'+q,'w'+q);ln('h'+q,'k'+q);ln('k'+q,'a'+q);links.push([P['h'+q],P['a'+q],1.15,1],[P['s'+q],P['w'+q],1.0,1],[P['e'+q],P[q=='L'?'sR':'sL'],2.5,1],[P['w'+q],P['h'+(q=='L'?'R':'L')],1.9,1],[P['w'+q],P.F,1.15,1],[P['w'+q],P.B,1.15,1],[P['k'+q],P['k'+(q=='L'?'R':'L')],1.1,1]);}
    for(const n in P){const q=P[n];q.o.addScaledVector(push,-q.k/240)}
    this.g.updateMatrixWorld(true);const m=(o=V3())=>o.copy(P.hL.p).add(P.hR.p).multiplyScalar(.5);this.rag={P,links,t:0,left:0,m,m0:m(),B0:this.ragBasis(P,new T.Matrix4()).invert(),g0:this.g.matrixWorld.clone(),bend:{},onLand,wq:{}};this.act=null;this.vel.set(0,0,0);this.push.set(0,0,0)}
  ragBasis(P,o){const x=v1.copy(P.sL.p).sub(P.sR.p).normalize(),y=v2.copy(P.sL.p).add(P.sR.p).sub(P.hL.p).sub(P.hR.p);y.addScaledVector(x,-y.dot(x)).normalize();o.makeBasis(x,y,v3.crossVectors(x,y));return o.setPosition(P.hL.p.x/2+P.hR.p.x/2,P.hL.p.y/2+P.hR.p.y/2,P.hL.p.z/2+P.hR.p.z/2)}
  ragStep(d){const G=this.rag,P=G.P,h=1/240,dl=V3(),fw=V3();G.t+=d;if(G.t<7&&!G.asleep){G.left+=d;while(G.left>=h){G.left-=h;const drag=G.t<.5?.9965:.9992-.03*clampN(((G.down||0)-.5)/1.2,0,1);if(G.down!==undefined)G.down+=h;G.low=0;
      for(const n in P){const q=P[n],x=q.p.x,y=q.p.y,z=q.p.z;q.p.x+=(x-q.o.x)*drag;q.p.y+=(y-q.o.y)*(G.down!==undefined&&y>q.o.y?.6:drag)-11*h*h;q.p.z+=(z-q.o.z)*drag;q.o.set(x,y,z)}
      // stiff heavy joints: a limb can swing against the part it hangs from only slowly
      for(const n in P){const q=P[n];if(!q.up)continue;const u=P[q.up+n[1]],f=.009;q.o.x+=((q.p.x-q.o.x)-(u.p.x-u.o.x))*f;q.o.y+=((q.p.y-q.o.y)-(u.p.y-u.o.y))*f*.5;q.o.z+=((q.p.z-q.o.z)-(u.p.z-u.o.z))*f}
      for(let i=0;i<9;i++){for(const[a,b,l,min]of G.links){dl.copy(b.p).sub(a.p);const c=dl.length()||1e-4;if(min&&c>=l)continue;dl.multiplyScalar((c-l)/c*(min?.2:1)/(a.m+b.m));a.p.addScaledVector(dl,a.m);b.p.addScaledVector(dl,-b.m);if(min){a.o.addScaledVector(dl,a.m);b.o.addScaledVector(dl,-b.m)}}
        // knees only fold one way
        if(!i)dl.copy(P.sL.p).sub(P.sR.p).normalize();if(!i)for(const s of['L','R']){const k=P['k'+s],a=P['h'+s],b=P['a'+s];fw.copy(b.p).sub(a.p).cross(dl);if(fw.lengthSq()<.04)continue;fw.normalize();const e=.1-((k.p.x-a.p.x)*fw.x+(k.p.y-a.p.y)*fw.y+(k.p.z-a.p.z)*fw.z);if(e>0)for(const[q,x]of[[k,.04],[a,-.01],[b,-.03]]){q.p.addScaledVector(fw,e*x);q.o.addScaledVector(fw,e*x)}}
        // it can fall any way it likes except head over heels: the hips never pass over the shoulders
        const over=(P.hL.p.y+P.hR.p.y-P.sL.p.y-P.sR.p.y)/2-.1;if(over>0)for(const[n,x]of[['sL',.12],['sR',.12],['T',.12],['hL',-.12],['hR',-.12]]){P[n].p.y+=over*x;P[n].o.y+=over*x}
        for(const n in P){const q=P[n];if(q.p.y<q.r)q.p.y=q.r}
        const low=1.06-(P.hL.p.y+P.hR.p.y)/2;if(low>0){G.down??=0;G.low=1;P.hL.p.y+=low;P.hR.p.y+=low}}
      // a dead machine only ever loses energy: anything the joint limits add is taken back out of the motion
      let ke=0,pe=0;for(const n in P){const q=P[n];ke+=q.p.distanceToSquared(q.o)/(2*h*h*q.m);pe+=11*q.p.y/q.m}G.E=Math.min(G.E??1e9,ke+pe);if(ke+pe>G.E+3&&ke>0){const f=Math.sqrt(clampN((G.E+3-pe)/ke,0,1));for(const n in P){const q=P[n];q.o.lerpVectors(q.p,q.o,f)}}
      for(const n in P){const q=P[n];q.hit-=h;if(q.p.y<=q.r+.002||G.low&&n[0]=='h'){const v=(q.o.y-q.p.y)/h;if(v>1.6&&q.hit<0){q.hit=.5;G.onLand?.(n,q.p,v)}q.o.x+=(q.p.x-q.o.x)*.09;q.o.z+=(q.p.z-q.o.z)*.09;if(v>0)q.o.y=q.p.y-Math.min(.004,v*h*.16)}}}
      // once it has settled it is scrap: nothing twitches any more
      if(G.down>.8){let v=0;for(const n in P)v=Math.max(v,P[n].p.distanceTo(P[n].o)/h);G.calm=v<.12?(G.calm||0)+d:0;if(G.calm>.25)G.asleep=true}}
    const g=this.g;m2.copy(this.ragBasis(P,m1)).multiply(G.B0).multiply(G.g0);m2.decompose(g.position,g.quaternion,fw);g.updateMatrixWorld(true);
    fw.copy(P.F.p).sub(P.B.p).normalize();for(const s of['L','R'])for(const[a,b,c,arm]of[['h','k','a',0],['s','e','w',1]]){const N=arm?['shoulder','elbow','wrist']:['hip','knee','ankle'],A=this.w(N[0]+s),off=A.clone().sub(P[a+s].p),M=P[b+s].p.clone().add(off),C=P[c+s].p.clone().add(off),dir=C.clone().sub(A).normalize(),pp=M.clone().sub(A);pp.addScaledVector(dir,-pp.dot(dir));const key=a+s,L=G.bend[key]??=arm?fw.clone().negate():fw.clone();if(pp.length()>.12)L.lerp(pp.normalize(),.5).normalize();const q=L.clone().addScaledVector(dir,-L.dot(dir)).normalize(),n=arm?V3().crossVectors(dir,q):V3().crossVectors(q,dir);
      this.turn(this.J[N[0]+s],this.J[N[1]+s].position.clone().normalize(),M.clone().sub(A).normalize(),n);const M2=this.w(N[1]+s);this.turn(this.J[N[1]+s],this.J[N[2]+s].position.clone().normalize(),C.sub(M2).normalize(),n);this.J[N[2]+s].quaternion.slerp(REST,1-Math.exp(-2*d))}}
  place(){const g=this.g;g.quaternion.setFromAxisAngle(UP,this.yaw);g.position.copy(this.pos);g.position.y+=this.height;if(0){const a=this.fall*84*D,piv=v1.set(0,0,-1.15);q1.setFromAxisAngle(X,-a);v2.copy(piv).applyQuaternion(q1);v3.copy(piv).sub(v2).applyQuaternion(g.quaternion);g.position.add(v3);g.position.y-=this.fall**2*1.15;g.quaternion.multiply(q1)}g.updateMatrixWorld(true)}
  // world-space overrides for the hands (finisher), else the animated target
  arm(s,p){const H=this.hands[s];if(H.w<=0)return p;return p.lerp(this.toBase(H.p),H.w)}
  toBase(p){const o=v2.copy(p);o.y-=this.height;return o.sub(this.pos).applyAxisAngle(UP,-this.yaw)}
  update(d,t,vic,onHit){this.grips();if(this.rag)return this.ragStep(d);this.springs(d);this.sag(d);this.pos.addScaledVector(this.vel,d).addScaledVector(this.push,d);this.push.multiplyScalar(Math.exp(-5.5*d));this.pos.y=0;   // a shove never drives it into the ground
   
    if(!this.act){this.rest+=d;if(this.rest>1.1)this.combo=0;const g=this.goal(),f=1-Math.exp(-(this.ease||8)*d);for(const n in this.cur)for(let i=0;i<this.cur[n].length;i++)this.cur[n][i]+=(g[n][i]-this.cur[n][i])*f;this.walk(d);this.body(t);const a={};for(const[s,k]of[['L',1],['R',-1]]){a[s]=this.spot(this.cur[s],k,this.cur.pel);if(!this.hands[s].w)this.clear(a[s]);a[s]=this.arm(s,this.hang(s,k,a[s]))}this.limbs(t,a);this.place();return}
    // small sub-steps while a fist is travelling, so it can never jump through armour
    let left=d*this.rate;do{const a=this.act;if(!a)break;const live=vic&&!a.hit&&a.t+left>=a.m.from&&a.t<=a.m.until,h=live?Math.min(left,.006):left;left-=h;a.t+=h;
      if(a.t>=a.m.chain&&this.queue.length){this.begin(...this.queue.shift());left=Math.max(left,1e-3);continue}
      if(live){const o=this.lastFist={};for(const s of a.m.arms)o[s]=this.J[PROBE[s][0][0]].localToWorld(PROBE[s][0][1].clone())}this.track(a,t,h/this.rate);
      if(!a.swung&&a.m.swing!==undefined&&a.t>=a.m.swing+.08){a.swung=true;this.on('swing',a.m.arms[0],a.m.k)}
      if(live&&a.t>=a.m.from){let b=null,bs;for(const s of a.m.arms){const c=this.touch(vic,s);if(c&&(!b||c.depth>b.depth)){b=c;bs=s}}if(b){a.hit=true;b.dir=b.c.clone().sub(this.lastFist?.[bs]||this.pos).normalize();this.settle(vic,bs,b,t);onHit(this,vic,a.m,bs,b);left=0}}
      while(a.n<(a.m.ev?.length||0)&&a.t>=a.m.ev[a.n][0]){const e=a.m.ev[a.n++];if(e[1]=='stomp')this.on('stomp',e[2],e[3]);if(e[1]=='slam'&&!a.hit)this.on('slam','L',e[3])}
      if(this.act===a&&a.t>=a.m.end){this.act=null;this.rest=0}}while(left>1e-5)}
  track(a,t,h){const cur=this.cur;a.to=this.goal();for(const n in cur)if(n=='fL'||n=='fR')cur[n]=this.foot(a,n,a.t);else if(n!='L'&&n!='R'){const[p,k,f]=this.span(a,n,a.t);cur[n]=p.v.map((v,i)=>v+(k.v[i]-v)*f)}
    this.walk(h);this.body(t);const arms=this.armsNow={};for(const[s,k]of[['L',1],['R',-1]]){const[p,q,f]=this.span(a,s,a.t),A=this.spot(p.v,k,cur.pel),B=this.spot(q.v,k,cur.pel);if(q.arc){const Q=this.spot(q.arc,k,cur.pel);arms[s]=A.multiplyScalar((1-f)**2).addScaledVector(Q,2*f*(1-f)).addScaledVector(B,f*f)}else arms[s]=A.lerp(B,f);this.clear(arms[s]);cur[s]=this.unspot(arms[s],k);arms[s]=this.arm(s,this.hang(s,k,arms[s]))}
    this.limbs(t,arms);this.place()}
  // does this arm's fist touch the other mech?
  touch(vic,s){let best=null;for(const[j,o,r]of PROBE[s]){const c=this.J[j].localToWorld(o.clone());for(const b of vic.boxes){if(/^(sh|el|wr)/.test(b.j)&&vic.gone[b.j.slice(-1)])continue;const n=vic.J[b.j];m1.copy(n.matrixWorld).invert();const l=v1.copy(c).applyMatrix4(m1),q=v2.copy(l).clamp(b.a,b.b),d=l.distanceTo(q);if(d<r&&(!best||r-d>best.depth)){const nrm=d>.02?v3.copy(l).sub(q).transformDirection(n.matrixWorld):v3.copy(this.pos).sub(vic.pos).setY(0).normalize();best={depth:r-d,j:b.j,zone:b.zone,c,r,n:nrm.clone(),p:q.clone().applyMatrix4(n.matrixWorld)}}}}return best}
  // put the knuckles exactly on the real armour surface, and leave them there
  settle(vic,s,b,t){const back=this.facing().negate(),n=b.n.lerp(back,.55).normalize(),ray=new T.Raycaster(b.c.clone().addScaledVector(n,1.1),n.clone().negate(),0,2.6),M=[...(vic.skin[b.j]||[])];if(b.j=='torso')M.push(...vic.skin.hatch_low,...vic.skin.hatch_top,...vic.skin.eye);
    const h=ray.intersectObjects(M.filter(m=>m.parent),false)[0];let off=b.depth;if(h){b.p.copy(h.point);b.mesh=h.object;off=clampN(b.r-.04-(h.distance-1.1),-.6,.9)}
    const k=s=='L'?1:-1,p=this.armsNow[s];p.copy(this.J['wrist'+s].getWorldPosition(v1).addScaledVector(n,off));p.y-=this.height;p.sub(this.pos).applyAxisAngle(UP,-this.yaw);this.body(t);this.cur[s]=this.unspot(p,k);this.limbs(t,this.armsNow);this.place()}
  // push the armour in around a point and tilt its normals to match, so the dent catches the light
  dent(j,p,n,k){const names=j=='torso'?['torso','hatch_low','hatch_top','eye']:[j],rad=.34+.2*k,dep=.05+.07*k;for(const a of names)for(const m of this.skin[a]||[]){if(!m.parent)continue;const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,A=P.array,B=N.array,P0=g.userData.p0;if(!P0)continue;m1.copy(m.matrixWorld).invert();const c=v1.copy(p).applyMatrix4(m1),q=v2.copy(n).transformDirection(m1);let hit=0;
      for(let i=0;i<A.length;i+=3){const x=A[i]-c.x,y=A[i+1]-c.y,z=A[i+2]-c.z,r2=(x*x+y*y+z*z)/(rad*rad);if(r2>=1)continue;const f=(1-r2)**2,wob=.8+.4*Math.abs(Math.sin(A[i]*31+A[i+1]*23+A[i+2]*37)),h=dep*f*wob,o=Math.hypot(A[i]-P0[i],A[i+1]-P0[i+1],A[i+2]-P0[i+2]);if(o>.22)continue;hit=1;
        A[i]-=q.x*h;A[i+1]-=q.y*h;A[i+2]-=q.z*h;const g2=-4*(1-r2)/(rad*rad)*dep*Math.max(0,B[i]*q.x+B[i+1]*q.y+B[i+2]*q.z)*1.5;let nx=B[i]+x*g2,ny=B[i+1]+y*g2,nz=B[i+2]+z*g2,l=Math.hypot(nx,ny,nz)||1;B[i]=nx/l;B[i+1]=ny/l;B[i+2]=nz/l}
      if(hit){P.needsUpdate=N.needsUpdate=true}}}
  mend(){for(const j in this.skin)for(const m of this.skin[j]){const g=m.geometry;if(!g.userData.p0)continue;g.attributes.position.array.set(g.userData.p0);g.attributes.normal.array.set(g.userData.n0);g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true}}
}
const basis=(a,n,o)=>{const z=V3().crossVectors(a,n).normalize();return o.makeBasis(a,V3().crossVectors(z,a).normalize(),z)};
return{Mech,GSET,KNEEL,SLUMP,FALLING,MOVES,GUARD,BLOCK,STUN,E,V3,clampN,clone,wrap,D}};
