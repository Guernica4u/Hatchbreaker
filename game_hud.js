// Cockpit feed for the FM-07: boot sequence, combat overlay, lens damage. One global: makeHUD(root).
// Layers, back to front: glass (camera housing, dust, vignette), cracks, live canvas. Only the live canvas redraws each frame.
// opts.now (seconds) replaces the clock for stepping in tests.
const makeHUD=(root,opts={})=>{
const INK='#f3e6cf',AMB='#ffb066',RUST='#e0662f',BLK='#0a0806',HOT='#fff3dd';
const FONT='"Bahnschrift","Bahnschrift Condensed","DIN Condensed","Roboto Condensed","Arial Narrow","Segoe UI",sans-serif';
const RM=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,FL=RM?.3:1,SH=RM?.2:1;
const now=opts.now||(()=>performance.now()/1000);
const PI=Math.PI,abs=Math.abs,min=Math.min,max=Math.max,sin=Math.sin,cos=Math.cos,rnd=(a=1,b=0)=>b+Math.random()*(a-b);
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,P=(t,a,b)=>clamp((t-a)/(b-a));
const out=t=>1-(1-t)**3,io=t=>t<.5?4*t*t*t:1-(2-2*t)**3/2,back=t=>1+2.7*(t-1)**3+1.7*(t-1)**2;
const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=max(1,w|0);c.height=max(1,h|0);return c};

// ---------- layers
const style=document.createElement('style');style.id='hud-style';
style.textContent='.hud-layer{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;display:block}.hud-glass,.hud-cracks{transition:opacity .35s linear}';
root.appendChild(style);
const layer=n=>{const c=canvas(1,1);c.className='hud-layer hud-'+n;root.appendChild(c);return c};
const cGlass=layer('glass'),cCrack=layer('cracks'),cLive=layer('live'),gLive=cLive.getContext('2d'),gk=cCrack.getContext('2d');
let g=gLive,W=1,H=1,D=1,u=1,grainPat=null,scanPat=null,blades=null,source=null;

// ---------- small textures shared by everything
const grain=(()=>{const c=canvas(256,256),x=c.getContext('2d'),d=x.createImageData(256,256),r=seeded(7);
  for(let i=0;i<d.data.length;i+=4){const v=r()*255;d.data[i]=v;d.data[i+1]=v*.95;d.data[i+2]=v*.86;d.data[i+3]=r()*255}x.putImageData(d,0,0);return c})();
// layered noise for steel, and a rust copy that only shows where the noise is high
const [steel,rustT]=(()=>{const n=512,r=seeded(21),v=new Float32Array(n*n);let amp=1;
  for(let c=16;c<=256;c*=2){const t=new Float32Array(c*c).map(r),k=c/n;for(let y=0;y<n;y++){const fy=y*k,y0=fy|0,ty=fy-y0,a=y0*c,b=(y0+1)%c*c;for(let x=0;x<n;x++){const fx=x*k,x0=fx|0,tx=fx-x0,x1=(x0+1)%c;v[y*n+x]+=amp*lerp(lerp(t[a+x0],t[a+x1],tx),lerp(t[b+x0],t[b+x1],tx),ty)}}amp*=.74}
  const mk=f=>{const c=canvas(n,n),x=c.getContext('2d'),d=x.createImageData(n,n);for(let i=0;i<v.length;i++)f(d.data,i*4,clamp((v[i]/2.99-.5)*2+.5));x.putImageData(d,0,0);return c};
  return[mk((d,i,q)=>{d[i]=d[i+1]=d[i+2]=q*255;d[i+3]=255}),mk((d,i,q)=>{const a=P(q,.6,.86);d[i]=98-q*36;d[i+1]=60-q*24;d[i+2]=34;d[i+3]=a*170})]})();
const scan=(()=>{const c=canvas(4,4),x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,4,1.6);return c})();
const radial=(stops,s=256)=>{const c=canvas(s,s),x=c.getContext('2d'),q=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);stops.forEach(([o,k])=>q.addColorStop(o,k));x.fillStyle=q;x.fillRect(0,0,s,s);return c};
const linear=(stops,w=256,h=1)=>{const c=canvas(w,h),x=c.getContext('2d'),q=x.createLinearGradient(0,0,w>h?w:0,w>h?0:h);stops.forEach(([o,k])=>q.addColorStop(o,k));x.fillStyle=q;x.fillRect(0,0,w,h);return c};
const GLOW=radial([[0,'rgba(255,214,160,1)'],[.12,'rgba(255,176,102,.62)'],[.4,'rgba(224,102,47,.17)'],[1,'rgba(224,102,47,0)']]);
const BLOOM=radial([[0,'rgba(255,248,234,1)'],[.5,'rgba(255,238,212,.94)'],[1,'rgba(255,205,150,.75)']]);
const PUFF=radial([[0,'rgba(236,228,214,.9)'],[.5,'rgba(226,216,200,.4)'],[1,'rgba(226,216,200,0)']],64);
const FOCUS=radial([[0,'rgba(6,5,4,0)'],[.35,'rgba(6,5,4,.28)'],[.72,'rgba(6,5,4,.9)'],[1,'rgba(6,5,4,1)']]);
const EDGE=linear([[0,'rgba(236,92,34,.95)'],[.12,'rgba(224,88,34,.6)'],[.45,'rgba(190,60,22,.16)'],[1,'rgba(160,40,14,0)']]);
const EDGEV=linear([[0,'rgba(236,92,34,.8)'],[.3,'rgba(200,70,26,.25)'],[1,'rgba(160,40,14,0)']],1,128);

// ---------- drawing helpers
const poly=(x,p)=>{x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.closePath()};
const fillP=(p,c,a=1)=>{g.globalAlpha=a;g.fillStyle=c;poly(g,p);g.fill()};
const line=(x0,y0,x1,y1,c,w=1,a=1)=>{g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()};
const rect=(x,y,w,h,c,a=1)=>{g.globalAlpha=a;g.fillStyle=c;g.fillRect(x,y,w,h)};
// text with a hard dark offset copy so it reads over bright sand; never under 12 px
const text=(s,x,y,size,c=INK,a=1,al='left',wt=600,tr=.04,shade=.6)=>{if(a<=.01)return;size=max(12,size);
  g.font=`condensed ${wt} ${size.toFixed(1)}px ${FONT}`;g.letterSpacing=(size*tr).toFixed(1)+'px';g.textAlign=al;g.textBaseline='alphabetic';
  if(shade){g.globalAlpha=a*shade;g.fillStyle=BLK;const o=max(1,size*.05);g.fillText(s,x+o,y+o)}g.globalAlpha=a;g.fillStyle=c;g.fillText(s,x,y)};
const slant=(x,y,w,h,k)=>[x+k,y,x+w+k,y,x+w,y+h,x,y+h];
const noise=(x,y,w,h,a,scale=1.6)=>{if(a<=.005||!grainPat)return;g.save();g.globalAlpha=a;const ox=rnd(256),oy=rnd(256);g.translate(x-ox*scale,y-oy*scale);g.scale(scale,scale);g.fillStyle=grainPat;g.fillRect(ox,oy,w/scale,h/scale);g.restore()};
const scans=a=>{if(a<=.01)return;g.globalAlpha=a;g.fillStyle=scanPat;g.fillRect(0,0,W,H)};
// shifts slices of the picture sideways. Slices of the 3D view too when the game handed its canvas over with setSource
// A torn frame is drawn off screen first (g points at gOff), then laid down in shifted strips. Reading the live canvas back would stall.
const gOff=canvas(1,1).getContext('2d'),gSrc=canvas(1,1).getContext('2d'),gTilt=canvas(1,1).getContext('2d');let cuts=null;
const tear=(amt,n)=>{if(cuts)for(let i=0;i<n;i++){const y=rnd(H),h=min(rnd(H*.09,H*.008),H-y);if(h>1)cuts.push([y,h,rnd(1,-1)*amt*W*.07,rnd()<.45?amt:0])}};
const beginTear=()=>{const c=gOff.canvas;if(c.width!==cLive.width||c.height!==cLive.height){c.width=cLive.width;c.height=cLive.height}g=gOff;cuts=[]};
const endTear=()=>{const w=cLive.width,q=cuts,o=gOff.canvas;cuts=null;g=gLive;g.setTransform(D,0,0,D,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);g.drawImage(o,0,0,W,H);
  const src=q.length&&source&&source.width?gSrc.canvas:null;if(src){const a=min(960,W)|0,b=a*H/W|0;if(src.width!==a||src.height!==b){src.width=a;src.height=b}gSrc.drawImage(source,0,0,a,b);gSrc.fillStyle='rgba(10,8,6,.2)';gSrc.fillRect(0,0,a,b)}
  for(const[y,h,dx,l]of q){g.globalAlpha=1;for(const x of src?[dx,dx>0?dx-W:dx+W]:[dx]){if(src)g.drawImage(src,0,y*src.height/H,src.width,h*src.height/H,x,y,W,h);g.drawImage(o,0,y*D,w,h*D,x,y,W,h)}if(l)rect(0,y,W,max(1,1.4*u),l>.5?RUST:INK,.35*min(1,l))}};

// ---------- static glass: inside edge of the armoured camera housing, corner shade, dust and fine scratches
const drawGlass=()=>{const c=cGlass,x=c.getContext('2d'),r=seeded(3);c.width=W*D;c.height=H*D;x.scale(D,D);
  let q=x.createRadialGradient(W/2,H*.48,min(W,H)*.42,W/2,H*.5,Math.hypot(W,H)*.56);q.addColorStop(0,'rgba(14,9,5,0)');q.addColorStop(1,'rgba(14,9,5,.44)');x.fillStyle=q;x.fillRect(0,0,W,H);
  q=x.createLinearGradient(0,0,0,H*.15);q.addColorStop(0,'rgba(12,8,5,.36)');q.addColorStop(1,'rgba(12,8,5,0)');x.fillStyle=q;x.fillRect(0,0,W,H*.15);
  q=x.createLinearGradient(0,H,0,H*.82);q.addColorStop(0,'rgba(12,8,5,.36)');q.addColorStop(1,'rgba(12,8,5,0)');x.fillStyle=q;x.fillRect(0,H*.82,W,H*.18);
  for(let i=0;i<90;i++){const e=r(),px=e<.5?r()*W*.22+(r()<.5?0:W*.78):r()*W,py=e<.5?r()*H:(r()<.5?r()*H*.16:H-r()*H*.16),s=(r()*2.2+.5)*u;x.fillStyle=`rgba(${r()<.6?'240,220,186':'30,20,12'},${.05+r()*.13})`;x.fillRect(px,py,s,s*(.5+r()))}
  for(let i=0;i<16;i++){const px=r()<.5?r()*W*.2:W-r()*W*.2,py=r()*H,a=r()*.8-.2,l=(14+r()*70)*u;x.strokeStyle=`rgba(255,240,214,${.04+r()*.09})`;x.lineWidth=.7;x.beginPath();x.moveTo(px,py);x.lineTo(px+cos(a)*l,py+sin(a)*l);x.stroke()}
  // housing rim
  const e=7*u,k=44*u,ring=(e,k)=>[k,e,W-k,e,W-e,k,W-e,H-k,W-k,H-e,k,H-e,e,H-k,e,k];
  const rim=(p,f)=>{x.beginPath();x.rect(0,0,W,H);x.moveTo(p[0],p[1]);for(let i=p.length-2;i>=0;i-=2)x.lineTo(p[i],p[i+1]);x.closePath();x.fillStyle=f;x.fill('evenodd')};
  rim(ring(e+5*u,k+5*u),'rgba(8,6,4,.42)');q=x.createLinearGradient(0,0,0,H);q.addColorStop(0,'#1c1814');q.addColorStop(.5,'#2a241d');q.addColorStop(1,'#15110d');rim(ring(e,k),q);
  x.strokeStyle='rgba(255,226,184,.2)';x.lineWidth=max(1,1.1*u);poly(x,ring(e,k));x.stroke();
  x.strokeStyle='rgba(255,236,206,.42)';for(let i=0;i<34;i++){const top=r()<.5,px=k+r()*(W-2*k),l=(3+r()*26)*u;x.globalAlpha=r();x.beginPath();x.moveTo(px,top?e:H-e);x.lineTo(px+l,top?e:H-e);x.stroke()}x.globalAlpha=1};

