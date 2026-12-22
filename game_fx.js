// Impact effects for the mech brawler: sparks, dust, debris, scars, smoke, fluids. One global, makeFX(THREE, scene, opts).
// opts: ground(x,z)->height, sun:Vector3 (toward the sun), paint:[colours of torn armour], wind:Vector3, now:()=>ms (clock for flashes)
// Everything is pooled. Draw calls: sparks+droplets 1, soft particles 1, debris 1 (+1 shadow), scars 1, ground stains 1, motes 1.
const makeFX=(T,S,opts={})=>{
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),R=Math.random,rr=(a,b)=>a+(b-a)*R(),PI2=Math.PI*2,{sin,cos,sqrt,exp,min,max,abs,floor,hypot}=Math;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,len=(x,y)=>sqrt(x*x+y*y),ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
const gy=opts.ground||(()=>0),now=opts.now||(()=>performance.now()),wind=(opts.wind||V(.75,0,.3)).clone(),G=9.8;
const root=new T.Group();root.name='fx';S.add(root);
const rgb=c=>{const k=new T.Color(c);return[k.r,k.g,k.b]};
const PAINT=(opts.paint||['#4a4a37','#545140','#3e3f32','#75654a','#33342f']).map(rgb),DUST=rgb('#b3946a'),DIRT=rgb('#86704f'),SOOT=[.027,.029,.029],GREY=[.112,.118,.118];
// scratch vectors, never kept
const N=V(),A=V(),B=V(),D=V(),P=V(),Q=V(),C=V(),X=V(),Y=V(),q1=new T.Quaternion(),m1=new T.Matrix4(),m2=new T.Matrix4();
const basis=n=>{A.set(abs(n.y)>.9?1:0,abs(n.y)>.9?0:1,0).cross(n).normalize();B.crossVectors(n,A)};       // A = sideways, B = up along the surface
const cone=(o,d,s)=>{let x,y,z;do{x=R()*2-1;y=R()*2-1;z=R()*2-1}while(x*x+y*y+z*z>1);return o.set(d.x+x*s,d.y+y*s,d.z+z*s).normalize()};

/* ---------- textures ---------- */
const NS=256,field=(s,p0)=>{const f=new Float32Array(NS*NS);let amp=.5,tot=0;       // tileable fractal noise 0..1
  let h=s*7919+13;const rnd=()=>(h=(h*1664525+1013904223)>>>0)/4294967296;
  for(let p=p0;p<=128;p*=2){const g=new Float32Array(p*p);for(let i=0;i<g.length;i++)g[i]=rnd();const c=NS/p;
    for(let y=0;y<NS;y++){const v=y/c,j=floor(v),b=v-j,w=b*b*(3-2*b),j0=j*p,j1=(j+1)%p*p;for(let x=0;x<NS;x++){const u=x/c,i=floor(u),a=u-i,q=a*a*(3-2*a),i1=(i+1)%p;
      const a0=g[j0+i],a1=g[j1+i];f[y*NS+x]+=amp*(a0+(g[j0+i1]-a0)*q+(a1+(g[j1+i1]-a1)*q-a0-(g[j0+i1]-a0)*q)*w)}}tot+=amp;amp*=.56}
  let lo=9,hi=-9;for(const v of f){lo=min(lo,v);hi=max(hi,v)}for(let i=0;i<f.length;i++)f[i]=(f[i]-lo)/(hi-lo);return f};
const F=[field(1,4),field(2,4),field(3,8)];
const nz=(f,x,y)=>{const i=floor(x),j=floor(y),a=x-i,b=y-j,x0=i&255,x1=(i+1)&255,y0=(j&255)<<8,y1=((j+1)&255)<<8,g=F[f],p=g[y0+x0],q=g[y1+x0],u=p+(g[y0+x1]-p)*a;return u+(q+(g[y1+x1]-q)*a-u)*b};
const tex=(d,w,srgb)=>{const t=new T.DataTexture(d,w,w,T.RGBAFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t};
// Paints one tile of an atlas: dens(u,v) in -1..1 gives thickness; rg = surface slope for lighting, a = thickness
function tile(out,W,tx,ty,n,dens,bump=5){const f=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)f[y*n+x]=dens((x+.5)/n*2-1,(y+.5)/n*2-1);
  const e=max(1,n>>6);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const j=y*n+x,dx=(f[x<e?j:j-e]-f[x>=n-e?j:j+e])*bump,dy=(f[y<e?j:j-e*n]-f[y>=n-e?j:j+e*n])*bump,l=1/sqrt(1+dx*dx+dy*dy),o=((ty+y)*W+tx+x)*4;
    out[o]=127.5+127*dx*l;out[o+1]=127.5+127*dy*l;out[o+2]=255*f[y*n+x];out[o+3]=255*cl(f[y*n+x])}}
const RING=16,FLASH=12,GRIT=[9,13],PUFF=6;
const softTex=(()=>{const W=1024,o=new Uint8Array(W*W*4);
  for(let i=0;i<PUFF;i++){const bl=Array.from({length:11},(_,j)=>{const a=R()*PI2,r=j?rr(.12,.5):0;return[cos(a)*r,sin(a)*r,j?rr(.16,.4):.5]}).flat(),s=i*37;       // billows
    tile(o,W,(i&3)*256,(i>>2)*256,256,(u,v)=>{const wx=(nz(0,u*70+s,v*70)-.5)*.42,wy=(nz(1,u*70,v*70+s)-.5)*.42;let h=0;for(let j=0;j<33;j+=3){const p=u+wx-bl[j],q=v+wy-bl[j+1],r=bl[j+2],d=p*p+q*q;if(d<r*r)h=max(h,sqrt(1-sqrt(d)/r)*(.55+r))}if(h<.05)return 0;
      const n=nz(2,u*115+s,v*115),m=nz(0,u*190,v*190+s);return cl(h*1.12-.62*(1-n)-.24*(1-m)+.1)*ss(1,.72,len(u,v))},4)}
  for(let i=0;i<3;i++){const s=i*61+20,b=rr(-.25,.25);                                                                                 // jets: thrown toward +v, ragged head, combed tail
    tile(o,W,[2,3,0][i]*256,[1,1,2][i]*256,256,(u,v)=>{const y=v*.5+.5,x=u-b*y*y+(nz(1,u*30+s,v*42)-.5)*.5*y,w=.1+.62*y**.75,c=nz(0,x*150+s,v*34),d=nz(2,x*90,v*80+s);
      return cl((1-(x/w)**2)*1.15-.75*(1-c)-.5*(1-d)*y+.12)*ss(0,.12,y)*ss(1,.66,y+(d-.5)*.35)*ss(1,.8,abs(u))},4)}
  for(const[i,[tx,ty]]of[[1,2],[1,3]].entries()){const g=new Float32Array(65536);                                                       // grit: a thrown scatter of grains and droplets
    for(let j=0;j<(i?95:210);j++){const a=R()*PI2,d=R()**.7*.9,x=128+cos(a)*d*118,y=128+sin(a)*d*118,r=(i?rr(1.2,5.5):rr(.7,2.6))*(1.15-d*.7),l=rr(1,i?2.6:1.6),h=rr(.55,1);
      for(let b=-14;b<15;b++)for(let c=-14;c<15;c++){const X=floor(x+c),Y=floor(y+b);if(X<1||Y<1||X>254||Y>254)continue;const q=cl(r+.6-len((X-x)*(1+l*.15),(Y-y)/l));if(q>0)g[Y*256+X]=max(g[Y*256+X],q*h)}}
    tile(o,W,tx*256,ty*256,256,(u,v)=>g[floor((v+1)*128)*256+floor((u+1)*128)],2)}
  tile(o,W,0,768,256,(u,v)=>{const r=len(u,v),a=Math.atan2(v,u)/PI2*256,ray=.2+.8*nz(2,a*1.5,9)**2.2+.25*nz(0,a*4,77)**3;return cl(cl(1.25-r/(ray*.95))**1.6+cl(1-r*3.4)*1.2)*ss(1,.8,r)});
  tile(o,W,512,512,512,(u,v)=>{const r=len(u,v),a=Math.atan2(v,u)/PI2*256,w=(nz(0,a*2,40)-.5)*.36+(nz(2,a*7,130)-.5)*.1,n=nz(1,a*6,r*60),m=nz(2,a*14,r*26+90),x=r-.76-w;       // shock ring: sharp front, combed tail
    return cl((x>0?1-x/.07:exp(x*7))*(.55+.75*n)*ss(.4,.62,nz(1,a*2,150))-.45*(1-m)*(x<0?1:.6))*1.25*ss(1,.95,r)*ss(.25,.6,r)});
  return tex(o,W)})();