// ---------- shutters: two plates per side, the inner one slides behind the outer one
const SEAM=[[0,.052],[.235,.052],[.29,-.036],[.71,-.036],[.765,.052],[1,.052]]; // x of W, offset of H from the middle
const seamPts=()=>SEAM.map(([x,y])=>[x*W,H*(.5+y)]);
const plateTex=(w,h,path,r,o)=>{ // one worn armour plate, drawn in screen units
  const s=min(D,1920/W),c=canvas(w*s,h*s),x=c.getContext('2d');x.scale(s,s);x.save();poly(x,path);x.clip();
  let q=x.createLinearGradient(0,o.y0,0,o.y1);q.addColorStop(0,o.top?'#1d1a16':'#4a4238');q.addColorStop(.5,'#38322a');q.addColorStop(1,o.top?'#4a4238':'#1d1a16');x.fillStyle=q;x.fillRect(0,0,w,h);
  const tile=(t,a,sx,sy)=>{x.save();x.globalAlpha=a;x.scale(sx,sy);x.fillStyle=x.createPattern(t,'repeat');x.fillRect(0,0,w/sx,h/sy);x.restore()};x.globalCompositeOperation='overlay';tile(steel,.36,u*1.5,u*1.5);tile(steel,.4,u*7,u*.45);x.globalCompositeOperation='source-over';tile(rustT,.7,u*1.1,u*.9);x.globalCompositeOperation='overlay';
  x.globalAlpha=.3;x.fillStyle=x.createPattern(grain,'repeat');x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over';x.globalAlpha=1;
  const U=u*1.05;
  // brushed wear
  for(let i=0;i<240;i++){const px=r()*w,py=r()*h,l=(10+r()*120)*U;x.strokeStyle=r()<.55?`rgba(226,202,166,${r()*.09})`:`rgba(0,0,0,${r()*.22})`;x.lineWidth=.5+r()*1.2;x.beginPath();x.moveTo(px,py);x.lineTo(px+l,py+(r()-.5)*6*U);x.stroke()}
  // raised stiffener ribs and panel breaks
  const bev=(px,py,pw,ph,k)=>{x.fillStyle='rgba(0,0,0,.5)';poly(x,[px+k,py+4*U,px+pw-k,py+4*U,px+pw+4*U,py+ph*.5+7*U,px+pw-k+3*U,py+ph+8*U,px+k,py+ph+8*U,px,py+ph*.5+7*U]);x.fill();const b=x.createLinearGradient(0,py,0,py+ph);b.addColorStop(0,'#5d5345');b.addColorStop(.14,'#463e33');b.addColorStop(.8,'#332d25');b.addColorStop(1,'#1a1612');x.fillStyle=b;poly(x,[px+k,py,px+pw-k,py,px+pw,py+ph*.5,px+pw-k,py+ph,px+k,py+ph,px,py+ph*.5]);x.fill();x.strokeStyle='rgba(255,226,184,.2)';x.lineWidth=1;x.beginPath();x.moveTo(px+k,py+.5);x.lineTo(px+pw-k,py+.5);x.stroke();
    for(const[a,z,f]of[[px,1,'rgba(0,0,0,.3)'],[px+pw,-1,'rgba(0,0,0,.42)']]){x.fillStyle=f;poly(x,[a,py+ph*.5,a+z*k,py,a+z*k*1.5,py+ph*.2,a+z*k*1.5,py+ph*.8,a+z*k,py+ph]);x.fill()}x.fillStyle='rgba(255,232,196,.09)';x.fillRect(px+k*1.5,py+ph*.2,pw-k*3,1.4*U);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(px+k*1.5,py+ph*.8,pw-k*3,1.6*U);
    x.save();x.globalCompositeOperation='overlay';x.globalAlpha=.42;x.beginPath();x.rect(px,py,pw,ph);x.clip();x.translate(px,py);x.scale(U*3,U*.5);x.fillStyle=x.createPattern(steel,'repeat');x.fillRect(0,0,pw,ph*3);x.restore();
    for(let i=0;i<pw/(16*U);i++){const q=px+k+r()*(pw-2*k),z=(2+r()*r()*18)*U;x.fillStyle=r()<.6?`rgba(206,186,152,${.15+r()*.4})`:'rgba(12,9,7,.5)';x.fillRect(q,py+r()*3*U,z,(1+r()*2)*U)}};
  const bolt=(px,py,s)=>{x.fillStyle='rgba(0,0,0,.6)';hex(px+s*.18,py+s*.26,s*1.12);x.fill();const b=x.createLinearGradient(0,py-s,0,py+s);b.addColorStop(0,'#7d705d');b.addColorStop(.5,'#4b4236');b.addColorStop(1,'#241f19');x.fillStyle=b;hex(px,py,s);x.fill();x.fillStyle='rgba(0,0,0,.45)';hex(px,py,s*.42);x.fill();
    const dl=(20+r()*70)*U,dg=x.createLinearGradient(0,py+s,0,py+s+dl);dg.addColorStop(0,'rgba(92,44,18,.4)');dg.addColorStop(1,'rgba(60,30,14,0)');x.fillStyle=dg;x.fillRect(px-s*.6,py+s*.8,s*(.6+r()*.7),dl)};
  const hex=(px,py,s)=>{x.beginPath();for(let i=0;i<6;i++)x.lineTo(px+cos(i*PI/3)*s,py+sin(i*PI/3)*s);x.closePath()};
  const groove=(x0,y0,x1,y1)=>{x.lineWidth=2.6*U;x.strokeStyle='rgba(0,0,0,.72)';x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);x.stroke();x.lineWidth=1;x.strokeStyle='rgba(255,226,184,.15)';x.beginPath();x.moveTo(x0+2*U,y0+2*U);x.lineTo(x1+2*U,y1+2*U);x.stroke()};
  o.ribs.forEach(([a,b,c2,d])=>bev(a*w,b*H-o.off,c2*w,d*H,d*H*.4));o.grooves.forEach(([a,b,c2,d])=>groove(a*w,b*H-o.off,c2*w,d*H-o.off));
  // painted band beside the working edge, worn through
  const ed=o.edge,sg=o.top?-1:1,off=(d)=>ed.map(([a,b])=>[a,b+sg*d]);
  const band=(d0,d1,f,a)=>{const A=off(d0),B=off(d1).reverse();x.globalAlpha=a;x.fillStyle=f;poly(x,[...A.flat(),...B.flat()]);x.fill();x.globalAlpha=1};
  if(o.paint){band(17*U,33*U,'#a34a22',.85);x.save();const A=off(17*U),B=off(33*U).reverse();poly(x,[...A.flat(),...B.flat()]);x.clip();
    for(let i=0;i<300;i++){const t=r()*w,yy=yAt(ed,t)+sg*(14+r()*22)*U,s=(1+r()*r()*22)*U;x.fillStyle=r()<.7?'rgba(52,45,37,.95)':'rgba(120,106,86,.7)';poly(x,[t,yy,t+s,yy+(r()-.5)*3*U,t+s*.8,yy+(1+r()*4)*U,t-s*.2,yy+(1+r()*3)*U]);x.fill()}x.restore()}
  // edge: bright bare metal, then the fall of shade behind it
  for(let i=0;i<7;i++)band(i*2.2*U,(i+1)*2.2*U,i<1?'#a08f76':i<2?'#6b5f4e':'#000',i<2?.9:.3*(1-i/7));
  for(let i=0;i<w/(9*U);i++){const t=r()*w,yy=yAt(ed,t),s=(5+r()*r()*34)*U,z=min(s*.28,(1.5+r()*5)*U);x.fillStyle=r()<.55?`rgba(188,170,142,${.25+r()*.5})`:'rgba(10,8,6,.6)';poly(x,[t,yy,t+s,yAt(ed,min(w,t+s)),t+s*.86,yAt(ed,min(w,t+s*.86))+sg*z,t+s*.4,yAt(ed,min(w,t+s*.4))+sg*z*(.5+r()*.6),t+s*.12,yy+sg*z*.8]);x.fill()}
  o.bolts.forEach(([a,b,k])=>bolt(a*w,b*H-o.off,k*U));
  (o.marks||[]).forEach(([s2,a,b,k,al,f])=>{x.font=`condensed 700 ${k*H}px ${FONT}`;x.textAlign='left';x.fillStyle=f;x.globalAlpha=al;x.fillText(s2,a*w,b*H-o.off);x.globalAlpha=1;
    const m=x.measureText(s2).width;for(let i=0;i<46;i++){const px=a*w+r()*m,py=b*H-o.off-r()*k*H*.75,s3=(1+r()*r()*16)*U;x.fillStyle='rgba(54,47,39,.9)';x.fillRect(px,py,s3,(1+r()*2.4)*U)}});
  x.restore();
  // second copy: the same plate raked by daylight from the opening
  const l=canvas(c.width,c.height),y=l.getContext('2d');y.drawImage(c,0,0);y.scale(s,s);y.globalCompositeOperation='overlay';for(const[a,m]of[[.9,.46],[.7,.24],[.6,.08]]){q=y.createLinearGradient(0,o.top?o.y1:o.y0,0,o.top?o.y1-H*m:o.y0+H*m);q.addColorStop(0,`rgba(255,226,188,${a})`);q.addColorStop(1,'rgba(255,214,170,0)');y.fillStyle=q;y.fillRect(0,0,w,h)}y.globalCompositeOperation='saturation';y.fillStyle='rgba(150,136,120,.5)';y.fillRect(0,0,w,h);y.globalCompositeOperation='multiply';y.fillStyle='rgba(255,232,214,.6)';y.fillRect(0,0,w,h);
  y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='destination-in';y.drawImage(c,0,0);return{dim:c,lit:l,w,h}};
const yAt=(e,x)=>{for(let i=1;i<e.length;i++)if(x<=e[i][0]){const a=e[i-1],b=e[i];return lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]||1))}return e[e.length-1][1]};
const lipTex=()=>{const c=canvas(min(W,1920),64),x=c.getContext('2d'),r=seeded(9),w=c.width,q=x.createLinearGradient(0,0,0,64);[[0,'#120e0a'],[.16,'#3a3026'],[.7,'#8a775d'],[.9,'#cdb792'],[.95,'#fff1d8'],[1,'#fff6e6']].forEach(([a,b])=>q.addColorStop(a,b));x.fillStyle=q;x.fillRect(0,0,w,64);
  x.globalCompositeOperation='overlay';x.globalAlpha=.75;x.drawImage(steel,0,0,512,90,0,0,w,64);x.globalCompositeOperation='source-over';x.globalAlpha=.8;x.drawImage(rustT,0,200,512,60,0,0,w,60);
  for(let i=0;i<150;i++){x.globalAlpha=r()*.35;x.fillStyle=r()<.5?'#fff0d6':'#0c0805';x.fillRect(r()*w,r()*40,.8+r()*1.6,8+r()*54)}x.globalAlpha=1;
  for(let i=0;i<9;i++){const a=(i+.5)/9*w,z=w*.017;x.fillStyle='#0d0a07';poly(x,[a-z,18,a+z,18,a+z*.86,46,a-z*.86,46]);x.fill();x.fillStyle='rgba(255,236,204,.65)';x.fillRect(a-z*.86,46,z*1.72,3)}return c};
const bake=()=>{const r=seeded(41),S=seamPts(),h=H*.58,off=H*.42;
  const oT=[[0,.17],[.17,.17],[.215,.115],[.785,.115],[.83,.17],[1,.17]].map(([x,y])=>[x*W,y*H]),oB=[[0,.86],[.13,.86],[.175,.81],[.825,.81],[.87,.86],[1,.86]].map(([x,y])=>[x*W,y*H]);
  const sh=(e,d)=>e.map(([x,y])=>[x,y-d]);
  const row=(y,xs,k)=>xs.map(x=>[x,y,k]);
  return[['off',()=>off],['sprays',sprays],['lip',lipTex],
    ['ti',()=>plateTex(W,h,[0,0,W,0,...[...S].reverse().flat()],r,{top:1,off:0,y0:0,y1:h,edge:S,paint:1,ribs:[[.31,.215,.38,.055],[.31,.325,.38,.055],[.03,.27,.19,.075],[.78,.27,.19,.075]],grooves:[[.262,0,.262,.45],[.738,0,.738,.45]],bolts:[...row(.41,[.32,.41,.5,.59,.68],8),...row(.49,[.03,.12,.205,.795,.88,.97],8),...row(.225,[.03,.22,.78,.97],6)],marks:[['07',.835,.452,.085,.5,'#cdb995'],['FM',.79,.452,.034,.45,'#cdb995']]})],
    ['bi',()=>plateTex(W,h,[...sh(S,off).flat(),W,h,0,h],r,{top:0,off,y0:H*.03,y1:h,edge:sh(S,off),paint:1,ribs:[[.31,.565,.38,.06],[.31,.69,.38,.05],[.035,.645,.185,.07],[.78,.645,.185,.07]],grooves:[[.262,.54,.262,1],[.738,.54,.738,1]],bolts:[...row(.522,[.32,.41,.5,.59,.68],8),...row(.605,[.03,.12,.205,.795,.88,.97],8),...row(.77,[.3,.7],7)],marks:[['CLEAR OF SHUTTER',.312,.672,.03,.42,'#cdb995']]})],
    ['to',()=>plateTex(W,H*.2,[0,0,W,0,...[...oT].reverse().flat()],r,{top:1,off:0,y0:0,y1:H*.17,edge:oT,ribs:[[.25,.028,.5,.045]],grooves:[[.215,0,.215,.115],[.785,0,.785,.115]],bolts:[...row(.085,[.25,.375,.5,.625,.75],10),...row(.135,[.03,.1,.17,.83,.9,.97],10)]})],
    ['bo',()=>plateTex(W,H*.2,[...sh(oB,H*.8).flat(),W,H*.2,0,H*.2],r,{top:0,off:H*.8,y0:H*.01,y1:H*.2,edge:sh(oB,H*.8),ribs:[[.24,.905,.52,.05]],grooves:[[.175,.81,.175,1],[.825,.81,.825,1]],bolts:[...row(.86,[.22,.36,.5,.64,.78],10),...row(.905,[.03,.095,.905,.97],10)]})]]};
// runs in small steps after load; boot() finishes whatever is left
let bakeQ=null,bakeT=0;
const settle=c=>c&&c.getContext&&c.getContext('2d').getImageData(0,0,1,1);
const bakeStep=()=>{if(!bakeQ)bakeQ={todo:bake(),got:{}};const[k,f]=bakeQ.todo.shift(),v=bakeQ.got[k]=f();if(v.dim){settle(v.dim);settle(v.lit)}else settle(v);if(!bakeQ.todo.length){blades=bakeQ.got;bakeQ=null}};
const bakeAll=()=>{clearTimeout(bakeT);while(!blades)bakeStep()};
const bakeSoon=()=>{blades=bakeQ=null;clearTimeout(bakeT);const f=()=>{if(blades)return;bakeStep();bakeT=setTimeout(f,40)};bakeT=setTimeout(f,120)};
const plate=(p,x,y,a,lit)=>{if(y>H||y+p.h<0)return;g.globalAlpha=a;g.drawImage(p.dim,x,y,p.w,p.h);if(lit>.01){g.globalAlpha=a*lit;g.drawImage(p.lit,x,y,p.w,p.h)}};
const drawBlades=(dt,db,a,lit,jx=0)=>{const S=seamPts(),{ti,bi,to,bo,off}=blades,m=H*.3,it=dt,ot=max(0,dt-m),ib=db,ob=max(0,db-m),open=clamp((dt+db)/(H*.5));
  const lt=blades.lip,lip=(d,sg,t)=>{if(t<.5)return;for(let i=1;i<S.length;i++){const[ax,ay]=S[i-1],[bx,by]=S[i],k=lt.width/W,p=[ax+jx,ay+d,bx+jx,by+d,bx+jx,by+d+sg*t,ax+jx,ay+d+sg*t];
      g.save();g.transform(1,(by-ay)/(bx-ax),0,sg*t/64,ax+jx,ay+d);g.globalAlpha=a;g.drawImage(lt,ax*k,0,(bx-ax)*k,64,0,0,bx-ax+.6,64);g.restore();
      const dk=(1-lit)*.8+(sg>0?.34:0)+(ay===by?0:.22);if(dk>.01)fillP(p,'#120b06',a*min(.95,dk))}};
  const gap=dt+db;if(gap>1){lip(-it,1,min(gap*.3,H*(.012+.03*open)));lip(ib,-1,min(gap*.3,H*(.01+.022*open)))}
  plate(ti,jx,-it,a,lit);plate(bi,jx,off+ib,a,lit);
  // outer plates cast a hard shade on the inner ones
  g.globalAlpha=a*.6;g.fillStyle='#000';const sh=(p,y,d)=>{g.save();g.globalAlpha=a*.5;g.translate(0,d);g.globalCompositeOperation='source-atop';g.filter='none';g.fillStyle='#000';poly(g,p.map((v,i)=>i%2?v*H+y:v*W+jx));g.fill();g.restore()};
  sh([0,0,1,0,1,.17,.83,.17,.785,.115,.215,.115,.17,.17,0,.17],-ot,H*.014);sh([0,1,1,1,1,.86,.87,.86,.825,.81,.175,.81,.13,.86,0,.86],ob,-H*.006);
  plate(to,jx,-ot,a,lit*.55);plate(bo,jx,H*.8+ob,a,lit*.55)};

// ---------- lens cracks: impact point, wandering splits with branches, short chords between them, lifted facets
let cracks=[];
const drawCrack=k=>{const r=seeded(k.seed),R=min(W,H),px=k.x*W,py=k.y*H,ca=Math.atan2(H/2-py,W/2-px),n=8+(r()*4|0)+(k.k*2|0),rays=[];
  const seg=(x0,y0,x1,y1,w,a)=>{gk.lineWidth=w+.8;gk.strokeStyle=`rgba(12,8,5,${a*.65})`;gk.beginPath();gk.moveTo(x0+1.2,y0+1.3);gk.lineTo(x1+1.2,y1+1.3);gk.stroke();gk.lineWidth=w;gk.strokeStyle=`rgba(255,${238+r()*17|0},${214+r()*30|0},${a*(.45+r()*.55)})`;gk.beginPath();gk.moveTo(x0,y0);gk.lineTo(x1,y1);gk.stroke()};
  const run=(x,y,a,L,w,depth)=>{let d=0;const p=[[x,y]];while(d<L){const s=(9+r()*r()*64)*u*(d<20*u?.7:1),f=1-d/L;a+=(r()-.5)*(r()<.1?.75:.09);const nx=x+cos(a)*s,ny=y+sin(a)*s;seg(x,y,nx,ny,max(.6,w*f),.25+.7*f);x=nx;y=ny;d+=s;p.push([x,y,d]);if(depth<1&&r()<.17)run(x,y,a+(r()<.5?-1:1)*(.2+r()*.35),L*f*(.3+r()*.45),w*.6*f,depth+1)}return p};
  for(let i=0;i<n;i++){const a=i/n*2*PI+(r()-.5)*.55,toC=max(0,cos(a-ca)),L=R*(.045+.11*r()+(r()<.28?.19:0))*k.k**.65*(1-.35*toC);rays.push({a,p:run(px,py,a,L,1.5*u*k.k**.4,0)})}
  for(let i=0;i<n;i++){const A=rays[i].p,B=rays[(i+1)%n].p;for(const j of[1,2,3]){if(!A[j]||!B[j]||r()<.12+j*.13)continue;
    if(r()<.55&&A[j-1]&&B[j-1]){const q=gk.createLinearGradient(A[j][0],A[j][1],B[j][0]+1,B[j][1]);const w=r()<.6;q.addColorStop(0,w?'rgba(255,244,224,.3)':'rgba(16,10,6,.38)');q.addColorStop(1,w?'rgba(255,244,224,.02)':'rgba(16,10,6,.04)');gk.fillStyle=q;poly(gk,[...A[j-1].slice(0,2),...A[j].slice(0,2),...B[j].slice(0,2),...B[j-1].slice(0,2)]);gk.fill()}
    seg(A[j][0],A[j][1],B[j][0],B[j][1],.9*u,.5)}}
  for(let i=0;i<9+k.k*5;i++){const a=r()*2*PI,d=r()*r()*20*u*k.k,s=(1+r()*6)*u,x=px+cos(a)*d,y=py+sin(a)*d;gk.fillStyle=r()<.65?`rgba(255,244,224,${.2+r()*.6})`:'rgba(10,7,5,.75)';poly(gk,[x,y,x+s,y+(r()-.4)*s,x+s*.4,y+s*.9]);gk.fill()}};
const paintCracks=()=>{cCrack.width=W*D;cCrack.height=H*D;gk.setTransform(D,0,0,D,0,0);gk.lineCap='round';cracks.forEach(drawCrack)};
const addCrack=(k,dir)=>{if(cracks.length>13)cracks.shift();const e=rnd(.13,.015),s=dir<-.25?-1:dir>.25?1:0;
  const c={seed:rnd(1e9)|0,k:clamp(k,.35,2)};if(s){c.x=s<0?e:1-e;c.y=rnd(.86,.12)}else{c.x=rnd(.85,.15);c.y=rnd()<.6?e:1-e}
  const full=cracks.length>12;cracks.push(c);if(full)paintCracks();else drawCrack(c)};

// ---------- state
const DEF={hp:1,enemyHp:1,enemyName:'',enemyOnScreen:true,enemyBearing:0,dist:0,heading:0,pitch:0,roll:0,speed:0,heat:0,hot:false,vent:0,parts:null,enemyParts:null,block:false,combo:0,charge:0,aimX:.5,aimY:.5,inRange:false,finisher:false,tug:null,time:0};
let S={...DEF},visible=true,boot=null,off=null,lastUp=-9,lastFrame=0,raf=0,rev=1,cine=0,cineOn=false,warnOn=false,T=0,hud0=0;
let own,foe,ox,oy,rot,zm,vx,vy,vr,vz,ph,pp,pr,tight,brace,comboPop,comboN,ventT,seen,hit,marks,drops,shards,msg,pmt,fx;
const zero=()=>{own={v:1,g:1,w:0,f:0};foe={v:1,g:1,w:0,f:0};ox=oy=rot=zm=vx=vy=vr=vz=0;ph=pp=pr=null;tight=brace=0;comboPop=0;comboN=0;ventT=0;seen={};hit={t:0,k:0,d:0};marks=[];drops=[];shards=[];msg=null;pmt=null;fx={tear:0,noise:0}};zero();

// ---------- overlay parts
const cells=(b,v,x,y,w,h,n,k,c,a,flip,r)=>{ // slanted armour cells; b keeps the delayed ghost, lost cells drop off
  const gp=3*u,cw=(w-gp*(n-1))/n;
  for(let i=0;i<n;i++){const j=flip?n-1-i:i,cx=x+j*(cw+gp),on=clamp(v*n-i),gh=clamp(b.g*n-i),vis=P(r,i/n*.6,i/n*.6+.4);if(!vis)continue;
    fillP(slant(cx,y,cw,h,k),BLK,.42*a*vis);if(gh>on){const q=cw*gh;fillP(slant(flip?cx+cw-q:cx,y,q,h,k),RUST,.85*a)}
    if(on>0){const q=cw*on*vis;fillP(slant(flip?cx+cw-q:cx,y,q,h,k),b.f>0?HOT:c,a)}
    else line(cx+k*.0,y+h,cx+cw,y+h,c,1,.35*a*vis)}};
const chip=(b,v,x,y,w,h,n,k,flip,s)=>{ // compare with last frame, throw a shard per lost cell
  if(v<b.v-.0005){const a=Math.ceil(v*n),z=Math.ceil(b.v*n),cw=w/n;for(let i=a;i<z;i++){const j=flip?n-1-i:i;shards.push({own:b===own,x:x+j*cw,y,w:cw*.9,h,k,vx:rnd(90,-60)*u*s,vy:rnd(-150,-40)*u*s,r:0,vr:rnd(5,-5),t:0})}
    if(a===z&&b.v-v>.008)shards.push({own:b===own,x:x+(flip?1-v:v)*w,y,w:cw*.35,h:h*.6,k:k*.4,vx:rnd(80,-40)*u,vy:rnd(-120,-40)*u,r:0,vr:rnd(6,-6),t:0});b.w=.5;b.f=.09}
  if(v>b.v)b.g=max(b.g,v);b.v=v};
const corner=(side,fn,a)=>{const m=38*u,x=side<0?m:W-m,y=H-44*u;g.save();g.translate(x+ox*1.1,y+oy*1.1+cine*180*u);g.transform(1,side*-.035,side*-.06,1,0,0);fn(a);g.restore()};
const deg=r=>((r*180/PI)%360+360)%360;
const tape=(a,r)=>{const w=min(460*u,W*.5),y=27*u,cx=W/2,h=deg(S.heading),pxd=w/80,hw=w/2*out(r);
  line(cx-hw,y+13*u,cx+hw,y+13*u,INK,max(1,1.2*u),.5*a);
  const s0=Math.ceil((h-40)/5)*5;for(let d=s0;d<=h+40;d+=5){const x=cx+(d-h)*pxd,e=1-abs(d-h)/40;if(abs(x-cx)>hw)continue;const q=((d%360)+360)%360,big=q%30===0,al=a*min(1,e*2.6);
    if(big&&abs(x-cx)>20*u)text({0:'N',90:'E',180:'S',270:'W'}[q]||String(q).padStart(3,'0'),x,y+6*u,q%90?14*u:17*u,INK,al*(q%90?.7:1),'center',600,.02);
    else if(!big)line(x,y+13*u,x,y+(q%10?9:6)*u,INK,max(1,1.1*u),al*.6)}
  g.letterSpacing='0px';rect(cx-17*u,y-9*u,34*u,20*u,BLK,.5*a*r);text(String(Math.round(h)%360).padStart(3,'0'),cx,y+7*u,18*u,INK,a*r,'center',700,.02,0);
  if(S.enemyName){const b=clamp(S.enemyBearing*180/PI*pxd,-hw,hw),x=cx+b,yy=y+16*u;fillP([x-6*u,yy+7*u,x,yy,x+6*u,yy+7*u],RUST,a*r)}};