// Scars: bare metal with scratches and a dent, chipped paint edge, burnt halo. map = colour + coverage, aux = slope xy, metal, heat
const[scarMap,scarAux]=(()=>{const W=512,a=new Uint8Array(W*W*4),b=new Uint8Array(W*W*4),n=256,h=new Float32Array(n*n);
  for(let t=0;t<4;t++){const s=t*53+7,sx=[1,1.25,.9,1.5][t],sy=[1,.8,1.05,.62][t],an=rr(-.5,.5),ca=cos(an),sa=sin(an),ox=(t&1)*n,oy=(t>>1)*n,core=new Float32Array(n*n),rad=new Float32Array(n*n);
    const hot=new Float32Array(n*n),lines=Array.from({length:5},(_,j)=>[rr(-.3,.3)*(j?1:.3),rr(-.32,.32)*(j?1:.2),j?rr(.14,.42):.5,j?rr(.014,.026):.05,rr(-.3,.3)]).flat();       // gouges: long, thin, nearly parallel
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u0=(x+.5)/n*2-1,v0=(y+.5)/n*2-1,u=(u0*ca+v0*sa)/sx,v=(v0*ca-u0*sa)/sy,i=y*n+x,r=len(u,v),g=nz(0,u0*80+s,v0*80),e=nz(2,u0*130,v0*130+s),c=nz(1,u*13+s,v*200),ang=Math.atan2(v,u)/PI2*256;
      let l=0;if(r<1.1)for(let j=0;j<25;j+=5){const lx=lines[j],ly=lines[j+1],le=lines[j+2],lw=lines[j+3],sk=lines[j+4],p=(u-lx)/le;if(p*p>=1)continue;const w=lw*(1-p*p)**.6*(e*2.2-.35)*(.4+1.2*c),d=abs(v-ly-sk*(u-lx)-(g-.5)*.16);if(w>0&&d<w)l=max(l,1-d/w)}
      core[i]=max(ss(.44,.33,r*1.02+(g-.5)*.62+(e-.5)*.7+(c-.5)*.4),ss(0,.35,l));hot[i]=l;       // chipped paint, broken up at the rim
      rad[i]=r+(g-.5)*.5+(nz(2,ang*7,s)-.5)*.26*r;h[i]=-.5*exp(-r*r*9)*(1+.8*(g-.5))-.07*l+core[i]*(-.01+.02*(c-.5)+.012*(e-.5))}
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,o=((oy+y)*W+ox+x)*4,dx=((h[i-1]||0)-(h[i+1]||0))*10,dy=((h[i-n]||0)-(h[i+n]||0))*10,l=1/sqrt(1+dx*dx+dy*dy),c=core[i],e=nz(2,x*1.7+s,y*1.7),k=hot[i],w=max(abs(x/n*2-1),abs(y/n*2-1));
      const burn=ss(.98,.2,rad[i])*(.45+.55*e),scr=ss(.6,.78,nz(1,(x*ca+y*sa)*.12+s,(y*ca-x*sa)*2.6)),v=mix(17,mix(70,40,burn)+55*scr*e+72*k,c);
      a[o]=v*(c>.5?.97:1.04);a[o+1]=v*(c>.5?.99:.97);a[o+2]=v*(c>.5?1.04:.88);a[o+3]=255*max(c*ss(1,.9,w),cl(burn*1.05)*ss(1,.7,w)*.92);
      b[o]=127.5+127*dx*l;b[o+1]=127.5+127*dy*l;b[o+2]=255*c*cl(.55+.3*scr+.5*k);b[o+3]=255*cl(k*.9+c*(.1+.4*e)*ss(.36,.05,rad[i]))}}
  return[tex(a,W,true),tex(b,W)]})();
const stainTex=(()=>{const W=256,o=new Uint8Array(W*W*4);for(let t=0;t<4;t++){const dr=Array.from({length:16},()=>{const a=R()*PI2,d=rr(.35,.85);return[cos(a)*d,sin(a)*d,rr(.03,.13)*(1.1-d*.6)]}).flat(),s=t*71;       // height field: threshold falls as it spreads
  tile(o,W,(t&1)*128,(t>>1)*128,128,(u,v)=>{const a=Math.atan2(v,u)/PI2*256,r=sqrt(u*u+v*v);let h=1.05-r/(.34+.42*nz(0,a*2,s)**1.5+.2*nz(2,a*5,s+9)**2);for(let j=0;j<48;j+=3){const p=u-dr[j],y=v-dr[j+1],q=dr[j+2]*1.6,d=p*p+y*y;if(d<q*q)h=max(h,1-sqrt(d)/q)};return cl(h*.9+(nz(1,u*120+s,v*120)-.5)*.22)*ss(1,.9,r)},2)}return tex(o,W)})();

/* ---------- shared uniforms ---------- */
const uSun={value:(opts.sun||V(-8,11,13)).clone().normalize()},uH={value:900},uCam={value:V()},uT={value:0},uF0={value:new T.Vector4()},uF1={value:new T.Vector4()};
if(!opts.sun)S.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)uSun.value.copy(o.position).sub(o.target.position).normalize()});
const mat=(u,vs,fs)=>new T.ShaderMaterial({uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...u},vertexShader:'#include <common>\n#include <fog_pars_vertex>\n'+vs,fragmentShader:'#include <common>\n#include <fog_pars_fragment>\n'+fs,
  fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});   // premultiplied: glow and smoke in one pass
const OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n';
const quads=(cap,stride,layout,material,order)=>{const g=new T.InstancedBufferGeometry(),b=new T.InstancedInterleavedBuffer(new Float32Array(cap*stride),stride);b.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);let o=0;for(const[n,s]of layout){g.setAttribute(n,new T.InterleavedBufferAttribute(b,s,o));o+=s}
  g.instanceCount=0;const m=new T.Mesh(g,material);m.frustumCulled=false;m.renderOrder=order;m.matrixAutoUpdate=false;root.add(m);m.send=n=>{g.instanceCount=n;b.clearUpdateRanges();if(n){b.addUpdateRange(0,n*stride);b.needsUpdate=true}};m.data=b.array;return m};