const enemyBar=(a,r)=>{if(!S.enemyName)return;const w=min(400*u,W*.46),x=W/2-w/2,y=72*u;
  text(S.enemyName.toUpperCase(),x,y,19*u,INK,a*r,'left',700,.07);if(S.dist>0)text(Math.round(S.dist)+' m',x+w,y,19*u,S.inRange?AMB:INK,a*r,'right',600,.02);
  chip(foe,clamp(S.enemyHp),x,y+7*u,w,8*u,20,4*u,false,.7);cells(foe,foe.v,x,y+7*u,w,8*u,20,4*u,foe.v<.25?RUST:AMB,a,false,r)};
const ownBlock=(a,r)=>{const w=300*u,h=17*u,low=warnOn||S.hp<.25,c=low?RUST:INK,bl=low?(.74+.26*(sin(T*9)>-.2)):1;
  text('ARMOUR',0,-26*u,16*u,c,a*r*bl,'left',700,.1);if(low)text('CRITICAL',74*u,-26*u,16*u,RUST,a*r*(sin(T*9)>-.2?1:.25),'left',700,.1);
  chip(own,clamp(S.hp),0,-20*u,w,h,12,8*u,false,1);cells(own,own.v,0,-20*u,w,h,12,8*u,c,a*bl,false,r);
  line(-11*u,-40*u,-11*u,-40*u+58*u*out(r),c,2*u,.7*a);};
// the mech itself, traced from the model by tools/outline.py: one shape per part that can break, feet at 0, 100 tall, its own left at +x.
// Pale where it is whole, burning through to red as it wears, hollow and blinking where it is gone
const BODY={torso:[-10.7,-98,-9.2,-98,-7.9,-96.3,-9,-89,-7.6,-80.4,7.5,-80.4,8.9,-89,7.8,-96.3,9,-98,10.6,-98,12.9,-92.9,13.6,-79,11,-77.7,11.3,-67.7,11,-66,9.6,-65.8,11,-60.9,9.3,-60.5,8.8,-61.6,7.6,-61.6,7.3,-60.3,5.4,-59.7,5.5,-57.2,3.8,-55.8,3.8,-53.7,2.8,-53.4,3.1,-46.9,1.7,-43.2,-2.3,-43.8,-3.2,-46.6,-3,-53.4,-4,-53.7,-4,-55.8,-5.6,-57.2,-5.5,-59.7,-7.5,-60.3,-7.8,-61.6,-8.9,-61.6,-9.5,-60.5,-11.2,-60.9,-9.7,-64.1,-9.7,-65.8,-11.2,-66,-11.4,-67.7,-10.9,-75.6,-11.2,-77.7,-13.7,-79,-13.8,-81.1,-13,-92.9],head:[-2.8,-100,2.7,-100,5.9,-97,7.6,-90.5,6.4,-81.6,-6.6,-81.8,-7.8,-91.2,-5.9,-97.3],legL:[11.7,-59.6,12.9,-57.5,13,-53.8,14.7,-51.4,15,-40,14.3,-36.9,15.5,-33.6,15,-30.1,16.8,-27,17.4,-18.4,19.1,-15.5,17.4,-9.7,20.1,-6.8,21.2,-2.1,20.8,-0.7,6.1,0,5.4,-4.8,7.2,-7.5,7.8,-10.5,5.8,-13.1,6.6,-13.7,6.8,-23.7,5.2,-34.3,6.4,-38,4.8,-41.8,4.1,-52.3,5.1,-52.5,5.1,-54.7,6.8,-56.1,7.1,-59],legR:[-12.1,-59.6,-7.2,-59,-6.9,-56.1,-5.2,-54.7,-5.2,-52.5,-4.2,-52.3,-4.9,-41.8,-6.5,-38,-5.4,-34.3,-6.9,-23.7,-6.8,-13.7,-5.9,-13.1,-7.9,-10.5,-7.3,-7.5,-5.5,-4.8,-6.2,0,-20.9,-0.7,-21.3,-2.1,-20.2,-6.8,-17.5,-9.7,-19.2,-15.5,-17.5,-18.4,-17.2,-25.8,-15.3,-29.5,-15.5,-34.9,-14.4,-36.9,-15.1,-42.7,-17.7,-42.9,-17.1,-53.5,-13.1,-53.8],armL:[18.2,-91.7,21,-90.3,23.2,-87.4,23.7,-82.5,25.6,-82.3,26.7,-79.9,27.7,-72.9,27.3,-69.1,30.6,-66.8,31.9,-64.3,33.6,-47.3,35.7,-46.6,35.7,-43.8,32.1,-39.1,31.1,-39.5,30.2,-41.9,30.8,-46.2,31.8,-46.9,31.1,-52.4,28.2,-52.8,27,-50.3,27.1,-48.2,28.4,-47.7,29,-45.6,28.7,-42.1,27.1,-41.9,26.8,-43.1,23.4,-42.1,22.2,-51.4,20.1,-52.1,19.6,-53.2,18.4,-58.6,17.8,-68.8,16.2,-77.1,15.3,-77.7,16,-79.9,15.1,-80.5,14.3,-85.6,15.3,-86.4,15,-89.3,17.8,-90.5],armR:[-18.4,-91.7,-17.9,-90.5,-15.1,-89.3,-15.4,-86.4,-14.4,-85.6,-18.8,-63.4,-18.5,-58.6,-20.2,-52.1,-22.3,-51.4,-23.6,-42.1,-27,-43.1,-27.3,-41.9,-28.7,-41.9,-29.1,-45.6,-28.5,-47.7,-27.1,-48.6,-28,-52.5,-30.1,-52.7,-30.5,-54,-31.9,-53.7,-33.2,-46.2,-33.9,-46.2,-33.8,-55.6,-32.5,-62.7,-30.6,-68.1,-27.8,-71.5,-26.7,-80.5,-25.7,-82.3,-23.9,-82.5,-23.7,-86.4,-21.3,-90.1]};
const wear=v=>{const q=clamp((1-v)*1.1);return`rgb(${lerp(243,226,q)|0},${lerp(233,52,q)|0},${lerp(216,34,q)|0})`};
const figure=(P,id,x,y,k,a,facing)=>{if(!P||a<=.01)return;g.save();g.translate(x,y);g.scale(facing?k:-k,k);g.lineJoin='miter';
  for(const n in BODY)if(n in P){const v=P[n],m=seen[id+n]??={v,f:0};if(v<m.v-.001)m.f=.16;m.v=v;if(v<0&&m.f<=0)continue;const gone=v<=0&&m.f<=0,q=BODY[n];poly(g,q);g.globalAlpha=.55*a;g.strokeStyle=BLK;g.lineWidth=2.6;g.stroke();
    if(gone){g.fillStyle=BLK;g.fill();g.globalAlpha=a*(sin(T*8)>-.3?1:.3);g.strokeStyle='#e23422';g.lineWidth=1.5;g.stroke()}else{g.globalAlpha=a;g.fillStyle=m.f>0?HOT:wear(v);g.fill()}
    if(n==='head'){rect(-5.6,-88.6,11.2,5,BLK,.8*a);if(!gone)rect(-2,-87.4,4,2.6,v<.35?RUST:AMB,a)}}
  g.restore()};
const bodyBlock=(a,r)=>figure(S.parts,'me',-52*u,14*u,1.42*u,a*r);
// heat, top right: a bent gauge of thin fins like a radiator's. The fins grow taller and hotter toward the red end, the needle swings with your
// heat and shakes near the limit, and an overheat shuts the whole gauge red with steam coming off it until it has cooled
let heatN=0,steam=[];
const FIN=[[0,[104,96,82]],[.3,[243,214,160]],[.62,[255,150,58]],[.86,[232,70,28]],[1,[255,226,190]]];
const finC=q=>{let i=1;while(i<FIN.length-1&&q>FIN[i][0])i++;const[a,c]=FIN[i-1],[b,e]=FIN[i],f=clamp((q-a)/(b-a));return`rgb(${c.map((v,j)=>lerp(v,e[j],f)|0)})`};
const heatBlock=(a,r)=>{const v=clamp(S.heat),hot=S.hot,al=a*r,n=30,R=150*u,A0=PI*.98,A1=PI*1.52,cx=W-52*u+ox*1.1,cy=176*u+oy*1.1-cine*240*u,at=(t,d)=>{const q=lerp(A0,A1,t);return[cx+cos(q)*d,cy+sin(q)*d]};
  heatN+=(v-heatN)*.28;const nv=clamp(heatN+(v>.7||hot?sin(T*47)*.006+sin(T*31)*.005:0)),bl=hot?.62+.38*(sin(T*11)>-.1):1;
  // backing plate
  const pl=[];for(let i=0;i<=8;i++)pl.push(...at(i/8*1.04-.02,R+8*u));for(let i=8;i>=0;i--)pl.push(...at(i/8*1.04-.02,R-(30+16*i/8)*u));fillP(pl,BLK,.42*al);g.globalAlpha=.3*al;g.strokeStyle=INK;g.lineWidth=max(1,u);g.stroke();
  for(let i=0;i<n;i++){const t=(i+.5)/n;if(t>r*1.05)break;const len=lerp(13,31,t**1.5)*u,w=.36/n,lit=clamp(nv*n-i),p=[...at(t-w,R),...at(t+w,R),...at(t+w*.86,R-len),...at(t-w*.86,R-len)];fillP(p,'#6d6252',.5*al);
    if(lit>0){const c=hot?(i%2?'#ff4a1f':'#ffb48a'):finC(t*.62+nv*.38);fillP(p,c,al*lit*bl);if(t>.5||hot){g.globalCompositeOperation='lighter';g.globalAlpha=al*lit*bl*(hot?.34:.3*(nv-.35));const[gx,gy]=at(t,R-len*.5),z=26*u;if(g.globalAlpha>.01)g.drawImage(GLOW,gx-z,gy-z,z*2,z*2);g.globalCompositeOperation='source-over'}}}
  // limit mark and needle
  {const p=[];for(let i=0;i<=5;i++)p.push(...at(.8+i*.04,R+5*u));for(let i=5;i>=0;i--)p.push(...at(.8+i*.04,R+2*u));fillP(p,RUST,al)}
  {const[x0,y0]=at(nv,R+11*u),[x1,y1]=at(nv,R-lerp(20,40,nv)*u);line(x0,y0,x1,y1,BLK,5*u,.6*al);line(x0,y0,x1,y1,hot?'#ff5a2c':HOT,2.4*u,al)}
  // readout inside the bend
  const deg_=Math.round(lerp(84,960,nv)),tx=W-64*u+ox*1.1,ty=cy-52*u;text(hot?'OVERHEAT':ventT>0?'VENTED':'HEAT',tx,ty+19*u,14*u,hot?'#ff5a2c':ventT>0?HOT:v>.7?AMB:INK,al*(hot?bl:.9),'right',700,.12);text(deg_+'\u00b0',tx+4*u,ty,30*u,hot?'#ff5a2c':v>.7?AMB:INK,al,'right',700,0);
  // steam: off the hot end while overheated, and all along the fins when a rip dumps the heat
  if((hot&&rnd()<.5)||ventT>0)for(let k=0;k<(ventT>0?3:1);k++){const t=ventT>0?rnd():rnd(1,.45),[x,y]=at(t,R+4*u),q=lerp(A0,A1,t);steam.push({x,y,vx:cos(q)*rnd(60,20)*u,vy:sin(q)*rnd(60,20)*u-16*u,t:0,s:rnd(9,5)*u})}
  if(steam.length>70)steam.splice(0,steam.length-70);for(const s of steam){const k=1-s.t/.7;g.globalAlpha=.26*k*al;g.drawImage(PUFF,s.x-s.s,s.y-s.s,s.s*2,s.s*2)}
  if(ventT>0){const k=ventT/.7,[x,y]=at(.5,R-20*u);g.globalCompositeOperation='lighter';g.globalAlpha=.5*k*k*al;g.drawImage(GLOW,x-150*u,y-150*u,300*u,300*u);g.globalCompositeOperation='source-over'}};
const aim=(a,r)=>{const x=S.aimX*W+ox*.35,y=S.aimY*H+oy*.35,t=tight,b=brace,s=lerp(33,19,t)*u+(1-r)*60*u+zm*60*u,c=t>.5?AMB:INK,l=lerp(10,8,t)*u,w=max(1.4,(2+t*.8)*u),al=a*r;
  g.save();g.translate(x,y);
  for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const hx=p*lerp(s,s*1.9,b),hy=q*lerp(s,s*.95,b),lx=lerp(l,l*2.4,b);for(const[cc,o,ww]of[[BLK,1.2*u,w+2.6*u],[c,0,w]]){g.globalAlpha=al*(o?.55:1);g.strokeStyle=cc;g.lineWidth=ww;g.beginPath();g.moveTo(hx-p*lx,hy+o*.6);g.lineTo(hx-p*l*.35,hy+o*.6);g.lineTo(hx,hy-q*l*.35+o*.6);g.lineTo(hx,hy-q*l+o*.6);g.stroke()}}
  const bw=lerp(4,7,t)*u;rect(-bw-1,-1.3*u-1,bw*2+2,2.6*u+2,BLK,al*.5);rect(-bw,-1.3*u,bw*2,2.6*u,t>.5?HOT:INK,al);
  if(b>.05){for(const q of[-1,1])fillP([-s*1.5,q*s*1.25,s*1.5,q*s*1.25,s*1.3,q*(s*1.25+4*u),-s*1.3,q*(s*1.25+4*u)],INK,.8*al*b)}
  if(S.charge>.02){const k=clamp(S.charge),R=s+13*u,hh=26*u;for(const p of[-1,1]){rect(p*R-1.5*u,-hh,3*u,hh*2,BLK,.4*a);const z=hh*2*k,j=k>=1?rnd(1,-1)*u:0;rect(p*R-1.5*u+j,hh-z,3*u,z,k>=1?HOT:AMB,a)}}
  g.restore()};
const arrow=(a,r)=>{if(S.enemyOnScreen||!S.enemyName)return;const d=S.enemyBearing<0?-1:1,b=abs(S.enemyBearing),p=.5+.5*sin(T*7),x=(d<0?52*u:W-52*u)+d*p*7*u+ox,y=H*.4+P(b,.7,PI)*H*.1+oy;
  for(let i=0;i<2;i++){const q=x-d*i*15*u,h=(20-i*5)*u,e=9*u;fillP([q-d*(h*.55)+2,y-h+2,q-d*(h*.55)+d*e+2,y-h+2,q+d*e+2,y+2,q-d*(h*.55)+d*e+2,y+h+2,q-d*(h*.55)+2,y+h+2,q+2,y+2],BLK,.45*a*r);fillP([q-d*(h*.55),y-h,q-d*(h*.55)+d*e,y-h,q+d*e,y,q-d*(h*.55)+d*e,y+h,q-d*(h*.55),y+h,q,y],RUST,a*r*(i?.45:1))}
  text(Math.round(S.dist)+' m',x-d*6*u,y+42*u,17*u,INK,a*r,'center',600,.02)};
const combo=(a,r)=>{if(comboN<2)return;const k=comboPop,x=W-48*u+ox*1.3,y=H*.66+oy*1.3,s=1+k*k*.75;g.save();g.translate(x,y);g.transform(1,-.035,.06,1,0,0);g.rotate(-k*.09);g.scale(s,s);
  text(String(comboN),0,0,78*u,k>.35?HOT:AMB,a*r*comboA,'right',700,0);g.restore();text('HITS',x-2*u,y+22*u,17*u,INK,a*r*comboA*.9,'right',700,.12);
  if(k>.02){const w=150*u*(1-k)+30*u;fillP([x+4*u,y-30*u,x-w,y-27*u,x+4*u,y-24*u],HOT,k*.0+a*k*.7)}};
let comboA=1,comboT=0;

// ---------- impact marks where the fist lands: long uneven wedges, gone in a fifth of a second
const drawMark=m=>{const l=m.kind==='block'?.24:.2,t=m.t/l;if(t>=1)return;const x=m.x*W,y=m.y*H,k=m.k,e=1-t,R=(m.kind==='head'?200:160)*u*k**.6;g.save();g.translate(x,y);g.rotate(m.a);
  if(m.kind==='block'){ // flat plate line, force slides off to one side
    const w=R*(.62+out(t)*.3),h=6*u*e;g.rotate(-m.a*.5-.32);fillP([-w-2*u,2*u,-w*.6,-h,w*.8,-h,w+2*u,2*u,w*.6,h+3*u,-w*.6,h+3*u],BLK,.5*e);fillP([-w,0,-w*.6,-h,w*.8,-h,w,0,w*.6,h,-w*.6,h],t<.35?HOT:'#cfcabd',min(1,e*1.7));fillP([-w*.7,16*u*(1+t),w*.7,16*u*(1+t),w*.55,16*u*(1+t)+4*u*e,-w*.55,16*u*(1+t)+4*u*e],INK,.75*e);
    for(const s of m.s){const q=out(t),x0=s.l*R*1.7*q,x1=s.l*R*1.7*max(0,q-.38),ca=cos(-s.b),sa=sin(-s.b),z=2.4*u*e+.4;fillP([R*.2+ca*x1-sa*z,sa*x1+ca*z-h,R*.2+ca*x0,sa*x0-h,R*.2+ca*x1+sa*z,sa*x1-ca*z-h],s.c?AMB:HOT,min(1,e*1.6))}
  }else{const c=m.kind==='head'?HOT:AMB;
    if(t<.45){g.globalCompositeOperation='lighter';g.globalAlpha=(1-t/.45)*.75*FL;const q=R*2.4;g.drawImage(GLOW,-q,-q*.7,q*2,q*1.4);g.globalCompositeOperation='source-over'}
    for(const s of m.s){const a=s.a,l0=R*.16+R*s.l*t*.7,l1=R*s.l*(.45+.85*out(t)),w=s.w*R*e*e;fillP([cos(a)*l0,sin(a)*l0,cos(a)*lerp(l0,l1,.25)-sin(a)*w,sin(a)*lerp(l0,l1,.25)+cos(a)*w,cos(a)*l1,sin(a)*l1,cos(a)*lerp(l0,l1,.25)+sin(a)*w,sin(a)*lerp(l0,l1,.25)-cos(a)*w],s.c?HOT:c,min(1,e*1.6))}
    if(t<.3){const q=R*.12*(1-t*2);fillP([-q*2.6,q*.1,-q*.3,-q*.5,q*2.2,-q*.3,q*.4,q*.45],HOT,1)}
    if(m.kind==='head'){const w=R*2.1*out(min(1,t*2));g.rotate(-m.a);fillP([-w,0,0,-4*u*e,w,0,0,4*u*e],HOT,e)}
    g.rotate(m.kind==='head'?0:-m.a);const s=lerp(20,34,out(t))*u*k**.3,z=11*u;for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]])line(p*s,q*s,p*(s+z),q*(s+z),HOT,2.6*u*e+.4,e)}
  g.restore()};

// ---------- wet lens: a few baked sprays, thrown one way, torn edges, uneven film; then thin runs
const SPW=420,SPH=220;
const spray=seed=>{const r=seeded(seed),c=canvas(SPW,SPH),x=c.getContext('2d',{willReadFrequently:true}),ox=70,oy=SPH/2;x.fillStyle='#fff';
  const sliver=(a,d,l,w)=>{x.save();x.translate(ox,oy);x.rotate(a);x.beginPath();x.moveTo(d,0);x.lineTo(d+l*(.12+r()*.2),-w*(.6+r()*.6));x.lineTo(d+l*(.4+r()*.2),-w*(.2+r()*.4));x.lineTo(d+l,(r()-.5)*w*.4);x.lineTo(d+l*(.45+r()*.2),w*(.2+r()*.5));x.lineTo(d+l*.15,w*(.5+r()*.5));x.fill();x.restore()};
  for(let i=0;i<8;i++)sliver((r()-.5)*.9,-40+r()*60,26+r()*60,2+r()*7);      // torn body
  for(let i=0;i<24;i++)sliver((r()-.5)*.62,r()*70,30+r()*r()*230,.8+r()*2.6); // filaments
  for(let i=0;i<95;i++){const d=40+r()**.8*290;sliver((r()-.5)*(.35+d/420),d,2.5+r()*r()*20,.5+r()*r()*2.6)} // specks, stretched along the throw
  const src=x.getImageData(0,0,SPW,SPH),dst=x.createImageData(SPW,SPH),n=steel.getContext('2d').getImageData(0,0,512,512).data,o=seed*97%512,N=(X,Y)=>n[(((Y&511)<<9)+(X&511))*4]/255;
  for(let Y=0;Y<SPH;Y++)for(let X=0;X<SPW;X++){const sx=X+(N(X*2+o,Y*2)-.5)*15|0,sy=Y+(N(X*2,Y*2+o)-.5)*11|0;if(sx<0||sy<0||sx>=SPW||sy>=SPH)continue;const m=src.data[(sy*SPW+sx)*4+3];if(m<70)continue;
    const f=N(X+o,Y*3),k=(Y*SPW+X)*4;dst.data[k]=26+f*32;dst.data[k+1]=5+f*7;dst.data[k+2]=4+f*3;dst.data[k+3]=min(1,m/200)*(.34+f*.62)*255}
  x.clearRect(0,0,SPW,SPH);x.putImageData(dst,0,0);const b=canvas(SPW,SPH);b.getContext('2d').drawImage(c,0,0);settle(b);return b};
const sprays=()=>[11,23,37,58].map(spray);
const drawDrops=dt=>{for(const d of drops){d.t+=dt;const a=1-P(d.t,3.4,6);if(a<=0)continue;
    if(d.c){const k=.8+.2*out(min(1,d.t/.07)),z=d.z*k;g.save();g.translate(d.x,d.y);g.rotate(d.a);g.scale(z,z*d.f);g.globalAlpha=a*.94;g.drawImage(d.c,-70,-SPH/2);g.restore();continue}
    // a run: hair-thin, wandering, drying behind itself
    const e=d.l*(1-Math.exp(-max(0,d.t-d.d)/d.z));if(e<3)continue;const n=9,L=[],Q=[];for(let i=0;i<=n;i++){const f=i/n,q=f*e,x=d.x+(sin(q*.021/u+d.j)*3.2+sin(q*.067/u+d.j*3)*1.3)*u,w=d.w*(.42+.3*sin(f*7+d.j)+.55*f**5);L.push([x-w,d.y+q]);Q.push([x+w*.8,d.y+q])}
    g.globalAlpha=a*.72;g.fillStyle='#2a0705';poly(g,[...L.flat(),(L[n][0]+Q[n][0])/2,d.y+e+d.w*1.6,...Q.reverse().flat()]);g.fill()}
  drops=drops.filter(d=>d.t<6)};

// ---------- words
const drawMsg=dt=>{if(!msg)return;msg.t+=dt;const{t,d}=msg,i=out(P(t,0,.16)),o=1-P(t,d-.25,d);if(t>=d){msg=null;return}
  const s=min(74*u,W*.105),y=H*.215+oy*.6,x=W/2+ox*.6;g.save();g.translate(x,y);const st=t<.12?rnd(1,-1)*7*u*SH:0;
  g.font=`condensed 700 ${s.toFixed(1)}px ${FONT}`;g.letterSpacing=(s*.05).toFixed(1)+'px';const w=g.measureText(msg.a).width;
  // the plate behind the words opens from the middle, then two bars close on them
  const hw=(w/2+30*u)*i;fillP([-hw,-s*.86,hw-14*u,-s*.86,hw,-s*.86+14*u,hw,s*.22,-hw+14*u,s*.22,-hw,s*.22-14*u],BLK,.42*o);
  rect(-hw,-s*.86,hw*.5*i,3*u,RUST,o);rect(hw*.5,s*.22-3*u,hw*.5*i,3*u,RUST,o);g.save();g.beginPath();g.rect(-hw,-s,hw*2,s*1.4);g.clip();text(msg.a,s*.025+st,0,s,t<.1?HOT:INK,o,'center',700,.05,.5);g.restore();
  if(msg.b){const q=o*P(t,.14,.3);g.font=`condensed 600 ${22*u}px ${FONT}`;g.letterSpacing='0px';const z=g.measureText(msg.b).width/2+24*u;rect(-z,s*.22+5*u,z*2,33*u,BLK,.42*q);text(msg.b,0,s*.22+29*u,22*u,INK,q,'center',600,.05)}g.restore()};