/* ---------- streaks: hot sparks, grit, droplets ---------- */
const SPN=1500,HOT=0,SAND=1,OIL=2,BLOOD=3,ZS=12;
const spM=quads(SPN,ZS,[['iP',3],['iV',3],['iC',4],['iS',2]],mat({uH},`attribute vec3 iP,iV;attribute vec4 iC;attribute vec2 iS;uniform float uH;varying vec4 vC;varying vec3 vQ;
void main(){vec4 a=viewMatrix*vec4(iP,1.),b=viewMatrix*vec4(iP-iV,1.);vec3 d=a.xyz-b.xyz;float L=length(d);d=L>1e-4?d/L:vec3(0.,1.,0.);vec3 s=cross(d,normalize(a.xyz));float sl=length(s);s=sl>.02?s/sl:vec3(1.,0.,0.);
 float px=2.*max(.05,-a.z)/(projectionMatrix[1][1]*uH),w=max(iS.x,px*.62),h=w*mix(1.6,3.6,iS.y)*(position.y>0.?1.:mix(1.,.5,iS.y));vC=iC;vC.a*=pow(iS.x/w,.65)*smoothstep(.25,.9,-a.z);
 vec4 mvPosition=position.y>0.?a:b;mvPosition.xyz+=s*position.x*h+d*position.y*h;vQ=vec3(position.x*h/w,position.y>0.?L+h:-h,L);vQ.yz/=w;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,`varying vec4 vC;varying vec3 vQ;
void main(){float y=vQ.y<0.?vQ.y:max(0.,vQ.y-vQ.z),r=vQ.x*vQ.x+y*y,t=clamp(vQ.y/max(vQ.z,.001),0.,1.),hot=step(.5,vC.r+vC.g*.0);
 float tail=vQ.z<1.5?1.:hot<.5?1.:mix(.06,1.,t),core=exp(-r*1.9/(.25+.75*t*t+.75*(1.-t)*step(vQ.z,1.5)))*tail,halo=exp(-r*.42)*tail*.16;if(vC.a<0.)discard;
 vec3 c=hot>.5?vC.rgb*mix(vec3(1.,.42,.16),vec3(1.),smoothstep(.12,.6,core)):vC.rgb;float a=hot>.5?core+halo:smoothstep(.1,.45,core);
 gl_FragColor=vec4(c,1.);${OUT} a=min(1.,a*1.25)*vC.a;gl_FragColor=vec4(gl_FragColor.rgb*a,a*(hot>.5?.8:1.));}`),6);
const sp=Array.from({length:SPN},()=>({x:.1,y:.1,z:.1,vx:.1,vy:.1,vz:.1,age:.1,life:.1,w:.1,heat:.1,mode:0,drag:.1,pop:false,fl:.1,b:0}));let spn=0,spc=0;
const RAMP=[[.5,.025,.001],[1.6,.13,.004],[3.4,.45,.012],[5.6,1.15,.04],[8.5,2.7,.2],[11,5.4,1.1]];
const COL=[null,DUST.map(v=>v*.8),[.012,.009,.006],[.05,.0025,.002]];
function streak(p,v,life,w,mode=HOT,heat=1,pre=.022){const o=spn<SPN?sp[spn++]:sp[spc++%SPN],t=R()*pre;o.vx=v.x;o.vy=v.y;o.vz=v.z;o.x=p.x+v.x*t;o.y=p.y+v.y*t;o.z=p.z+v.z*t;o.age=t+.001;o.life=life;o.w=w;o.mode=mode;o.heat=heat;o.drag=mode==HOT?rr(1,3.2):mode==SAND?2.4:.5;o.pop=mode==HOT&&heat>.8&&R()<.09;o.fl=R();o.b=0;return o}
function stepStreaks(dt){const a=spM.data;let n=0;
  for(let i=0;i<spn;i++){const o=sp[i];o.age+=dt;if(o.age>=o.life){sp[i--]=sp[--spn];sp[spn]=o;continue}
    if(o.pop&&o.age>o.life*.55){o.pop=false;P.set(o.x,o.y,o.z);for(let j=0;j<4;j++){Q.set(o.vx*.5+rr(-3,3),o.vy*.5+rr(-2,3),o.vz*.5+rr(-3,3));streak(P,Q,rr(.08,.2),o.w*.55,HOT,1.05,.002)}}       // some steel sparks fork
    const f=exp(-o.drag*dt);o.vx*=f;o.vz*=f;o.vy=o.vy*f-G*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
    if(o.vy<0){const g=gy(o.x,o.z)+.012;if(o.y<g){if(o.mode>SAND){if(R()<(o.mode==OIL?.28:.6))stain(o.x,o.z,o.w*rr(12,34),o.mode);o.age=o.life;o.y=g;continue}
      o.y=g;o.vy*=-rr(.2,.5);o.vx=o.vx*rr(.4,.75)+rr(-.6,.6);o.vz=o.vz*rr(.4,.75)+rr(-.6,.6);if(++o.b>3)o.vy=0}}
    if(n>=SPN)break;const e=n++*ZS,k=1-o.age/o.life,s=min(o.age,o.mode==HOT?.021+.15/(abs(o.vx)+abs(o.vy)+abs(o.vz)+3):o.mode==SAND?.011:.013);
    a[e]=o.x;a[e+1]=o.y;a[e+2]=o.z;a[e+3]=o.vx*s;a[e+4]=o.vy*s;a[e+5]=o.vz*s;
    if(o.mode==HOT){const h=cl(o.heat*k**.8*(.88+.24*sin(o.age*90+o.fl*40)))*4.999,j=floor(h),q=h-j,l=RAMP[j],m=RAMP[j+1];a[e+6]=max(.55,l[0]+(m[0]-l[0])*q);a[e+7]=l[1]+(m[1]-l[1])*q;a[e+8]=l[2]+(m[2]-l[2])*q;a[e+9]=min(1,k*5);a[e+10]=o.w*(.55+.45*k);a[e+11]=1}
    else{const c=COL[o.mode],u=.7+.6*o.fl;a[e+6]=min(.49,c[0]*u);a[e+7]=c[1]*u;a[e+8]=c[2]*u;a[e+9]=min(1,k*4);a[e+10]=o.w;a[e+11]=0}}
  spM.send(n)}

/* ---------- soft particles: dust, smoke, shock rings, flashes ---------- */
const SFN=760,ZF=20;
const sfM=quads(SFN,ZF,[['iP',3],['iU',3],['iV',3],['iC',4],['iT',4],['iE',3]],mat({uMap:{value:softTex},uSun,uF0,uF1},`attribute vec3 iP,iU,iV,iE;attribute vec4 iC,iT;uniform vec3 uSun;uniform vec4 uF0,uF1;varying vec4 vC;varying vec3 vL,vF,vE;varying vec2 vUv;
float fl(vec4 f,vec3 p){vec3 d=f.xyz-p;return f.w/(.35+dot(d,d));}
void main(){vec3 p=iP+iU*position.x+iV*position.y;vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
 vUv=iT.xy+(position.xy*.5+.5)*iT.z;vC=iC;vec3 u=normalize(iU),v=normalize(iV);vL=vec3(dot(uSun,u),dot(uSun,v),dot(uSun,cross(u,v)));vF=vec3(1.,.55,.22)*(fl(uF0,p)+fl(uF1,p));
 vE=vec3(iT.w,iE.x,p.y-iE.y);vC.a*=mix(smoothstep(.45,1.7,-(viewMatrix*vec4(iP,1.)).z),1.,iE.z);
 #include <fog_vertex>
}`,`uniform sampler2D uMap;varying vec4 vC;varying vec3 vL,vF,vE;varying vec2 vUv;
void main(){vec4 t=texture2D(uMap,vUv);float a=smoothstep(vE.x,vE.x+.42,t.a)*vC.a*smoothstep(0.,.32,vE.z);if(a<.003)discard;
 vec3 n=normalize(vec3(t.rg*2.-1.,mix(1.5,.55,smoothstep(.1,.3,vC.r))));float l=dot(n,vL)*.5+.5;
 vec3 c=vC.rgb*(vec3(.42,.45,.5)*(.7+.3*t.b)+vec3(2.15,1.85,1.5)*l*l+vF);c=mix(c,vC.rgb*(.25+1.4*t.a*t.a),vE.y);
 gl_FragColor=vec4(c,1.);${OUT} gl_FragColor=vec4(gl_FragColor.rgb*a,a*mix(1.,.55,vE.y));}`),5);
const sf=Array.from({length:SFN},()=>({x:.1,y:.1,z:.1,vx:.1,vy:.1,vz:.1,s0:.1,s1:.1,age:.1,life:.1,a:.1,tile:0,r:.1,g:.1,b:.1,rot:.1,spin:.1,drag:.1,grav:.1,wind:.1,mode:0,len:.1,emis:.1,er:.1,gy:.1,near:0,real:false,d:.1,ux:.1,uy:.1,uz:.1,wx:.1,wy:.1,wz:.1,r1:.1,g1:.1,b1:.1,sw:.1}));let sfn=0,sfc=0;
const BILL=0,FLY=1,FLAT=2;       // faces the camera | faces it but points along its flight | lies in the plane (u, w)
function soft(p,vx,vy,vz,s0,s1,life,a,tl,c,pre=.012){const o=sfn<SFN?sf[sfn++]:sf[sfc++%SFN];o.x=p.x+vx*pre;o.y=p.y+vy*pre;o.z=p.z+vz*pre;o.vx=vx;o.vy=vy;o.vz=vz;o.s0=s0;o.s1=s1;o.life=life;o.a=a;o.tile=tl;
  const j=rr(.86,1.12);o.r=o.r1=c[0]*j;o.g=o.g1=c[1]*j;o.b=o.b1=c[2]*j;o.age=0;o.rot=R()*PI2;o.spin=rr(-.6,.6);o.drag=3;o.grav=0;o.wind=1;o.mode=BILL;o.len=1;o.emis=0;o.er=.5;o.gy=gy(p.x,p.z)-.02;o.near=0;o.real=false;o.sw=.35;return o}
const puffT=()=>floor(R()*PUFF),jetT=()=>[6,7,8][floor(R()*3)];
function stepSoft(dt,real,cam){const e=cam.matrixWorld.elements,a=sfM.data,cx=e[12],cy=e[13],cz=e[14],t=uT.value;let n=0;
  for(let i=0;i<sfn;i++){const o=sf[i];if(o.age<0)o.age=0;else o.age+=o.real?real:dt;if(o.age>=o.life){sf[i--]=sf[--sfn];sf[sfn]=o;continue}
    const f=exp(-o.drag*dt),k=(1-f)*o.wind;o.vx=o.vx*f+wind.x*k;o.vy=o.vy*f-o.grav*dt;o.vz=o.vz*f+wind.z*k;
    const w=o.sw*min(1,o.age*2);o.x+=(o.vx+w*sin(o.y*2.1+t*.9+o.rot))*dt;o.y+=(o.vy+w*.4*sin(o.x*1.7+t*1.3))*dt;o.z+=(o.vz+w*cos(o.y*1.8-t+o.rot))*dt;o.rot+=o.spin*dt*exp(-o.age);
    if(o.y<o.gy+.05)o.y=o.gy+.05;o.d=(cx-o.x)*e[8]+(cy-o.y)*e[9]+(cz-o.z)*e[10]}
  for(let i=1;i<sfn;i++){const o=sf[i];let j=i-1;while(j>=0&&sf[j].d<o.d){sf[j+1]=sf[j];j--}sf[j+1]=o}       // far to near; nearly sorted already, so this is cheap
  for(let i=0;i<sfn;i++){const o=sf[i],u=o.age/o.life,s=o.s0+(o.s1-o.s0)*(1-(1-u)**3),q=n++*ZF;let ux,uy,uz,wx,wy,wz;
    if(o.mode==FLAT){ux=o.ux*s;uy=o.uy*s;uz=o.uz*s;wx=o.wx*s;wy=o.wy*s;wz=o.wz*s}
    else if(o.mode==FLY){let l=1/(hypot(o.vx,o.vy,o.vz)+1e-5);const vx=o.vx*l,vy=o.vy*l,vz=o.vz*l,px=cx-o.x,py=cy-o.y,pz=cz-o.z;ux=vy*pz-vz*py;uy=vz*px-vx*pz;uz=vx*py-vy*px;l=s/(hypot(ux,uy,uz)+1e-5);
      const fc=min(1,s/(l*hypot(px,py,pz))*1.3),h=s*(1+(o.len-1)*fc);ux*=l;uy*=l;uz*=l;wx=vx*h;wy=vy*h;wz=vz*h}
    else{const c=cos(o.rot)*s,d=sin(o.rot)*s;ux=e[0]*c+e[4]*d;uy=e[1]*c+e[5]*d;uz=e[2]*c+e[6]*d;wx=e[4]*c-e[0]*d;wy=e[5]*c-e[1]*d;wz=e[6]*c-e[2]*d}
    a[q]=o.x;a[q+1]=o.y;a[q+2]=o.z;a[q+3]=ux;a[q+4]=uy;a[q+5]=uz;a[q+6]=wx;a[q+7]=wy;a[q+8]=wz;
    a[q+9]=o.r+(o.r1-o.r)*u;a[q+10]=o.g+(o.g1-o.g)*u;a[q+11]=o.b+(o.b1-o.b)*u;a[q+12]=o.a*(o.real?1-u*u:min(1,.45+o.age*14)*(1-u)**1.25);
    if(o.tile==RING){a[q+13]=.5;a[q+14]=.5;a[q+15]=.5}else{a[q+13]=(o.tile&3)*.25;a[q+14]=(o.tile>>2)*.25;a[q+15]=.25}
    a[q+16]=o.er*u;a[q+17]=o.emis;a[q+18]=o.gy;a[q+19]=o.near}
  sfM.send(n)}

/* ---------- debris: torn plates, bolts, flakes, glass. All shapes share one draw; the shader keeps only the instance's own shape ---------- */
const CHN=190,PLATE=5,BOLT=5,ROD=6,FLAKE=7,GLASS=8;
const chG=(()=>{const pos=[],pa=[],sh=[],v=(p,k,s)=>{pos.push(p[0],p[1],p[2]);pa.push(k);sh.push(s)},tri=(a,b,c,k,s)=>{v(a,k,s);v(b,k,s);v(c,k,s)};
  const plate=(s,n,th,bend,crease,jag,ring=true)=>{const ph=R()*PI2,cx=cos(ph),cy=sin(ph),c2=rr(-.12,.12),h=(x,y)=>bend*(x*cx+y*cy)**2*2+crease*max(0,x*cy-y*cx-c2),pts=[];
    for(let i=0;i<n;i++){const a=(i+rr(-.3,.3))/n*PI2,r=rr(.5-jag,.5);pts.push([cos(a)*r,sin(a)*r*.72])}
    const at=(p,f,z)=>[p[0]*f,p[1]*f,h(p[0]*f,p[1]*f)+z],o=[0,0,h(0,0)];
    for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];for(const z of[th/2,-th/2]){const k=z>0?1:.3,f=(a,b,c)=>z>0?tri(a,b,c,k,s):tri(a,c,b,k,s),m=ring?.55:1,O=[0,0,o[2]+z];
        f(O,at(p,m,z),at(q,m,z));if(ring){f(at(p,m,z),at(p,1,z),at(q,1,z));f(at(p,m,z),at(q,1,z),at(q,m,z))}}
      const a=at(p,1,th/2),b=at(q,1,th/2),c=at(p,1,-th/2),d=at(q,1,-th/2);const j=R()*.24,l=R()*.24;v(a,j,s);v(c,j,s);v(d,l,s);v(a,j,s);v(d,l,s);v(b,l,s)}};
  plate(0,8,.035,.25,.5,.2);plate(1,7,.03,-.35,.9,.25);plate(2,9,.04,.5,0,.28);plate(3,6,.03,.1,1.3,.15);plate(4,7,.12,.05,.4,.22);plate(FLAKE,5,.012,.4,.3,.25,false);plate(GLASS,4,.05,0,0,.3,false);
  const add=(g,s,k)=>{g=g.toNonIndexed();const p=g.attributes.position;for(let i=0;i<p.count;i++)v([p.getX(i),p.getY(i),p.getZ(i)],k,s)};
  add(new T.CylinderGeometry(.27,.27,.24,6).rotateZ(Math.PI/2).translate(-.38,0,0),BOLT,0);add(new T.CylinderGeometry(.13,.13,.72,6,1).rotateZ(Math.PI/2).translate(.08,0,0),BOLT,.12);
  add(new T.CylinderGeometry(.055,.055,.55,6).rotateZ(1.35).translate(-.2,.03,0),ROD,.3);add(new T.CylinderGeometry(.05,.03,.5,6).rotateZ(2.1).translate(.25,.03,.02),ROD,0);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aK',new T.Float32BufferAttribute(pa.map((k,i)=>[k,sh[i]]).flat(),2));g.computeVertexNormals();return g})();
const chI=new T.InstancedBufferAttribute(new Float32Array(CHN*4),4),chC=new T.InstancedBufferAttribute(new Float32Array(CHN*3),3);chI.setUsage(T.DynamicDrawUsage);chC.setUsage(T.DynamicDrawUsage);chG.setAttribute('iM',chI);chG.setAttribute('iC',chC);
const pick=s=>{s.vertexShader='attribute vec2 aK;attribute vec4 iM;attribute vec3 iC;varying vec4 vM;varying vec3 vK,vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nif(abs(aK.y-iM.x)>.5)transformed=vec3(0.);vM=vec4(aK.x,iM.yzw);vK=iC;vO=position*vec3(1.,1.,.0)+iC*9.;')};
const chMat=new T.MeshStandardMaterial({color:'#fff',metalness:1,roughness:1});chMat.onBeforeCompile=s=>{pick(s);s.fragmentShader='varying vec4 vM;varying vec3 vK,vO;float pk;\n'+s.fragmentShader
  .replace('#include <color_fragment>','{vec2 e=vO.xy;float h=sin(e.x*17.+sin(e.y*13.)*2.)*sin(e.y*19.+sin(e.x*11.)*2.2),g=sin(e.x*53.+sin(e.y*41.)*2.)*sin(e.y*61.+e.x*20.);pk=vM.x*(vM.z>.3?smoothstep(-.82,-.62,h+g*.22):1.);diffuseColor.rgb=mix(vec3(.2,.195,.185),vK*(1.+.22*g+.18*h),smoothstep(0.,.9,pk));}diffuseColor.rgb*=mix(1.,.45,step(.2,vM.x)*step(vM.x,.4));')
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.42,vM.z,pk);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(.9,vM.w,pk);')
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vM.y*vM.y*(1.-smoothstep(0.,.2,vM.x))*vec3(3.4,.5,.03);')};
const chM=new T.InstancedMesh(chG,chMat,CHN);chM.castShadow=chM.receiveShadow=true;chM.frustumCulled=false;chM.count=0;chM.instanceMatrix.setUsage(T.DynamicDrawUsage);chM.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});chM.customDepthMaterial.onBeforeCompile=pick;root.add(chM);
const ch=Array.from({length:CHN},()=>({p:V(),v:V(),w:V(),q:new T.Quaternion(),q2:new T.Quaternion(),s:.1,sz:.1,shape:0,heat:.1,age:.1,life:.1,rest:.1,c:PAINT[0],ro:.1,me:.1,drag:.1,hits:0}));let chn=0,chc=0;
function piece(p,v,shape,s,c,heat=0){let o;if(chn<CHN)o=ch[chn++];else{o=ch[0];for(let i=1;i<CHN;i++)if(ch[i].life-ch[i].age<o.life-o.age)o=ch[i]}       // full: reuse the one closest to its end
  o.p.copy(p).addScaledVector(v,R()*.02);o.v.copy(v);o.w.set(rr(-1,1),rr(-1,1),rr(-1,1)).multiplyScalar(shape==FLAKE?22:15);o.q.set(rr(-1,1),rr(-1,1),rr(-1,1),rr(-1,1)).normalize();o.s=s;o.sz=shape>=BOLT?1:rr(.7,1.5);o.shape=shape;o.heat=heat;o.age=0;
  o.life=shape==FLAKE?rr(2.5,5):rr(7.5,9.5);o.rest=-1;o.c=c;o.ro=shape==GLASS?.06:.62;o.me=shape==GLASS?.2:.25;o.drag=shape==FLAKE?2.8:.25;o.hits=0;return o}
function stepDebris(dt){const im=chI.array,ic=chC.array;
  for(let i=0;i<chn;i++){const o=ch[i];o.age+=dt;if(o.age>=o.life){ch[i--]=ch[--chn];ch[chn]=o;continue}
    o.heat*=exp(-2.6*dt);
    if(o.rest<0){const f=exp(-o.drag*dt);o.v.multiplyScalar(f);o.v.y-=G*dt*(o.shape==FLAKE?.55:1);if(o.shape==FLAKE)o.v.addScaledVector(wind,dt*2);o.p.addScaledVector(o.v,dt);
      const l=o.w.length();if(l>.01){q1.setFromAxisAngle(X.copy(o.w).multiplyScalar(1/l),l*dt);o.q.premultiply(q1)}
      const g=gy(o.p.x,o.p.z)+o.s*.12;if(o.p.y<g&&o.v.y<0){o.p.y=g;const hit=-o.v.y;
        if(hit>2.2&&o.s>.11&&o.hits<2)for(let j=0;j<2;j++){const d=soft(P.set(o.p.x,g+.05,o.p.z),rr(-.7,.7)+o.v.x*.15,rr(.3,.8),rr(-.7,.7)+o.v.z*.15,o.s*.5,o.s*2.1,rr(.5,.9),.34,puffT(),DUST);d.drag=3.4}
        if(o.hits==0&&hit>4&&o.heat>.2&&R()<.5)for(let j=0;j<4;j++)streak(o.p,Q.set(rr(-2,2),rr(1,3),rr(-2,2)),rr(.2,.5),.006);
        o.hits++;o.v.set(o.v.x*rr(.45,.7)+rr(-.4,.4),hit*(o.shape==FLAKE?0:rr(.18,.42)),o.v.z*rr(.45,.7)+rr(-.4,.4));o.w.multiplyScalar(.55);
        if(hit<1.3||o.shape==FLAKE||o.hits>5){o.rest=0;X.set(0,0,1).applyQuaternion(o.q);Y.set(0,X.y<0?-1:1,0);o.q2.setFromUnitVectors(X,Y).multiply(o.q)}}}
    else if(o.rest<1){o.rest=min(1,o.rest+dt*7);o.q.slerp(o.q2,min(1,dt*16));o.p.y+=(gy(o.p.x,o.p.z)+o.s*.045-o.p.y)*min(1,dt*16)}
    const e=o.life-o.age,z=min(1,e/1.1);if(o.rest>=1&&e<1.1)o.p.y-=o.s*.35*dt;
    m1.compose(o.p,o.q,X.set(o.s*z,o.s*z*(o.shape==BOLT||o.shape==ROD?1:o.sz),o.s*z));m1.toArray(chM.instanceMatrix.array,i*16);const a=i*4,b=i*3;im[a]=o.shape;im[a+1]=o.heat;im[a+2]=o.ro;im[a+3]=o.me;ic[b]=o.c[0];ic[b+1]=o.c[1];ic[b+2]=o.c[2]}
  chM.count=chn;if(chn)chM.instanceMatrix.needsUpdate=chI.needsUpdate=chC.needsUpdate=true}

/* ---------- marks: scars stuck to moving parts, stains on the ground ---------- */
const PULL='#include <project_vertex>\nvec4 pb=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.4,uPull/max(.1,-mvPosition.z))),1.);gl_Position.z=pb.z/pb.w*gl_Position.w;';       // only the depth comes nearer: the mark wraps over small bumps
const plane=()=>new T.PlaneGeometry(1,1),SCN=40,scI=new T.InstancedBufferAttribute(new Float32Array(SCN*4),4);scI.setUsage(T.DynamicDrawUsage);const scG=plane();scG.setAttribute('iS',scI);
const scMat=new T.MeshStandardMaterial({map:scarMap,transparent:true,depthWrite:false,metalness:1,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
scMat.onBeforeCompile=s=>{s.uniforms.uAux={value:scarAux};s.uniforms.uPull={value:.07};s.vertexShader='attribute vec4 iS;uniform float uPull;varying vec4 vS;varying vec3 vU,vW;\n'+s.vertexShader.replace('#include <project_vertex>',PULL+'vS=vec4((uv+iS.xy)*.5,iS.zw);vU=normalize((modelViewMatrix*instanceMatrix*vec4(1.,0.,0.,0.)).xyz);vW=normalize((modelViewMatrix*instanceMatrix*vec4(0.,1.,0.,0.)).xyz);');
  s.fragmentShader='uniform sampler2D uAux;varying vec4 vS;varying vec3 vU,vW;\n'+s.fragmentShader.replace('#include <map_fragment>','vec4 sA=texture2D(map,vS.xy),sB=texture2D(uAux,vS.xy);diffuseColor=vec4(sA.rgb,sA.a*vS.w);')
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.95,.4,sB.b);').replace('#include <metalnessmap_fragment>','float metalnessFactor=sB.b*.92;')
  .replace('#include <normal_fragment_maps>','{vec3 q=vec3(sB.rg*2.-1.,0.);q.z=sqrt(max(.05,1.-dot(q.xy,q.xy)));normal=normalize(vU*q.x+vW*q.y+normal*q.z);}')
  .replace('#include <emissivemap_fragment>','{float h=vS.z*sB.a;totalEmissiveRadiance+=vec3(5.,.75,.05)*h*h+vec3(3.,1.1,.12)*pow(h,5.);}')};
const scM=new T.InstancedMesh(scG,scMat,SCN);scM.receiveShadow=true;scM.frustumCulled=false;scM.renderOrder=2;scM.count=0;scM.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(scM);
const sc=Array.from({length:SCN},()=>({o:null,m:new T.Matrix4(),t:0,age:0,k:1}));let scc=0;
function scar(obj,p,n,k=1){if(!obj)return;const s=sc[scc++%SCN];obj.updateWorldMatrix(true,false);N.copy(n).normalize();basis(N);const a=R()*PI2,z=.5+.2*k,f=rr(.85,1.15);X.copy(A).multiplyScalar(cos(a)).addScaledVector(B,sin(a));Y.crossVectors(N,X);
  m1.makeBasis(X.multiplyScalar(z*f),Y.multiplyScalar(z/f),N).setPosition(P.copy(p).addScaledVector(N,.012));s.m.copy(obj.matrixWorld).invert().multiply(m1);s.o=obj;s.t=floor(R()*4);s.age=0;s.k=min(1,.7+.3*k)}
function placeScars(){let n=0;const a=scI.array;for(const s of sc){if(!s.o)continue;let q=s.o,ok=true;while(q){if(!q.visible){ok=false;break}if(q===S)break;q=q.parent}if(!ok||!q)continue;       // hidden or removed part: its marks go with it
    m2.multiplyMatrices(s.o.matrixWorld,s.m).toArray(scM.instanceMatrix.array,n*16);const e=n++*4;a[e]=s.t&1;a[e+1]=s.t>>1;a[e+2]=s.k*exp(-s.age*2.1)*(1-ss(1.2,1.7,s.age));a[e+3]=1}
  scM.count=n;if(n)scM.instanceMatrix.needsUpdate=scI.needsUpdate=true}
const before=S.onBeforeRender;S.onBeforeRender=function(r,s,c,t,g,o){before.call(this,r,s,c,t,g,o);placeScars();r.getDrawingBufferSize(size);uH.value=size.y};const size=new T.Vector2();       // after all world matrices are final, so marks never lag

const STN=96,stI=new T.InstancedBufferAttribute(new Float32Array(STN*4),4),stC=new T.InstancedBufferAttribute(new Float32Array(STN*3),3),stG=plane();stG.setAttribute('iS',stI);stG.setAttribute('iC',stC);
const stMat=new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
stMat.onBeforeCompile=s=>{s.uniforms.uTex={value:stainTex};s.uniforms.uPull={value:.05};s.vertexShader='attribute vec4 iS;attribute vec3 iC;uniform float uPull;varying vec4 vS;varying vec3 vK;\n'+s.vertexShader.replace('#include <project_vertex>',PULL+'vS=vec4((uv+iS.xy)*.5,iS.zw);vK=iC;');
  s.fragmentShader='uniform sampler2D uTex;varying vec4 vS;varying vec3 vK;\nfloat wet;\n'+s.fragmentShader.replace('#include <color_fragment>','{float h=texture2D(uTex,vS.xy).a;wet=smoothstep(vS.z+.1,vS.z+.45,h);diffuseColor=vec4(vK*mix(1.7,1.,wet),smoothstep(vS.z,vS.z+.12,h)*vS.w*mix(.7,.95,wet));}')};
const stM=new T.InstancedMesh(stG,stMat,STN);stM.receiveShadow=true;stM.frustumCulled=false;stM.renderOrder=1;stM.count=0;root.add(stM);
const st=Array.from({length:STN},()=>({on:false,age:.1,life:.1,t:0,c:0}));let stc=0;
function stain(x,z,s,mode){const i=stc++%STN,o=st[i],g=gy(x,z);o.on=true;o.age=0;o.life=rr(30,45);o.t=floor(R()*4);N.set(gy(x-.2,z)-gy(x+.2,z),.4,gy(x,z-.2)-gy(x,z+.2)).normalize();basis(N);const a=R()*PI2;s=max(.05,s);X.copy(A).multiplyScalar(cos(a)).addScaledVector(B,sin(a));Y.crossVectors(N,X);
  m1.makeBasis(X.multiplyScalar(s),Y.multiplyScalar(s*rr(.7,1)),N).setPosition(x+N.x*.006,g+.006,z+N.z*.006);m1.toArray(stM.instanceMatrix.array,i*16);stM.instanceMatrix.needsUpdate=true;const c=mode==OIL?[.014,.011,.008]:[.075,.006,.004];stC.setXYZ(i,c[0],c[1],c[2]);stC.needsUpdate=true;stM.count=max(stM.count,i+1)}
function stepMarks(dt){for(const s of sc)s.age+=dt;let any=false;for(let i=0;i<STN;i++){const o=st[i],e=i*4;if(!o.on)continue;any=true;o.age+=dt;if(o.age>o.life)o.on=false;stI.array[e]=o.t&1;stI.array[e+1]=o.t>>1;stI.array[e+2]=.62-.5*(1-exp(-o.age*3));stI.array[e+3]=o.on?min(1,(o.life-o.age)/5):0}
  if(any)stI.needsUpdate=true;else stM.count=0}

/* ---------- drifting motes: wrapped around the camera on the GPU ---------- */
const MB=7,moG=new T.BufferGeometry(),moN=700;moG.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:moN*3},()=>R()*MB),3));moG.setAttribute('aS',new T.Float32BufferAttribute(Array.from({length:moN},()=>R()**3*.009+.0035),1));
const moM=new T.Points(moG,mat({uCam,uT,uH,uW:{value:wind}},`attribute float aS;uniform vec3 uCam,uW;uniform float uT,uH;varying float vA;
void main(){vec3 s=position*7.3,p=position+uW*uT*.8+vec3(sin(uT*.7+s.y),sin(uT*.5+s.z)*.7-uT*.06,cos(uT*.6+s.x))*.35,c=mod(p-uCam,${MB}.)-${MB/2};p=uCam+c;vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
 float px=aS*projectionMatrix[1][1]*uH/max(.1,-mvPosition.z);gl_PointSize=clamp(px,1.6,16.);vA=min(1.,px/1.6)*(1.-smoothstep(1.6,${MB/2},length(c)))*smoothstep(.35,1.1,-mvPosition.z)*(.45+.55*sin(uT*2.+s.x*3.));
 #include <fog_vertex>
}`,`varying float vA;
void main(){float r=length(gl_PointCoord-.5)*2.,a=(1.-smoothstep(.2,1.,r))*max(0.,vA)*.7;if(a<.004)discard;gl_FragColor=vec4(1.5,1.25,.92,1.);${OUT} gl_FragColor=vec4(gl_FragColor.rgb*a,a*.8);}`));moM.frustumCulled=false;moM.renderOrder=4;moM.visible=false;root.add(moM);

/* ---------- lights ---------- */
const li=[0,1].map(i=>{const l=new T.PointLight('#ffb067',0,6,2);root.add(l);return{l,age:9,life:.07,k:0,u:i?uF1:uF0}});
function stepLights(real){for(const a of li){a.age=a.age<0?0:a.age+real;const f=max(0,1-a.age/a.life);a.l.intensity=a.k*f*f;a.u.value.set(a.l.position.x,a.l.position.y,a.l.position.z,a.l.intensity*.03)}}

/* ================= effects ================= */
function flash(p,k=1){const s=.2+.16*k,o=soft(p,0,0,0,s,s*1.25,.052+.004*min(k,2.5),1,FLASH,[13,10.5,7]);o.emis=1;o.er=.1;o.real=true;o.age=-1;o.near=1;o.wind=0;o.sw=0;
  const h=soft(p,0,0,0,s*.75,s*1.5,.062,.55,puffT(),[7,2.6,.55]);h.emis=1;h.er=.3;h.real=true;h.age=-1;h.wind=0;h.sw=0;
  const a=li[0].age>li[0].life?li[0]:li[1].age>li[1].life?li[1]:li[0].age>li[1].age?li[0]:li[1];a.l.position.copy(p);a.k=17*k**.7;a.age=-1;a.life=.07;return a}
function sparks(p,dir,k=1,spread=.6){D.copy(dir).normalize();const n=floor(12+48*k);for(let i=0;i<n;i++){const f=R()**1.8;cone(C,D,spread*(.5+R()*.7)).multiplyScalar(mix(3,17,f)*(.75+.25*k));C.y+=rr(0,1.6);streak(p,C,f>.35?rr(.14,.45):rr(.4,1.25),rr(.0035,.0075)*(f>.35?1:1.25),HOT,rr(.75,1.1))}}
function chunks(p,dir,k=1,color){D.copy(dir).normalize();const c=color===undefined?null:rgb(color),n=floor(2+6*k),col=()=>c||PAINT[floor(R()*PAINT.length)];
  for(let i=0;i<n;i++){const big=i<k*1.6,s=big?rr(.2,.3)*(.75+.25*k):rr(.05,.16);cone(C,D,.95).multiplyScalar(big?rr(1.8,4):rr(2.5,7.5));C.y+=rr(.6,2.6);const j=R();piece(p,C,big||j<.6?floor(R()*PLATE):j<.86?BOLT:ROD,big||j<.6?s:j<.86?rr(.045,.085):rr(.12,.26),col(),R()<.5?rr(.3,.95):0)}
  for(let i=0;i<9*k;i++){cone(C,D,1.1).multiplyScalar(rr(2,9));C.y+=rr(0,2);piece(p,C,FLAKE,rr(.02,.065),col())}}
function glass(p,dir,k){const g=[.3,.4,.38];for(let i=0;i<24*k;i++){cone(C,dir,1).multiplyScalar(rr(1.5,7.5));C.y+=rr(0,2);piece(p,C,GLASS,.02+.09*R()**2,g)}}
function ring(p,n,k=1){N.copy(n).normalize();basis(N);const g=N.y>.9,o=soft(P.copy(p).addScaledVector(N,g?.1:.05),N.x*.4,N.y*.4,N.z*.4,.12,g?.7+.7*k:.55+.55*k,.17+.05*k,g?.35:.6,RING,DUST,.0);o.mode=FLAT;const a=R()*PI2;C.copy(A).multiplyScalar(cos(a)).addScaledVector(B,sin(a));D.crossVectors(N,C);o.ux=C.x;o.uy=C.y;o.uz=C.z;o.wx=D.x;o.wy=D.y;o.wz=D.z;o.gy=-1e3;o.er=.45;o.sw=0;o.wind=0;o.drag=5}
function puff(p,dir,k=1,color){D.copy(dir);if(D.lengthSq()>0)D.normalize();const c=color===undefined?DUST:rgb(color),n=floor(4+5*k);for(let i=0;i<n;i++){cone(C,D,.7).multiplyScalar(rr(.6,2.6)*(.6+.4*k));const o=soft(p,C.x,C.y,C.z,rr(.08,.16)*(.6+.4*k),rr(.3,.6)*(.6+.4*k),rr(.6,1.3),.4,puffT(),c);o.drag=3.2;o.grav=-.12}}
// coming down hot: glowing air wrapped round the machine, sparks and pale vapour torn off upwards
const VAP=[.62,.6,.56];
const EV=V();
function entry(p,vel,k=1){const L=vel.length()||1;EV.copy(vel).divideScalar(L);
  for(let i=0;i<4;i++){const o=soft(P.set(p.x+EV.x*rr(.5,2.6)+rr(-1.2,1.2),p.y+EV.y*rr(.5,2.6)+rr(-1.2,1.2),p.z+EV.z*rr(.5,2.6)+rr(-1.2,1.2)),vel.x*.72,vel.y*.72,vel.z*.72,rr(.8,1.3),rr(1.8,3),rr(.12,.24),.5*k,puffT(),[8,2.5,.45]);o.emis=1;o.er=.3;o.wind=0;o.drag=.5}
  for(let i=0;i<10;i++)streak(Q.set(p.x+rr(-2,2),p.y+rr(-2,3),p.z+rr(-2,2)),C.copy(vel).multiplyScalar(rr(.1,.55)).add(D.set(rr(-5,5),rr(-3,5),rr(-5,5))),rr(.2,.6),rr(.012,.03),HOT,rr(.85,1.1));
  for(let i=0;i<2;i++){const u=R(),o=soft(P.set(p.x-vel.x*u*.016+rr(-.8,.8),p.y-vel.y*u*.016+rr(-.8,.8),p.z-vel.z*u*.016+rr(-.8,.8)),vel.x*.06,vel.y*.03,vel.z*.06,rr(1.1,1.6),rr(3,4.6),rr(.8,1.4),.45*k,puffT(),VAP);o.drag=1.5;o.er=.7}}
// the air snapping open around it
function boom(p){for(let i=0;i<34;i++){const a=(i+R())/34*PI2,v=rr(24,30),o=soft(P.set(p.x+sin(a)*1.5,p.y+rr(-.2,.2),p.z+cos(a)*1.5),sin(a)*v,rr(-.6,.6),cos(a)*v,.6,rr(1.6,2.2),rr(.5,.8),.5,puffT(),VAP);o.drag=3.4;o.er=.6;o.grav=0}}
// loose sand blown flat before it even touches down
function downwash(p){for(let i=0;i<4;i++){const a=R()*PI2,v=rr(9,17),o=soft(P.set(p.x+sin(a)*2,p.y+.1,p.z+cos(a)*2),sin(a)*v,rr(.2,1.2),cos(a)*v,.4,rr(1.2,2),rr(.7,1.2),.42,puffT(),DUST);o.drag=2.6;o.er=.7}}
// what stays in the air over sand once the wall has gone past
const PALE=rgb('#d3bc98');
function wall(p){for(let i=0;i<64;i++){const a=(i+R())/64*PI2,v=rr(9,20),o=soft(P.set(p.x+sin(a)*1.4,p.y+rr(.2,1),p.z+cos(a)*1.4),sin(a)*v,rr(.8,5),cos(a)*v,rr(.8,1.2),rr(2.4,4.2),rr(1.6,3),rr(.55,.8),puffT(),i%3?PALE:DUST);o.drag=2.3;o.grav=.12;o.er=.75}}
function haze(p){for(let i=0;i<30;i++){const a=R()*PI2,r=rr(1.5,8),o=soft(P.set(p.x+sin(a)*r,p.y+rr(.3,1.2),p.z+cos(a)*r),sin(a)*rr(.3,1.6),rr(.1,.5),cos(a)*rr(.3,1.6),rr(1,1.6),rr(2.6,3.8),rr(3,5.5),rr(.2,.32),puffT(),i%4?DUST:DIRT);o.drag=.7;o.er=.75;o.grav=.02}}
// tonnes of machine hitting the dirt: a low wall of dust racing outwards, a column in the middle, grit thrown high
function slam(p,k=1){dust(p,k);for(let i=0;i<54;i++){const a=(i+R())/54*PI2,v=rr(7,15),o=soft(P.set(p.x+sin(a)*.8,p.y+rr(0,.4),p.z+cos(a)*.8),sin(a)*v,rr(.4,2.6),cos(a)*v,rr(.4,.7),rr(1.5,2.7),rr(1.3,2.8),rr(.5,.75),puffT(),i%3?DUST:DIRT);o.drag=2.5;o.grav=.15;o.er=.8}
  for(let i=0;i<20;i++){const a=R()*PI2,v=rr(.5,3),o=soft(P.set(p.x+rr(-1,1),p.y+.3,p.z+rr(-1,1)),sin(a)*v,rr(2,7),cos(a)*v,rr(.4,.7),rr(1.2,2.1),rr(1,2),.55,puffT(),DUST);o.drag=2;o.grav=.8;o.er=.7}
  for(let i=0;i<130;i++){cone(C,Y.set(0,.9,0),1).multiplyScalar(rr(4,14));streak(p,C,rr(.6,1.5),rr(.006,.018),SAND)}}
// dust shaken off the plates: a sheet of combed jets thrown out along the surface, then a thin cloud that sinks and drifts
function shake(p,n,k,m=1){basis(n);const c=floor((13+11*k)*m),h=floor((6+6*k)*m),a0=R()*PI2;
  for(let i=0;i<c;i++){const a=a0+(i+rr(-.4,.4))/c*PI2,v=rr(3.5,8.5)*(.65+.35*k),f=rr(.08,.4);C.copy(A).multiplyScalar(cos(a)*v).addScaledVector(B,sin(a)*v).addScaledVector(n,v*f);P.copy(p).addScaledVector(C,.012);
    const o=soft(P,C.x,C.y,C.z,rr(.09,.16)*(.7+.3*k),rr(.2,.36)*(.7+.3*k),rr(.35,.95),rr(.3,.6),R()<.55?jetT():puffT(),DUST);o.mode=FLY;o.len=rr(1.2,2.1);o.drag=6.5;o.grav=1.2;o.er=.8;o.wind=.4}
  for(let i=0;i<h;i++){const a=R()*PI2,v=rr(.5,2.2);C.copy(A).multiplyScalar(cos(a)*v).addScaledVector(B,sin(a)*v).addScaledVector(n,rr(.2,.9));const o=soft(p,C.x,C.y,C.z,rr(.1,.2),rr(.42,.8)*(.7+.3*k),rr(1,2.5),.48,puffT(),DUST);o.drag=2.6;o.grav=.25;o.er=.75}
  for(let i=0;i<2+3*k*m;i++){const a=R()*PI2,v=rr(1.5,4.5);C.copy(A).multiplyScalar(cos(a)*v).addScaledVector(B,sin(a)*v).addScaledVector(n,rr(.4,2));const o=soft(p,C.x,C.y,C.z,.1,rr(.35,.6)*(.7+.3*k),rr(.35,.7),.8,GRIT[0],DIRT);o.drag=2.2;o.grav=6;o.er=.5;o.wind=.2}
  for(let i=0;i<26*k*m;i++){cone(C,n,1.4).multiplyScalar(rr(1.5,7));streak(p,C,rr(.35,1),rr(.003,.009),SAND)}}
// kind: body | head | arm | block. dir (optional) = way the fist was travelling, used for the glancing shower
function impact(p,n,k=1,kind='body',dir){const nn=IN.copy(n).normalize(),q=IP.copy(p).addScaledVector(nn,.07),blk=kind=='block',arm=kind=='arm';flash(q,k*(blk?1.15:arm?.75:1)).l.position.addScaledVector(nn,.45);basis(nn);
  const a0=R()*PI2;let ta=-1;if(arm){if(dir){C.copy(dir).addScaledVector(nn,-dir.dot(nn));if(C.lengthSq()>.01)ta=Math.atan2(C.dot(B),C.dot(A))}if(ta==-1)ta=(R()<.5?0:Math.PI)+rr(-.35,.35)}
  const cnt=floor((blk?95:arm?58:kind=='head'?66:74)*k+(blk?26:18));
  for(let i=0;i<cnt;i++){const f=R()**1.6,jet=R()<.6;let a=jet?a0+floor(R()*5)*1.33+rr(-.16,.16):R()*PI2,m=jet?rr(.08,.4):rr(.1,1.1);if(arm){a=ta+(R()+R()-1)*.42;m=rr(.04,.4)}else if(blk)m=rr(.02,.3);
    const v=mix(3.5,blk?21:18,f)*(.72+.28*k);C.copy(A).multiplyScalar(cos(a)*v).addScaledVector(B,sin(a)*v).addScaledVector(nn,v*m);C.y+=rr(0,1.5);const slow=f<.38;streak(q,C,slow?rr(.5,1.4):rr(.13,.42),slow?rr(.005,.0095):rr(.0035,.007),HOT,blk?rr(.55,.98):rr(.72,1.08))}
  if(!blk){shake(q,nn,k,arm?.45:1);chunks(q,X.copy(nn).multiplyScalar(.8).addScaledVector(B,.35),arm?k*.4:k*.9);if(kind=='head')glass(q,nn,k)}else shake(q,nn,k*.7,.3);
  if(k>.75||blk)ring(q,nn,k*(arm?.6:blk?.8:1));
  if(k>1.6)for(let i=0;i<5*k;i++){cone(C,nn,1.2).multiplyScalar(rr(1,4));const o=soft(q,C.x,C.y,C.z,.1,rr(.2,.38),rr(.07,.14),.9,puffT(),[8,2.4,.4]);o.emis=1;o.er=.8;o.wind=0;const s=soft(q,C.x*.5,C.y*.5+.4,C.z*.5,.12,rr(.5,.85),rr(.8,1.6),.3,puffT(),GREY);s.grav=-.5;s.drag=2.4}}
const IN=V(),IP=V();
function dust(p,k=1){const g=gy(p.x,p.z),n=floor(11+13*k);IP.set(p.x,g+.08,p.z);const a0=R()*PI2;
  for(let i=0;i<n;i++){const a=a0+(i+rr(-.45,.45))/n*PI2,v=rr(2.2,4.6)*(.6+.4*k),r=rr(.25,.5);P.set(p.x+cos(a)*r,g+.1,p.z+sin(a)*r);const j=i%3==0,o=soft(P,cos(a)*v,rr(.25,1.1)*(.7+.3*k),sin(a)*v,rr(.14,.28)*(.6+.4*k),rr(.5,.95)*(.55+.45*k),rr(1.2,2.4)*(.8+.2*k),j?.55:.5,j?jetT():puffT(),DUST);
    o.drag=rr(2.4,3.8);o.grav=.15;o.er=.72;if(j){o.mode=FLY;o.len=1.5;o.life*=.6}}
  for(let i=0;i<3+4*k;i++){const a=R()*PI2,v=rr(1,2.8);const o=soft(IP,cos(a)*v,rr(1.8,3.6)*(.6+.4*k),sin(a)*v,.12,rr(.4,.8)*(.6+.4*k),rr(.4,.8),.8,GRIT[0],DIRT);o.drag=1.2;o.grav=8;o.wind=.2}
  for(let i=0;i<34*k;i++){const a=R()*PI2,v=rr(1,4.5);streak(IP,C.set(cos(a)*v,rr(1,4.2)*(.6+.4*k),sin(a)*v),rr(.4,1),rr(.004,.013),SAND)}
  ring(IP,Y.set(0,1,0),k)}
function burst(p,k=1){IP.copy(p);flash(IP,k*1.8);for(let i=0;i<290*k;i++){const f=R()**1.7;cone(C,Y.set(0,.55,0),1).multiplyScalar(mix(3,19,f));streak(IP,C,f>.3?rr(.2,.6):rr(.7,1.7),rr(.0045,.01),HOT,rr(.8,1.12))}
  for(let i=0;i<3;i++)chunks(IP,Y.set(rr(-.8,.8),1,rr(-.8,.8)),k*.95);
  for(let i=0;i<18*k;i++){cone(C,Y.set(0,.4,0),1).multiplyScalar(rr(3,9));const o=soft(IP,C.x,C.y,C.z,.16,rr(.4,.75),rr(.1,.22),.95,puffT(),[9,2.7,.45]);o.emis=1;o.er=.75;o.wind=0;o.drag=5}
  for(let i=0;i<22*k;i++){cone(C,Y.set(0,.3,0),1).multiplyScalar(rr(5,13));const o=soft(IP,C.x,C.y,C.z,rr(.16,.28),rr(.45,.85),rr(.4,.95),.55,jetT(),DUST);o.mode=FLY;o.len=2;o.drag=5.5;o.er=.8}
  for(let i=0;i<22*k;i++){cone(C,Y.set(0,.5,0),1).multiplyScalar(rr(1,4.5));const o=soft(IP,C.x,C.y,C.z,.25,rr(.75,1.5),rr(1.3,3),.42,puffT(),R()<.5?GREY:DUST);o.drag=2.3;o.grav=-.45;o.er=.7}
  for(let i=0;i<4;i++){const a=R()*PI2;const o=soft(IP,cos(a)*3,rr(1,3),sin(a)*3,.15,rr(.6,.95),rr(.4,.8),.8,GRIT[0],DIRT);o.grav=6;o.drag=1.6}}
// fluids come as a short pumping jet
const jets=Array.from({length:8},()=>({on:false,p:V(),d:V(),k:1,t:0,len:1,acc:0,mode:OIL}));let jc=0;
function jet(p,dir,k,mode,len){const j=jets[jc++%jets.length];j.on=true;j.p.copy(p);j.d.copy(dir).normalize();j.k=k;j.t=0;j.len=len;j.acc=0;j.mode=mode}
function oil(p,dir,k=1){jet(p,dir,k,OIL,.5+.25*k)}
function blood(p,dir,k=1){jet(p,dir,k,BLOOD,.22+.1*k);D.copy(dir).normalize();
  for(let i=0;i<7+5*k;i++){cone(C,D,.8).multiplyScalar(rr(.6,2.8));const o=soft(p,C.x,C.y,C.z,.07,rr(.22,.42)*(.7+.3*k),rr(.45,1),.5,puffT(),[.04,.003,.0025]);o.drag=3;o.grav=.6;o.er=.75}
  for(let i=0;i<5+3*k;i++){cone(C,D,.7).multiplyScalar(rr(2,5.5));const o=soft(p,C.x,C.y,C.z,.05,rr(.2,.36),rr(.22,.45),.95,GRIT[1],[.035,.0025,.002]);o.mode=FLY;o.len=1.7;o.drag=2;o.grav=6;o.wind=0}
  for(let i=0;i<26*k;i++){cone(C,D,1).multiplyScalar(rr(1,6));streak(p,C,rr(.8,1.6),.0018+.006*R()**2,BLOOD)}}
function stepJets(dt){for(const j of jets){if(!j.on)continue;j.t+=dt;if(j.t>j.len){j.on=false;continue}const f=1-j.t/j.len,pump=(.55+.45*cos(j.t*38))*f;j.acc+=dt*(j.mode==OIL?430:190)*j.k*(.3+pump);
    while(j.acc>1){j.acc--;cone(C,j.d,j.mode==OIL?.13:.45).multiplyScalar((j.mode==OIL?rr(3,5.4):rr(1.5,4.2))*(.45+.55*pump+.1*j.k));streak(j.p,C,2,j.mode==OIL?.0025+.009*R()**2:.002+.006*R()**2,j.mode);
      if(R()<.14){const o=soft(j.p,C.x,C.y,C.z,.05,rr(.14,.28),rr(.3,.5),.9,GRIT[1],j.mode==OIL?[.012,.009,.006]:[.035,.0025,.002]);o.mode=FLY;o.len=1.8;o.drag=.8;o.grav=8;o.wind=0}}}}
const smokers=new Map();
function smoke(id,get,rate=1){if(!get){smokers.delete(id);return}const s=smokers.get(id);if(s){s.get=get;s.rate=rate}else smokers.set(id,{get,rate,acc:0,sp:rr(.4,1.5)})}
function stepSmoke(dt){for(const s of smokers.values()){const p=typeof s.get=='function'?s.get():s.get;if(!p)continue;IP.copy(p);s.acc+=dt*17*s.rate**.6;const z=.7+.3*s.rate;
    while(s.acc>1){s.acc--;P.set(IP.x+rr(-.05,.05),IP.y,IP.z+rr(-.05,.05));const o=soft(P,rr(-.25,.25),rr(1,1.9)*z,rr(-.25,.25),rr(.1,.16)*z,rr(.55,1)*z,rr(1.8,3.2),.88,puffT(),SOOT,R()*.03);o.r1=GREY[0];o.g1=GREY[1];o.b1=GREY[2];o.drag=.75;o.grav=-.25;o.er=.38;o.spin=rr(-1.2,1.2);o.sw=.5}
    if((s.sp-=dt*s.rate)<0){s.sp=rr(.5,2.2);const n=floor(rr(3,11));D.set(rr(-1,1),rr(.2,1.2),rr(-1,1)).normalize();for(let i=0;i<n;i++){cone(C,D,.6).multiplyScalar(rr(1.2,4.5));streak(IP,C,rr(.3,.95),rr(.003,.0065),HOT,rr(.75,1))}}}}
const ambient=c=>{moM.visible=!!c;if(c)uCam.value.copy(c)};
let last=now(),cpu=0;
function update(dt,camera){const t0=performance.now(),t=now(),real=max(dt,min(.05,(t-last)/1000));last=t;dt=min(dt,.05);uT.value=(uT.value+dt)%3600;camera.updateWorldMatrix(true,false);       // flashes run on the real clock, so hit-stop can't freeze a white frame
  stepSmoke(dt);stepJets(dt);stepDebris(dt);stepStreaks(dt);stepSoft(dt,real,camera);stepLights(real);stepMarks(dt);cpu=performance.now()-t0}
function clearScars(){for(const s of sc)s.o=null}
function reset(){spn=sfn=chn=0;spM.send(0);sfM.send(0);chM.count=stM.count=0;smokers.clear();for(const j of jets)j.on=false;for(const s of st)s.on=false;stI.array.fill(0);for(const a of li){a.age=9;a.k=0;a.l.intensity=0}clearScars()}
// Draws one hidden frame with every effect in it so shaders and textures are ready. Call before the first visible render.
function warm(renderer,camera){const was=moM.visible;camera.updateWorldMatrix(true,false);camera.getWorldDirection(D);Q.copy(camera.position).addScaledVector(D,4);const p=Q.clone(),n=D.clone().negate();impact(p,n,2.2,'head');oil(p,n,1);stain(p.x,p.z,.3,OIL);scar(S,p,n,1);ambient(p);update(.016,camera);update(.016,camera);renderer.render(S,camera);reset();moM.visible=was}
const stats=()=>({sparks:spn,soft:sfn,debris:chn,scars:sc.filter(s=>s.o).length,stains:st.filter(s=>s.on).length,smokers:smokers.size,cpuMs:+cpu.toFixed(3),drawCalls:(spn>0)+(sfn>0)+(chn>0)*2+(scM.count>0)+(stM.count>0)+moM.visible});
return{impact,sparks,chunks,dust,slam,entry,boom,downwash,haze,wall,puff,ring,flash,smoke,oil,scar,clearScars,blood,burst,ambient,update,reset,stats,warm,group:root}};