// arm grab: your side fills from the left, the middle mark is even
let tugA=0,tugV=.5;const drawTug=dt=>{const on=S.tug!=null;tugA=clamp(tugA+(on?dt*9:-dt*5));if(on)tugV=lerp(tugA<.2?S.tug:tugV,clamp(S.tug),min(1,dt*18));if(tugA<=0)return;
  const w=300*u,h=13*u,x=W/2-w/2+ox*.6,y=H*.7+oy*.6,bad=tugV<.35,c=bad?(sin(now()*22)>0?HOT:'#e23422'):tugV>.5?AMB:RUST;rect(x-4*u,y-4*u,w+8*u,h+8*u,BLK,.72*tugA);rect(x,y,w,h,INK,.13*tugA);rect(x,y,w*tugV,h,c,tugA);
  rect(x+w*tugV-1.5*u,y-7*u,3*u,h+14*u,HOT,tugA);rect(x+w/2-1*u,y+h+5*u,2*u,6*u,INK,.7*tugA)};
const drawPrompt=dt=>{if(!pmt)return;pmt.t+=dt;if(pmt.end){pmt.e-=dt*6;if(pmt.e<=0){pmt=null;return}}else pmt.e=min(1,pmt.e+dt*6);
  const e=pmt.e,s=24*u,p=.5+.5*sin(pmt.t*6),y=H*.765+(1-e)*14*u+oy*.6;g.font=`condensed 600 ${s.toFixed(1)}px ${FONT}`;g.letterSpacing=(s*.03).toFixed(1)+'px';const tw=pmt.a?g.measureText(pmt.a).width:0;
  g.font=`condensed 700 ${(s*1.1).toFixed(1)}px ${FONT}`;const kw=max(42*u,g.measureText(pmt.k).width+22*u),kh=42*u,W0=kw+14*u+tw,x=W/2-W0/2+ox*.6,c=9*u;
  fillP([x-12*u,y-kh/2-8*u,x+W0+18*u,y-kh/2-8*u,x+W0+8*u,y+kh/2+8*u,x-12*u,y+kh/2+8*u],BLK,.5*e);
  const key=[x+c,y-kh/2,x+kw,y-kh/2,x+kw,y+kh/2-c,x+kw-c,y+kh/2,x,y+kh/2,x,y-kh/2+c];fillP(key,AMB,e*(.72+.28*p));
  const q=(3+9*(pmt.t*1.1%1))*u;g.globalAlpha=e*(1-pmt.t*1.1%1)*.8;g.strokeStyle=AMB;g.lineWidth=1.6*u;poly(g,[x+c-q,y-kh/2-q,x+kw+q,y-kh/2-q,x+kw+q,y+kh/2-c+q,x+kw-c+q,y+kh/2+q,x-q,y+kh/2+q,x-q,y-kh/2+c-q]);g.stroke();
  text(pmt.k,x+kw/2,y+s*.39,s*1.1,BLK,e,'center',700,0,0);text(pmt.a,x+kw+14*u,y+s*.35,s,INK,e,'left',600,.03)};

// ---------- overlay as a whole
const overlay=(dt,r)=>{
  // spring: the picture is projected in the hull, so it trails the machine and rocks when struck
  const wrap=a=>Math.atan2(sin(a),cos(a)),i=1/max(dt,.004);let tx=0,ty=0,tr=-S.roll*.3;
  if(ph!==null){tx=clamp(-wrap(S.heading-ph)*i*9,-26,26)*u;ty=clamp((S.pitch-pp)*i*10,-20,20)*u}ph=S.heading;pp=S.pitch;ty+=sin(T*8.4)*S.speed*2.6*u*SH;
  const h=min(dt,.033);vx+=((tx-ox)*150-vx*15)*h;vy+=((ty-oy)*150-vy*15)*h;vr+=((tr-rot)*130-vr*14)*h;vz+=((0-zm)*260-vz*20)*h;ox+=vx*h;oy+=vy*h;rot+=vr*h;zm+=vz*h;
  tight+=((S.inRange?1:0)-tight)*min(1,dt*16);brace+=((S.block?1:0)-brace)*min(1,dt*20);
  for(const b of[own,foe]){b.f-=dt;if((b.w-=dt)<0&&b.g>b.v)b.g=max(b.v,b.g-dt*(.35+(b.g-b.v)*1.6));if(b.g<b.v)b.g=b.v}ventT=S.vent?.7:ventT-dt;for(const s of steam){s.t+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.s+=26*u*dt}steam=steam.filter(s=>s.t<.7);for(const k in seen)seen[k].f-=dt;
  if(S.combo>comboN){comboPop=1;comboA=1}if(S.combo>=2){comboN=S.combo;comboA=1}else if(comboN){comboA-=dt*3;if(comboA<=0)comboN=0}comboPop=max(0,comboPop-dt*5);
  const a=(1-cine)*(visible?1:0)*(1-clamp(fx.tear*.35)*(rnd()<.3?1:0));if(a>.01){
    // drawn level, then the finished picture is turned: rotating live text would re-rasterise every glyph each frame
    const to=g,turn=abs(rot)>.0004||abs(zm)>.0006;if(turn){const c=gTilt.canvas;if(c.width!==cLive.width||c.height!==cLive.height){c.width=cLive.width;c.height=cLive.height}g=gTilt;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,c.width,c.height);g.setTransform(D,0,0,D,0,0)}g.save();
    const R=(a0,b0)=>out(P(r,a0,b0));g.save();g.translate(ox,oy-cine*140*u);tape(a,R(0,.5));enemyBar(a,R(.15,.8));g.restore();
    corner(-1,q=>ownBlock(q,R(.1,.8)),a);corner(1,q=>bodyBlock(q,R(.1,.8)),a);heatBlock(a,R(.1,.8));if(S.enemyName)figure(S.enemyParts,'foe',W/2-min(400*u,W*.46)/2-34*u+ox,82*u+oy-cine*140*u,.5*u,a*R(.15,.8),true);if(!S.finisher)aim(a,R(.4,1));arrow(a,R(.5,1));combo(a,R(.5,1));g.restore();
    if(turn){g=to;g.save();g.translate(W/2,H/2);g.rotate(rot);g.scale(1+zm,1+zm);g.globalAlpha=1;g.drawImage(gTilt.canvas,-W/2,-H/2,W,H);g.restore()}}
  // broken-off cells fall in overlay space
  for(const s of shards){s.t+=dt;s.vy+=900*u*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.r+=s.vr*dt;const e=1-s.t/.65;if(e<=0||a<=.01)continue;g.save();g.translate((s.own?38*u:0)+s.x+s.w/2+ox,(s.own?H-44*u:0)+s.y+s.h/2+oy);g.rotate(s.r);fillP(slant(-s.w/2,-s.h/2,s.w,s.h,s.k),s.t<.08?HOT:RUST,e*a);g.restore()}
  shards=shards.filter(s=>s.t<.65);
  if(warnOn&&!cineOn&&a>.01){const p=(.5+.5*sin(T*5))**2*.42*a*r;g.globalAlpha=p;g.drawImage(EDGE,0,0,W*.12,H);g.save();g.translate(W,0);g.scale(-1,1);g.drawImage(EDGE,0,0,W*.12,H);g.restore()}};
const effects=dt=>{ // hurt flash, tearing, static, letterbox
  if(hit.t>0){hit.t-=dt;const e=max(0,hit.t/.32),a=min(1,e*e*1.1*hit.k**.4)*lerp(.5,1,FL),d=hit.d;if(a>.01){g.globalAlpha=a*clamp(.25+(-d+1)*.5);const w=W*(.2+.09*hit.k);g.drawImage(EDGE,0,0,w,H);g.globalAlpha=a*clamp(.25+(d+1)*.5);g.save();g.translate(W,0);g.scale(-1,1);g.drawImage(EDGE,0,0,w,H);g.restore();
      if(abs(d)<.3){g.globalAlpha=a;g.drawImage(EDGEV,0,0,W,H*.3)}}}
  if(cine>.005){const h=H*.085*out(cine);rect(0,0,W,h,'#050403');rect(0,H-h,W,h,'#050403')}
  drawMsg(dt);drawTug(dt);drawPrompt(dt);
  if(fx.tear>0){fx.tear=max(0,fx.tear-dt*3.4);const k=fx.tear;if(k>.02){const n=1+(k*3|0);for(let i=0;i<n;i++){const h=rnd(H*.055,H*.006)*(.5+k);noise(0,rnd(H),W,h,.55*min(1,k)*lerp(.4,1,FL),2.4)}if(k>.12)tear(k*SH,2+(k*5|0))}}
  if(fx.noise>0){fx.noise=max(0,fx.noise-dt*2.2);noise(0,0,W,H,fx.noise*.2,2)}};

// ---------- boot pieces
const INST=[ // name, reading, icon(t 0..1)
  ['REACTOR','14.2 kV',(t,c)=>{for(let i=0;i<4;i++){const h=(12+i*9)*u;rect((-27+i*15)*u,24*u-h,10*u,h,c,.2);const q=h*P(t,i*.18,i*.18+.4);rect((-27+i*15)*u,24*u-q,10*u,q,c,.95)}}],
  ['HYDRAULICS L','212 bar',(t,c)=>needle(t,c,-.62)],
  ['HYDRAULICS R','209 bar',(t,c)=>needle(t,c,-.5)],
  ['RAM FIST','STROKE 360',(t,c)=>{const q=t<.3?t/.3*.32:t<.72?.32+rnd(.03):.32+.68*out(P(t,.72,.85));g.globalAlpha=.9;g.strokeStyle=c;g.lineWidth=1.8*u;g.strokeRect(-34*u,-11*u,34*u,22*u);rect(0,-4*u,30*q*u,8*u,c,.9);fillP([(30*q)*u,-14*u,(30*q+12)*u,-9*u,(30*q+12)*u,9*u,(30*q)*u,14*u],c,.95)}],
  ['OPTICS','f/2.8',(t,c)=>{const q=24*u,k=lerp(22,8,out(t))*u;g.globalAlpha=.9;g.strokeStyle=c;g.lineWidth=1.8*u;g.strokeRect(-q,-q,q*2,q*2);for(let i=0;i<4;i++){g.save();g.rotate(i*PI/2);fillP([-q,-q,q,-q,k,-k,-k,-k],c,.16);line(-q,-q,k,-k,c,1.3*u,.8);g.restore()}rect(-8*u,-2.4*u,16*u*out(t),4.8*u,HOT,t)}],
  ['GYRO','LEVEL',(t,c)=>{const a=(1-out(t))*1.1*cos(t*14);g.save();g.rotate(a);line(-31*u,0,-9*u,0,c,2.4*u,1);line(9*u,0,31*u,0,c,2.4*u,1);line(-6*u,6*u,0,0,c,2*u,1);line(0,0,6*u,6*u,c,2*u,1);g.restore();for(const y of[-20,-10,10,20])line(-9*u,y*u,9*u,y*u,c,1.2*u,.4);line(-38*u,-8*u,-38*u,8*u,c,2*u,.6);line(38*u,-8*u,38*u,8*u,c,2*u,.6)}]];
const needle=(t,c,end)=>{const a=lerp(-2.5,end,back(clamp(t*1.2)))+(t<1?rnd(.03):0);for(let i=0;i<=8;i++){const q=lerp(-2.62,-.52,i/8),r0=27*u,r1=(i%4?33:36)*u;line(cos(q)*r0,sin(q)*r0+14*u,cos(q)*r1,sin(q)*r1+14*u,i>6?RUST:c,2*u,.7)}line(0,14*u,cos(a)*28*u,sin(a)*28*u+14*u,c,2.4*u,1);rect(-3.5*u,10.5*u,7*u,7*u,c)};
const selfTest=(t,yC)=>{const o=t<2.09?1:0,narrow=W/H<1.25,cols=narrow?3:6,m=max(34*u,W*.07),cw=(W-2*m)/cols,sp=out(P(t,.42,.66));
  if(!o)return;const fl=1,sq=1-P(t,2.01,2.09)**2;g.save();g.translate(0,yC);g.scale(1,max(.004,sq));g.translate(0,-yC); // folds back into the line
  // spine: everything hangs from the first line of light
  if(!narrow){rect(m,yC,(W-2*m)*sp,1.6*u,INK,.55*o)}
  const ty=yC-(narrow?150:58)*u,q=P(t,.5,.62),z=(narrow?96:136)*u;text('FM-07',m-4*u,ty,z,INK,q,'left',700,-.01,0);const fw=g.measureText('FM-07').width+z*.16;text('COLD START',m+fw,ty-z*.42,z*.27,AMB,P(t,.6,.68),'left',600,.05,0);text('412 days since last run',m+fw,ty,z*.225,INK,.66*P(t,.7,.78),'left',400,.01,0);
  INST.forEach(([n,v,ic],i)=>{const t0=.62+i*.2,d=i===3?.62:.3,k=P(t,t0,t0+d);if(t<t0)return;const x=m+(i%cols)*cw,row=narrow?(i/cols|0):0,y=yC+(narrow?(row?150:-100)*u:0),bad=i===3&&k>.12&&k<.72,done=k>=1,c=bad?RUST:AMB,jy=bad?rnd(2,-2)*u:0,w=cw*.88,iz=narrow?1.35:1.85;
    if(narrow)rect(x,y,w*P(t,t0-.1,t0+.05),1.6*u,INK,.5);
    rect(x,y-1*u,max(8*u,w*k),5*u,done?INK:c);g.save();g.translate(x+40*u*iz,y+(narrow?66:94)*u+jy);g.scale(iz,iz);ic(k,c);g.restore();
    const ny=y+(narrow?146:192)*u;text(n,x,ny,26*u,INK,1,'left',700,.02,0);text(bad?'STUCK':done?v:'· · ·',x,ny+30*u,23*u,bad?RUST:INK,bad?(rnd()<.8?1:.3):.66,'left',500,.01,0);
    if(done){const f=1-P(t,t0+d,t0+d+.18);fillP(slant(x+w-20*u,y+13*u,16*u,11*u,4*u),f>0?HOT:AMB);if(f>0)rect(x,y,w,46*u,AMB,.3*f*FL)}});g.restore()};
// boot is drawn on its own clock; this stretches it: self test, reactor, shutters, left arm, right arm, power
const BA=[0,2.09,3.7,4.6,5,5.6,6.2],BB=[0,2.6,5.7,6.8,8.5,10.3,10.95],warp=x=>{let i=0;while(i<5&&x>BB[i+1])i++;return BA[i]+(x-BB[i])*(BA[i+1]-BA[i])/(BB[i+1]-BB[i])};
const power=t=>{const q=P(t,2.15,3.5);return q*q*(3-2*q)};
const polyAt=(p,f)=>{const n=p.length-1,q=f*n,i=min(n-1,q|0),r=q-i;return[lerp(p[i][0],p[i+1][0],r),lerp(p[i][1],p[i+1][1],r)]};
const gauge=(t,yC)=>{const p=power(t),drop=false,j=(p*p*5+(drop?9:0)+(t>3.44&&t<3.56?8:0))*u*SH,inn=out(P(t,2.08,2.26)),lock=io(P(t,3.52,3.68));
  g.save();g.translate(W/2+rnd(j,-j),yC+rnd(j,-j));g.scale(1,max(.01,inn));const a=min(H*.33,W*.3)*(1+lock*.5),b=a*1.32,al=clamp(inn)*(1-lock);
  // light the machine makes
  g.globalCompositeOperation='lighter';const fk=drop?rnd(.5):1-rnd(.12)*(1-p*.6);const dm=1-.62*lock;g.globalAlpha=clamp(p*p*.7*fk*dm);let q=b*(1.6+p*1.6);g.drawImage(GLOW,-q,-q*.62,q*2,q*1.24);g.globalAlpha=clamp((p-.3)*1.1*fk);q=W*(.3+.5*p*p);g.drawImage(GLOW,-q,-a*.1*(.4+p),q*2,a*.2*(.4+p));g.globalCompositeOperation='source-over';
  const path=(k,ch)=>{const A=a*k,B=b*k-a*k+a*k,C=ch;return[[0,A],[(B-C)*.5,A],[B-C,A],[B,A-C],[B,0],[B,-A+C],[B-C,-A],[(B-C)*.5,-A],[0,-A]]};
  const o1=path(1,a*.34),i1=path(.84,a*.29),o2=path(.79,a*.275),i2=path(.765,a*.268),N=32;
  if(al>.01){for(const s of[-1,1])for(let i=0;i<N;i++){const f0=(i+.1)/N,f1=(i+.9)/N,on=p*N>i+.02,edge=p*N-i<1.6&&on,[ax,ay]=polyAt(o1,f0),[bx,by]=polyAt(o1,f1),[cx,cy]=polyAt(i1,f1),[dx,dy]=polyAt(i1,f0),hot=i/N>.86,gone=drop&&rnd()<.4;
      fillP([s*ax,ay,s*bx,by,s*cx,cy,s*dx,dy],on?(edge||t>3.5?HOT:hot?RUST:AMB):INK,al*(on?(gone?.15:.55+.45*(i/N)*1):.09));
      if(i%8===0||i===N-1){const z=i===N-1?1:i/N,[ex,ey]=polyAt(o2,z),[hx,hy]=polyAt(i2,z);if(i)line(s*ex,ey,s*hx*.955,hy*.955,INK,2*u,.6*al)}}
    g.globalAlpha=.3*al;g.strokeStyle=INK;g.lineWidth=1.2*u;poly(g,[...o2.flat(),...[...o2].reverse().map(([x,y])=>[-x,y]).flat()]);g.stroke()}
  // the eye bar: dark glass, filament, then white
  const seam=io(P(t,3.54,3.69)),bw=lerp(b*.5,W*.2,seam),bh=lerp(a*.17,1.6*u,seam),c=bh*.4,box=(w,h,c)=>[-w+c,-h,w-c,-h,w,-h+c,w,h-c,w-c,h,-w+c,h,-w,h-c,-w,-h+c],yb=lerp(-a*.2,0,seam);g.translate(0,yb);
  if(seam<.6){fillP(box(bw+7*u,bh+7*u,c+4*u),INK,.13*al);fillP(box(bw+3*u,bh+3*u,c+2*u),'#0c0907',al)}
  const lit=drop?rnd(.35):p;fillP(box(bw,bh,c),'#5b2410',clamp(lit*3)*.9);fillP(box(bw*.985,bh*.86,c*.8),AMB,clamp(lit*1.7-.25));fillP(box(bw*.96,bh*.62,c*.6),HOT,clamp(lit*2-.8));if(p<.5)rect(-bw*.9*clamp(P(t,2.08,2.2)*1),-1.4*u,bw*1.8*P(t,2.08,2.2),2.8*u,AMB,.8*(1-p*2));
  if(p>.25&&seam<.5){for(let i=0;i<7;i++)rect(-bw,-bh+(i+.5)*bh*2/7,bw*2,1.2*u,'#401a0b',.35*(1-seam*2))}
  g.translate(0,-yb);
  if(al>.02){const n=Math.round(p*100),z=a*.4;text(String(n),-a*.02,a*.42,z,drop?RUST:p>=1?HOT:INK,al,'right',700,-.01,0);text('REACTOR',a*.08,a*.42-z*.42,z*.27,INK,.75*al,'left',600,.05,0);text(drop?'STALL':t>=3.5?'HOLDING':'SPOOLING',a*.08,a*.42,z*.33,drop?RUST:AMB,al*(drop&&rnd()<.3?.3:1),'left',700,.03,0)}
  g.restore()};
// arm schematic: groups light in turn. Polygons are solid parts, the lone pairs in `l` are detail lines
const LIMB=[{p:[[-32,-82,8,-88,24,-78,26,-54,12,-44,-28,-44,-36,-58]],l:[-26,-74,4,-78,4,-78,14,-70,14,-70,14,-56,-26,-62,14,-62]},
  {p:[[-26,-41,-16,-41,-16,-8,-26,-8],[8,-41,18,-41,18,-8,8,-8],[-9,-41,2,-41,2,-24,-9,-24],[-6,-24,-1,-24,-1,-8,-6,-8]],l:[]},
  {p:[[-28,-5,18,-5,27,10,26,40,14,54,-22,54,-35,42,-36,12]],l:[-22,8,8,8,-22,15,8,15,-22,22,8,22,-22,29,8,29,-28,42,18,42]},
  {p:[[-16,57,6,57,6,62,-16,62],[-24,65,14,65,15,80,-22,80],[-23,83,-15,83,-13,98,-19,100],[-13,83,-5,83,-4,102,-10,103],[-3,83,5,83,5,101,-1,102],[7,83,14,83,13,96,8,97],[17,66,24,72,24,86,19,90]],l:[]}];
const RAM=[[33,-2,46,-2,46,36,33,36]],BLADE=[36,-30,46,-22,50,10,48,56,38,88,33,60];
const armCheck=(t,t0,side)=>{const k=P(t,t0,t0+.5),a=P(t,t0,t0+.05)*(1-P(t,5.5,5.64));if(a<=0)return;const s=1.75*u,hw=62*s,x=side<0?46*u+hw:W-46*u-hw,y=H-(46*u+112*s),f=side<0?-1:1,q0=out(P(t,t0,t0+.14));g.save();g.translate(x,y+(1-q0)*26*u);
  g.globalAlpha=.5*a;g.fillStyle=BLK;poly(g,[-62,-100,46,-100,62,-84,62,112,-62,112].map((v,i)=>v*s*(i%2?1:-f)));g.fill();
  for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const e=(1-q0)*30*u,hx=p*(hw+e),hy=(q<0?-100:112)*s+q*e;if(q<0&&p===-f)continue;g.globalAlpha=a;g.strokeStyle=INK;g.lineWidth=2*u;g.beginPath();g.moveTo(hx-p*20*u,hy);g.lineTo(hx,hy);g.lineTo(hx,hy-q*20*u);g.stroke()}
  g.save();g.translate(-5*f*s,0);g.scale(s*f,s);
  LIMB.forEach((L,i)=>{const q=P(k,i*.15,i*.15+.06),fl=1-P(k,i*.15+.06,i*.15+.34);for(const p of L.p){if(q)fillP(p,fl>.02?HOT:INK,a*(.16+.8*fl));g.globalAlpha=a*(.3+.65*q);g.strokeStyle=INK;g.lineWidth=1.7*u/s;poly(g,p);g.stroke()}for(let j=0;j<L.l.length;j+=4)line(L.l[j],L.l[j+1],L.l[j+2],L.l[j+3],INK,1.3*u/s,a*.5*q)});
  const e=back(P(k,.64,.8));if(side<0){for(const p of RAM){fillP(p,AMB,a*.28);g.globalAlpha=a;g.strokeStyle=AMB;g.lineWidth=2*u/s;poly(g,p);g.stroke()}const z=36+e*26;rect(37,36,5,z-34,AMB,a);fillP([31,z,48,z,48,z+18,44,z+22,35,z+22,31,z+18],AMB,a)}
  else if(k>.6){g.save();g.translate((1-e)*16,(1-e)*-22);fillP(BLADE,AMB,a*.8);line(41,-20,42,70,BLK,1.6*u/s,a*.6);g.restore()}g.restore();
  const tx=side<0?hw+16*u:-hw-16*u,al=side<0?'left':'right';text(side<0?'LEFT ARM':'RIGHT ARM',tx,112*s-30*u,30*u,INK,a,al,700,.03);text(k<.7?'· · ·':side<0?'Ram loaded':'Guard locked',tx,112*s-2*u,24*u,k<.7?INK:AMB,a,al,600,.01);g.restore()};
const shutter=t=>{ // opening distance of one side in H: jolt, hold, slide to the outer plate, clunk, both go
  const a=.014*back(P(t,3.76,3.84)),b=.286*io(P(t,3.92,4.14)),c=.32*P(t,4.17,4.5)**1.7;return a+b+c};
const seamLight=(k,a)=>{const S=seamPts(),r=W*lerp(.14,.51,k);g.save();g.beginPath();g.rect(W/2-r,0,r*2,H);g.clip();g.lineJoin='miter';for(const[w,c,al]of[[26,AMB,.1],[11,AMB,.28],[4,HOT,1]]){g.globalAlpha=al*a;g.strokeStyle=c;g.lineWidth=w*u;g.beginPath();S.forEach(([x,y])=>g.lineTo(x,y));g.stroke()}g.restore()};
const motes=(()=>{const r=seeded(5);return Array.from({length:46},()=>[r(),r(),r(),r()])})();
const drawBoot=t=>{const yC=H*(.5-.036);
  if(t<3.72){rect(0,0,W,H,'#050403');const p=power(t),dr=false;
    if(t>2.1){const L=clamp(p*1.05)*(dr?rnd(.5):1-rnd(.08));if(L>.01){const j=(p>.5?rnd(1,-1)*p*1.5*u:0)*SH;drawBlades(0,0,L*.92,.16*p,j);g.globalAlpha=1;const q=max(W*.78,H*.95)*(1.05+.25*p);g.fillStyle='#060504';if(W/2-q>0){g.fillRect(0,0,W/2-q,H);g.fillRect(W/2+q,0,W,H)}g.drawImage(FOCUS,W/2-q,yC-q*.8,q*2,q*1.6);if(yC+q*.8<H)g.fillRect(0,yC+q*.8,W,H)}}
    if(t>.35){const c=t-.35,k=out(P(t,.35,.44)),al=.34+.66*Math.exp(-c*9),fl=c<.3&&rnd()<.25?.4:1,o=1-P(t,.5,.62);if(o>0){g.globalCompositeOperation='lighter';g.globalAlpha=.5*al*fl*o;g.drawImage(GLOW,W/2-W*.62*k,yC-70*u*al,W*1.24*k,140*u*al);g.globalCompositeOperation='source-over';rect(W/2-W*.5*k,yC-1.1*u,W*k,2.2*u*(1+al),HOT,al*fl*o)}}
    if(t>.46)selfTest(t,yC);if(t>2.08)gauge(t,yC);noise(0,0,W,H,.05+.05*(dr?1:0),1.8);scans(.16);
    if(t>3.6)seamLight(io(P(t,3.6,3.69)),1)
  }else{
    const d=shutter(t)*H,db=shutter(t-.035)*H,ex=(1-P(t,4,5.05))**1.6;
    g.globalAlpha=clamp(ex*1.02)*lerp(.6,1,FL);if(ex>.004)g.drawImage(BLOOM,-W*.15,-H*.15,W*1.3,H*1.3);
    // sensor finds its feet: grain, two rolling bars, torn lines
    const s=1-P(t,3.9,5.3);if(t>3.8){noise(0,0,W,H,.3*s*s*(1-ex*.75),2.2);const r=(t*1.15%1)*H*1.3-H*.2,r2=(t*1.9%1)*H*1.3-H*.2;rect(0,r,W,H*.16,BLK,.3*s*(1-ex*.6));rect(0,r+H*.16,W,2*u,INK,.55*s);rect(0,r2,W,H*.04,INK,.16*s);if(s>.12)for(let i=0;i<5;i++)rect(0,rnd(H),W,rnd(3,1)*u,rnd()<.5?INK:BLK,.5*s);scans(.2*s*(1-ex*.6))}
    if(t<4.6){const jl=t<3.9||(t>4.13&&t<4.24)?rnd(1,-1)*3.5*u*SH:0,lit=clamp(P(t,3.74,3.84)*.72+d/H*.9);drawBlades(d,db,1,lit,jl);
      // light pouring through the gap onto the housing, and grit shaken loose
      const w=P(t,3.76,3.84)*(1-P(t,3.95,4.3));if(w>0){g.globalCompositeOperation='lighter';g.globalAlpha=.34*w;const h=H*(.2+d/H*2);g.drawImage(GLOW,-W*.9,H*.49-h,W*2.8,h*2);g.globalCompositeOperation='source-over'}
      for(const[a,b,c,e]of motes){const q=t-3.76-c*.2;if(q<0)continue;const x=a*W+(e-.5)*60*u*q,y=yAt(seamPts(),a*W)-d*.6*b+(b-.3)*60*u*q+500*u*q*q,z=(1+e*2.6)*u;rect(x,y,z,z,e>.5?HOT:'#2a1b10',.8*(1-P(q,.3,.75)))}}
    if(t<3.82)seamLight(1,1-P(t,3.76,3.82));
    armCheck(t,4.6,-1);armCheck(t,5,1);
    if(t>5.6){const f=(1-P(t,5.6,5.95))**2;rect(0,0,W,H,'#ffe9c8',.6*f*FL);g.globalCompositeOperation='lighter';g.globalAlpha=f;g.drawImage(GLOW,-W*.4,yC-H*.12*f,W*1.8,H*.24*f);g.globalCompositeOperation='source-over'}}};
const drawOff=t=>{const a=P(t,0,.8),c=io(P(t,.95,1.28)),l=P(t,1.3,1.85);
  if(t<.95){noise(0,0,W,H,.12+.5*a*(rnd()<.7?1:.5),2.4);rect(0,0,W,H,BLK,.55*a);const r=(t*2.2%1)*H*1.2-H*.1;rect(0,r,W,H*.1,BLK,.6);for(let i=0;i<4;i++)noise(0,rnd(H),W,rnd(H*.08,H*.01),.8,3);tear((.6+a)*SH+.05,4+(a*6|0));
    if(t>.15){const s=min(66*u,W*.1);text('SIGNAL LOST',W/2+rnd(3,-3)*u*SH,H*.5+s*.3,s,HOT,rnd()<.85?1:.5,'center',700,.06)}}
  else{const h=lerp(H*.5,1.4*u,c),y=H/2;if(c<1){noise(0,y-h,W,h*2,.8,2.4);rect(0,y-h,W,h*2,HOT,.4+.55*c)}rect(0,0,W,y-h,'#030202');rect(0,y+h,W,y,'#030202');if(c>=1){rect(0,y-h,W,h*2,'#030202');const w=W*.5*(1-out(l));if(l<1){g.globalCompositeOperation='lighter';g.globalAlpha=.8*(1-l);g.drawImage(GLOW,W/2-w*1.2-20*u,y-40*u,w*2.4+40*u,80*u);g.globalCompositeOperation='source-over';rect(W/2-w,y-1.4*u,w*2,2.8*u,HOT,1-l*.6)}}}};

// ---------- frame
let darkA=0,darkL='',darkT=0,darkHold=false;
const EV=[[3.7,'shutters'],[4.6,'armL'],[5,'armR'],[5.6,'online']];
const setFeed=o=>{if(cGlass._o!==o){cGlass._o=o;cGlass.style.opacity=o}};
const fit=()=>{const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight,d=min(window.devicePixelRatio||1,1.5);if(w===W&&h===H&&d===D&&grainPat)return;W=w;H=h;D=d;u=clamp(min(W/1600,H/900),.66,1.7);cLive.width=W*D;cLive.height=H*D;grainPat=g.createPattern(grain,'repeat');scanPat=g.createPattern(scan,'repeat');drawGlass();paintCracks();bakeSoon();if(boot)bakeAll()};
const endBoot=()=>{const b=boot;boot=null;rev=1;b.done()};
const frame=dt=>{fit();const t=boot?warp(now()-boot.t0):0;if(fx.tear>.12||off&&now()-off.t0<.95||boot&&boot.skip==null&&t>=5.6&&t<5.72)beginTear();try{draw(dt)}finally{if(cuts)endTear()}};
const draw=dt=>{T+=dt;g.setTransform(D,0,0,D,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
  cine+=((cineOn?1:0)-cine)*min(1,dt*7);if(abs(cine-(cineOn?1:0))<.004)cine=cineOn?1:0;
  if(boot){let t=warp(now()-boot.t0);if(boot.skip!=null){const q=now()-boot.skip;t=max(boot.at,5.6)+q/.22*(6.2-max(boot.at,5.6))}
    for(;boot.e<EV.length&&t>=EV[boot.e][0];boot.e++)if(boot.skip==null||EV[boot.e][1]==='online')try{boot.on&&boot.on(EV[boot.e][1])}catch(e){console.error(e)}
    if(!boot)return;setFeed(t>3.72?1:0);if(t>=6.2){endBoot()}else{drawBoot(t);if(t>5.6){rev=P(t,5.6,6.15);overlay(dt,rev);if(boot.skip==null&&t<5.72)tear(.5*SH*(1-P(t,5.6,5.72)),3);effects(dt)}return}}
  if(off){const q=now()-off.t0,t=q<2.1?q*.945/2.1:.95+(q-2.1)*.75;if(t<.95)overlay(dt,1);drawOff(t);if(q>3.5){const cb=off.cb;off=null;visible=false;darkA=1;darkT=T;darkL='SIGNAL LOST';cCrack.style.opacity=0;setFeed(0);cb&&cb()}return}
  setFeed(visible?1:0);overlay(dt,1);if(darkA>.002){rect(0,0,W,H,'#030202',darkA);if(darkL)text(darkL,W/2,H*.47,min(44*u,W*.08),INK,.6*P(T,darkT+.2,darkT+1)*(1-(darkHold?0:P(T,darkT+2,darkT+3.2))),'center',600,.14,0)}if(drops.length)drawDrops(dt);for(const m of marks){drawMark(m);m.t+=dt}marks=marks.filter(m=>m.t<.25);effects(dt)};
// keeps boot and shutdown running when the game is not calling update()
const loop=()=>{raf=0;if(!boot&&!off)return;const n=now();if(n-lastUp>.12)frame(clamp(n-lastFrame,.001,.05)),lastFrame=n;raf=requestAnimationFrame(loop)};
const kick=()=>{lastFrame=now();if(!opts.now&&!raf)raf=requestAnimationFrame(loop)};

const api={
  boot(on){if(boot)endBoot();api.reset();fit();bakeAll();return new Promise(done=>{boot={t0:now(),on,done,e:0,skip:null};rev=0;setFeed(0);frame(.001);kick()})},
  skipBoot(){if(boot&&boot.skip==null){boot.at=warp(now()-boot.t0);if(boot.at<6)boot.skip=now()}},
  update(dt,s){if(s)Object.assign(S,s);lastUp=lastFrame=now();frame(clamp(dt||0,0,.1))},
  hurt(k=1,dirX=0){hit={t:.32,k,d:clamp(dirX,-1,1)};vx-=dirX*760*k*u*SH;vy+=rnd(420,-420)*k*u*SH+140*k*u*SH;vr+=(-dirX*.9+rnd(.5,-.5))*k*SH;vz+=.9*k*SH;fx.tear=max(fx.tear,.45+.4*k);fx.noise=max(fx.noise,.4*k);addCrack(k,dirX)},
  land(k=1,x=.5,y=.5,kind='body'){const n=kind==='head'?22:kind==='arm'?11:16,a0=rnd(2*PI),s=[];if(kind==='block')for(let i=0;i<9;i++)s.push({l:rnd(1,.35),b:rnd(.75,.05),c:rnd()<.5});else for(let i=0;i<n;i++)s.push({a:a0+i/n*2*PI+rnd(.3,-.3),l:i%4?rnd(.7,.28):rnd(1.3,.9),w:rnd(.02,.008),c:rnd()<.4});
    marks.push({t:0,k:clamp(k,.4,2),x,y,kind,s,a:rnd(.5,-.5)});if(marks.length>4)marks.shift();const b=kind==='block';vz-=(b?.35:.85)*k*SH;vy+=(b?60:-190)*k*u*SH;vx+=(b?260:rnd(120,-120))*k*u*SH;vr+=(b?.35:rnd(.25,-.25))*k*SH},
  splat(k=1){bakeAll();k=clamp(k,.3,2);const m=2+Math.round(k),a0=rnd(2*PI); // thrown outward from near the middle, which itself stays clear
    for(let i=0;i<m;i++){const a=a0+i/m*2*PI+rnd(.4,-.4),q=rnd(.3,.17),x=W*(.5+cos(a)*q),y=H*(.46+sin(a)*q*1.1),z=rnd(1.25,.75)*u*(.75+k*.25),t=Math.atan2(sin(a)*H,cos(a)*W)+rnd(.5,-.5);drops.push({c:blades.sprays[(i+rnd(4)|0)%4],x,y,a:t,z,f:rnd()<.5?-1:1,t:0});
      for(let j=rnd(3,1)|0;j--;){const f=rnd(70,-20)*z;drops.push({x:x+cos(t)*f,y:y+sin(t)*f+4*u,w:rnd(2.6,1.1)*u,l:rnd(.26,.06)*H,d:rnd(.9,.2),z:rnd(3,1.5),j:rnd(6),t:0})}}
    if(drops.length>40)drops.splice(0,drops.length-40)},
  message(t,sec=1.8,sub=''){msg=t?{a:String(t).toUpperCase(),b:sub||'',d:max(.4,sec),t:0}:null},
  prompt(k,t=''){if(k==null){if(pmt)pmt.end=1;return}if(pmt&&!pmt.end&&pmt.k===String(k)&&pmt.a===t)return;pmt={k:String(k),a:t,t:0,e:pmt?pmt.e:0}},
  glitch(k=.5){fx.tear=max(fx.tear,k);fx.noise=max(fx.noise,k)},
  warn(b){warnOn=!!b},cinematic(b){cineOn=!!b},
  repair(){cracks=[];paintCracks()},
  offline(cb){if(boot)endBoot();msg=null;pmt=null;off={t0:now(),cb};kick()},
  show(b){visible=!!b;cCrack.style.opacity=b?1:0},
  // how dark the picture is (0 to 1), with an optional line of text; used while there is no signal
  dark(a,label,hold){darkA=a;if(label!==undefined){darkL=label;darkT=T;darkHold=!!hold}},
  reset(){off=null;darkA=0;darkL='';cine=0;cineOn=warnOn=false;zero();S={...DEF};visible=true;rev=1;cCrack.style.opacity=1;api.repair()},
  // optional: hand over the game's WebGL canvas (update() must run right after render()) so tearing shifts the real picture too
  setSource(c){source=c},
  destroy(){cancelAnimationFrame(raf);clearTimeout(bakeT);[style,cGlass,cCrack,cLive].forEach(e=>e.remove())}};
fit();return api};
