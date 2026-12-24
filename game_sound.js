// All sound for the mech brawler, synthesised with WebAudio. Defines one global: makeSound().
// How it works: start() bakes a small bank of raw material once (steel plates ringing, crunch, debris,
// tearing metal, wet crunch...) by modal synthesis in plain JS. Every sound then layers a few pitched,
// filtered, randomised copies of that bank with sub-bass sweeps, so no two hits are the same.
// Signal path: voices -> sfx / hot (saturated) -> sum -> compressor -> soft clipper -> volume.
//              continuous cockpit bed -> power -> duck (on hits) -> slow-motion filter -> sum.
// makeSound(ctxFactory): the optional argument supplies the context (an OfflineAudioContext in tests).
const makeSound=(ctxFactory)=>{
  const TAU=Math.PI*2, R=(a,b)=>a+Math.random()*(b-a), clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const num=(x,d,a,b)=>clamp(Number.isFinite(x)?x:d,a,b);
  const MAX_VOICES=48;                                  // drop new sounds beyond this (or if the clock is frozen)
  let ctx=null, sr=48000, B=null, N=null, bed=null, bootV=null, paused=false, muted=false, vol=.9, slowX=1, lastPick={};
  const voices=new Set();

  // ---------- baking: raw material ----------
  // ring: add decaying sine partials [freq, amp, t60] into `o` from sample `at`
  const ring=(o,at,modes)=>{ at|=0;
    for(const [f,amp,t60] of modes){ if(f>sr*.45) continue;
      const w=TAU*f/sr, r=Math.exp(-6.9/(t60*sr)), c=2*r*Math.cos(w), d=r*r, ph=R(0,TAU), end=Math.min(o.length,at+(t60*1.2*sr|0));
      let y0=Math.sin(ph-w)*amp/r, y1=Math.sin(ph)*amp;
      for(let i=at;i<end;i++){ o[i]+=y1; const y=c*y1-d*y0; y0=y1; y1=y; } } };
  // grain: a burst of noise through one resonance
  const grain=(o,at,len,amp,f,bw)=>{ at|=0; const n=len*sr|0, r=Math.exp(-Math.PI*bw/sr), c=2*r*Math.cos(TAU*f/sr), d=r*r, g=amp*Math.sqrt(1-r)*2; let a=0,b=0;
    for(let i=0;i<n&&at+i<o.length;i++){ const y=c*a-d*b+R(-1,1)*g*(1-i/n)**2; b=a; a=y; o[at+i]+=y; } };
  const norm=(o,p=.95)=>{ let m=1e-9; for(const v of o) m=Math.max(m,Math.abs(v)); for(let i=0;i<o.length;i++) o[i]*=p/m; return o; };
  const fadeEnd=(o,s=.05)=>{ const n=s*sr|0; for(let i=0;i<n;i++) o[o.length-1-i]*=i/n; return o; };
  const loopify=(o,s=.15)=>{ const n=s*sr|0, L=o.length-n; for(let i=0;i<n;i++){ const g=i/n; o[i]=o[i]*Math.sqrt(g)+o[L+i]*Math.sqrt(1-g); } return o.slice(0,L); };
  const buf=(...ch)=>{ const b=ctx.createBuffer(ch.length,ch[0].length,sr); ch.forEach((c,i)=>b.copyToChannel(c,i)); return b; };
  const arr=s=>new Float32Array(s*sr|0), dirty=o=>{ norm(o,2.4); for(let i=0;i<o.length;i++) o[i]=Math.tanh(o[i]); return o; }, many=(n,fn)=>Array.from({length:n},()=>buf(norm(fadeEnd(fn()))));

  // a big armour plate: 2D plate modes, slightly split so they beat, high ones dying first
  const plate=()=>{ const o=arr(2.4), f0=R(64,112), asp=R(1.15,1.6), modes=[];
    for(let m=1;m<7;m++) for(let n=1;n<7;n++){ const f=f0*(m*m+(n*asp)**2)/(1+asp*asp)*R(.97,1.03), a=R(.25,1)/(1+(f/800)**1.15), t=R(.6,1.25)*2/(1+f/600);
      modes.push([f,a,t],[f*R(1.002,1.009),a*.7,t*.9]); }
    for(let i=0;i<10;i++) modes.push([R(2200,7000),R(.05,.2),R(.04,.22)]);
    ring(o,0,modes); return dirty(o); };
  // loose bits of metal bouncing to rest
  const debris=()=>{ const o=arr(2);
    for(let p=0;p<11;p++){ const big=p<4, f=big?R(260,800):R(900,3600), sh=[1,R(1.45,1.75),R(2.2,2.9),R(3.3,4.3)]; let t=R(0,big?.35:.8), gap=R(.1,.27), a=big?1:R(.25,.6);
      while(a>.05&&t<1.8){ ring(o,t*sr,sh.map((s,i)=>[f*s*R(.995,1.005),a*R(.4,1)/(1+i*.6),(big?.3:.16)/(1+i*.4)*R(.7,1.2)])); grain(o,t*sr,.006,a*.5,f*2,1500); t+=gap; gap*=R(.55,.75); a*=R(.45,.65); } }
    return o; };
  // armour crumpling: a dense pile of short resonant noise grains, thinning out
  const crunch=()=>{ const o=arr(.8);
    for(let i=0;i<120;i++){ const t=.62*Math.random()**2.1, a=R(.3,1)*(1-t)**2; grain(o,t*sr,R(.005,.04),a,R(180,2600)*(1-t*.5),R(120,900)); if(i%4===0) ring(o,t*sr,[[R(200,1500),a*.35,R(.03,.12)],[R(700,2800),a*.2,R(.02,.08)]]); }
    return dirty(o); };
  const glass=()=>{ const o=arr(1); for(let i=0;i<55;i++){ const t=.75*Math.random()**2; ring(o,t*sr,[[R(2300,5000),R(.2,1)*(1-t),R(.03,.16)],[R(4500,9500),R(.1,.7)*(1-t),R(.02,.1)]]); } grain(o,0,.03,1.5,4200,3500); return o; };
  // electrical arcing: clustered clicks
  const crackle=()=>{ const o=arr(2); let on=0; for(let i=0;i<o.length;i++){ if(i%600===0) on=Math.random()<.45?R(.0015,.02):.0003; if(Math.random()<on){ const a=R(-1,1)**3, n=R(4,40)|0; for(let j=0;j<n&&i+j<o.length;j++) o[i+j]+=a*(j%2?-1:1)*(1-j/n)*R(.4,1); } } return o; };
  // stick-slip friction: irregular slips exciting a bank of resonances. Fast + high = tearing, slow + low = groaning
  const slip=(sec,rate,wander,lo,hi,count,bw,hiss)=>{ const o=arr(sec+.15), L=o.length, ex=new Float32Array(L); let ph=0, lr=0, target=0, amp=1;
    for(let i=0;i<L;i++){ if(i%4000===0){ target=R(-wander,wander); amp=R(.35,1); } lr+=(target-lr)*.0003; ph+=rate*Math.exp(lr)/sr; if(ph>1){ ph-=R(.75,1.25); ex[i]=R(.4,1)*amp; } ex[i]+=R(-1,1)*hiss*amp; }
    for(let m=0;m<count;m++){ const f=lo*(hi/lo)**((m+R(0,.9))/count), b=bw*R(.6,1.5)*(1+f/2500), r=Math.exp(-Math.PI*b/sr), c=2*r*Math.cos(TAU*f/sr), d=r*r, g=R(.3,1)*Math.sin(TAU*f/sr); let y0=0,y1=0;
      for(let i=0;i<L;i++){ const y=c*y1-d*y0+ex[i]*g; y0=y1; y1=y; o[i]+=y; } }
    return buf(norm(loopify(dirty(o)))); };
  // flesh, cloth and bone
  const wet=()=>{ const o=arr(.9); let lp=0,lp2=0,cut=.1,am=0,ta=1;
    for(let i=0;i<o.length;i++){ const t=i/sr; if(i%900===0){ cut=R(.03,.24); ta=R(.1,1); } am+=(ta-am)*.004; lp+=(R(-1,1)-lp)*cut; lp2+=(lp-lp2)*cut; o[i]=lp2*am*4.5*Math.exp(-t*4.5); }
    for(let i=0;i<46;i++){ const t=.6*Math.random()**1.5, n=R(.008,.04)*sr|0, f=R(140,620), up=R(1.4,3), a=R(.08,.4)*(1-t); let p=0; for(let j=0;j<n;j++){ const u=j/n; p+=TAU*f*up**u/sr; o[(t*sr|0)+j]+=Math.sin(p)*a*Math.sin(Math.PI*u); } }
    for(let i=0;i<9;i++){ const t=R(0,.24)*sr; grain(o,t,.007,R(.7,1.5),R(900,2600),500); ring(o,t,[[R(600,1100),.35,.03],[R(1500,2600),.3,.02]]); }
    return o; };
  // reverb: a concrete yard, bright early slaps then a darkening tail
  const impulse=()=>buf(...[0,1].map(()=>{ const o=arr(1.9); let l=0; for(let i=0;i<o.length;i++){ const t=i/sr; l+=(R(-1,1)-l)*(.05+.6*Math.exp(-t*5)); o[i]=l*Math.exp(-t*3.7)*Math.min(1,t/.012); }
    for(let i=0;i<9;i++) o[R(.008,.09)*sr|0]+=R(-.7,.7); return fadeEnd(o,.3); }));
  // human voice: glottal pulses (LF shape) + breath through five cascaded formants. f0/form/env are functions of 0..1
  const LF=Float32Array.from({length:1025},(_,i)=>Math.exp(2.2*i/1024)*Math.sin(Math.PI*1.25*i/1024)*.17);
  const VOW={a:[820,1250,2650],e:[620,1750,2600],u:[480,1050,2450],h:[600,1450,2500]};
  const speak=(sec,f0,form,env,breath,rough)=>{ const n=sec*sr|0, o=new Float32Array(n), co=new Float64Array(15), z=new Float64Array(10), bw=[130,140,190,280,350]; let ph=0, amp=1, odd=0, jit=0, growl=0, f=200, br=0, x1=0;
    for(let i=0;i<n;i++){ const u=i/n;
      if(i%48===0){ jit=jit*.9+R(-1,1)*(.006+.022*rough); growl=growl*.97+R(-1,1)*.12*rough; f=f0(u)*(1+jit); br=breath(u); const F=[...form(u),3500,4400]; for(let m=0;m<5;m++){ const C=-Math.exp(-TAU*bw[m]/sr), Bc=2*Math.exp(-Math.PI*bw[m]/sr)*Math.cos(TAU*F[m]/sr); co[3*m]=1-Bc-C; co[3*m+1]=Bc; co[3*m+2]=C; } }
      ph+=f/sr; if(ph>=1){ ph-=1; odd^=1; amp=(R(.85,1)-(odd?rough*R(.2,1):0))*(1+growl); }
      const p=ph/.6; let x=(p<1?LF[p*1024|0]*amp:0)*(1-br)+R(-1,1)*br*(p<1?.5:.25);
      const x0=x; x-=.8*x1; x1=x0;                                                                        // shouted voices are bright
      for(let m=0;m<5;m++){ const y=co[3*m]*x+co[3*m+1]*z[2*m]+co[3*m+2]*z[2*m+1]; z[2*m+1]=z[2*m]; z[2*m]=y; x=y; }
      o[i]=x*env(u); }
    return buf(norm(fadeEnd(dirty(o),.01))); };
  const mix=(a,b,x)=>a.map((f,i)=>f+(b[i]-f)*x);
  const gaspBuf=()=>speak(.42,u=>250+90*u,u=>VOW.h.map(f=>f*(1+.12*u)),u=>Math.min(1,u*5)*Math.min(1,(1-u)*4)*(.4+.6*u),()=>.96,0);
  // a man screaming into his helmet mic. What makes a scream sound like one is roughness: the voice shudders 40 to 90 times a second, the folds slip into half speed, and air tears
  // through it. No vibrato, that turns it into singing. Pitch jumps up fast, wanders, breaks, and falls apart as the air runs out
  const screamBuf=sec=>{ const n=sec*sr|0, o=new Float32Array(n), top=R(430,520), brk=R(.42,.62), bl=R(.07,.13), cut=R(.8,.9), F=[R(880,1000),R(1420,1600),R(2650,2900),3700,4700], bw=[190,210,300,420,520], co=[], z=new Float64Array(10), SH=1.12;
    let ph=0, am=0, amF=R(48,66), wan=0, to=0, sub=0, jit=0, x1=0, amp=1, odd=0, hop=1;
    for(let i=0;i<n;i++){ const u=i/n, s=i/sr;
      if(i%64===0){ if(R(0,1)<.016) to=R(-.09,.09); wan+=(to-wan)*.03; jit=jit*.85+R(-1,1)*.016; amF+=R(-2,2); amF=clamp(amF,42,88); const inB=u>brk&&u<brk+bl; sub+=((inB||u>cut?.75:.22+.2*Math.sin(s*9+top))-sub)*.05;
        const open=clamp(s/.09,0,1), k=.62+.38*open-.12*clamp((u-.75)/.25,0,1); for(let m=0;m<5;m++){ const f=F[m]*(m<2?k:1)*SH, C=-Math.exp(-TAU*bw[m]/sr), Bc=2*Math.exp(-Math.PI*bw[m]/sr)*Math.cos(TAU*f/sr); co[3*m]=1-Bc-C; co[3*m+1]=Bc; co[3*m+2]=C; } }
      hop+=((u>brk&&u<brk+bl?1.24:u>cut?.86:1)-hop)*(u>brk+bl?.0006:.003);                                      // the voice cracks upward and slides back, it doesn't switch
      const rise=1-Math.exp(-s/.045), f0=top*(.5+.5*rise)*(1-.42*clamp((u-.6)/.4,0,1)**1.5)*hop*(1+wan+jit);
      ph+=f0/sr; if(ph>=1){ ph-=1; odd^=1; amp=(1-(odd?sub*R(.5,1):0))*R(.82,1); }
      am+=amF/sr; const rough=1-(.38+.3*sub)*(.5+.5*Math.sin(TAU*am))**1.5, p=ph/.55, air=.16+.3*sub+.4*clamp((u-.82)/.18,0,1);
      let x=(p<1?LF[p*1024|0]*amp*(1-air*.7):0)+R(-1,1)*air*(p<1?.34:.14); x=Math.tanh(x*3.2)*.5; const x0=x; x-=.86*x1; x1=x0;                       // pushed hard: bright, clipped
      for(let m=0;m<5;m++){ const y=co[3*m]*x+co[3*m+1]*z[2*m]+co[3*m+2]*z[2*m+1]; z[2*m+1]=z[2*m]; z[2*m]=y; x=y; }
      o[i]=x*rough*Math.min(1,s/.025)*Math.min(1,(sec-s)/.12)*(1-.35*u); }
    return buf(norm(fadeEnd(dirty(o),.02))); };
  const bake=()=>{ const w=arr(2), br=arr(4.2); for(let i=0;i<w.length;i++) w[i]=R(-1,1); let l=0; for(let i=0;i<br.length;i++) br[i]=l=l*.995+R(-1,1)*.1;
    return { white:buf(w), brown:buf(norm(loopify(br))), plate:many(6,plate), debris:many(4,debris), crunch:many(5,crunch), glass:many(2,glass), wet:many(3,wet), crackle:many(1,crackle)[0], gasp:[0,1].map(gaspBuf), scream:[0,1,2].map(()=>screamBuf(1.1)),
      tear:slip(3,150,.9,420,5200,15,45,.02), groan:slip(4,27,.8,75,950,12,9,.004) }; };

  // ---------- playing: voices, envelopes ----------
  // k-rate: recompute a moving filter once per 128 samples instead of every sample (much lighter, sounds the same)
  const kr=p=>{ p.automationRate='k-rate'; return p; };
  const gain=g=>{ const n=ctx.createGain(); n.gain.value=g; return n; };
  const curve=(fn,n=4097)=>Float32Array.from({length:n},(_,i)=>fn(i/(n-1)*2-1));
  const shaper=(fn,os)=>{ const s=ctx.createWaveShaper(); s.curve=curve(fn); s.oversample=os; return s; };
  // pick a random buffer, never the same one twice running
  const any=name=>{ const a=B[name]; let i; do i=Math.random()*a.length|0; while(i===lastPick[name]); lastPick[name]=i; return a[i]; };
  // a voice groups the nodes of one sound; when its last source ends everything is disconnected
  const voice=(o={})=>{ const {g=1,pan=0,send=.2}=o, inp=gain(g), p=ctx.createStereoPanner(), s=gain(send), v={inp,g,n:0,nodes:[inp,p,s],src:[],envs:[]};
    p.pan.value=num(pan,0,-1,1); inp.connect(p); p.connect(N.sfx); p.connect(s); s.connect(N.rev); voices.add(v); return v; };
  const free=v=>{ if(voices.delete(v)) for(const n of v.nodes) n.disconnect(); };
  const kill=(v,s=.12)=>{ const t=ctx.currentTime; for(const p of v.envs){ p.cancelAndHoldAtTime?p.cancelAndHoldAtTime(t):p.cancelScheduledValues(t); p.setTargetAtTime(0,t,s/4); } for(const n of v.src) try{ n.stop(t+s*1.5); }catch(e){} setTimeout(()=>free(v),s*1500+300); };
  // sweep: value, or [from, to, seconds, to2, seconds2]
  const sweep=(p,t,x)=>{ if(!Array.isArray(x)){ p.value=x; return; } p.value=x[0]; p.setValueAtTime(x[0],t); for(let i=1,at=t;i<x.length;i+=2) p.exponentialRampToValueAtTime(Math.max(x[i],.01),at+=x[i+1]); };
  // common tail: source -> filters -> envelope (attack a, hold h, decay d) -> voice, or the saturated bus if hot
  const run=(v,src,t,o,off)=>{ const {g=1,a=0,h=0,d=.2}=o, e=gain(0), end=t+a+h+d; let last=src;
    for(const [k,type] of [['hp','highpass'],['bp','bandpass'],['lp','lowpass']]) if(o[k]){ const f=ctx.createBiquadFilter(); f.type=type; f.Q.value=k==='bp'?(o.q||1):.7; sweep(kr(f.frequency),t,o[k]); last.connect(f); last=f; v.nodes.push(f); }
    const G=e.gain; if(a){ G.setValueAtTime(0,t); G.linearRampToValueAtTime(g,t+a); } else G.setValueAtTime(g,t); if(h) G.setValueAtTime(g,t+a+h); G.setTargetAtTime(0,t+a+h,d/6);
    last.connect(e); if(o.hot){ G.value=0; const pre=gain(v.g); e.connect(pre); pre.connect(N.hot); v.nodes.push(pre); } else e.connect(v.inp);
    v.nodes.push(src,e); v.src.push(src); v.envs.push(G); v.n++; src.onended=()=>{ if(--v.n===0) free(v); }; off===undefined?src.start(t):src.start(t,off); src.stop(end); return src; };
  const play=(v,t,b,o={})=>{ const s=ctx.createBufferSource(); s.buffer=b; sweep(s.playbackRate,t,o.rate||1); s.loop=!!o.loop; return run(v,s,t,o,o.loop?R(0,b.duration*.9):o.off||0); };
  const noise=(v,t,o)=>play(v,t,B.white,{loop:1,...o}), rumble=(v,t,o)=>play(v,t,B.brown,{loop:1,...o});
  const tone=(v,t,type,f,o)=>{ const s=ctx.createOscillator(); s.type=type; sweep(s.frequency,t,f); if(o.det) s.detune.value=o.det; return run(v,s,t,o); };
  // the bed gets out of the way of an impact, then swells back
  const duck=(t,k)=>{ const p=N.duck.gain; p.cancelScheduledValues(t); p.setTargetAtTime(clamp(1-.75*k,.12,1),t,.008); p.setTargetAtTime(1,t+.1+.12*k,.22); };

  // ---------- shared building blocks ----------
  // sub: pitch-dropping bass. The hot copy is saturated so its harmonics survive small speakers
  const sub=(v,t,g,f,d)=>{ const s=[f*2.1,f,.028,f*.52,d*.8]; tone(v,t,'sine',s,{g,a:.001,h:.03,d}); tone(v,t,'sine',s,{g:g*.5,a:.001,h:.015,d:d*.55,hot:1}); };
  const crack=(v,t,g,f)=>{ noise(v,t,{g,hp:f,d:R(.03,.05)}); noise(v,t,{g:g*.9,bp:R(380,820),q:.7,d:R(.07,.12),hot:1}); };
  // clunk: a small, quick mechanical thump used by relays, latches and joints
  const clunk=(v,t,g,f=1,lp=2400)=>{ tone(v,t,'sine',[150*f,62*f,.05],{g:g*.8,d:.13}); play(v,t,any('plate'),{g:g*.6,rate:R(1.5,1.9)*f,lp,d:.28}); noise(v,t,{g:g*.5,bp:1500*f,q:.8,d:.02}); };
  const click=(v,t,g,f)=>noise(v,t,{g,bp:f,q:1.6,d:R(.008,.016)});
  // hydraulic arm move: gear whine (rough saws, kept low) plus fluid noise
  const arm=(v,t,s,g,f)=>{ for(const m of [1,1.507]) tone(v,t,'sawtooth',[f*m,f*m*1.9,s*.45,f*m*1.25,s*.55],{g:g*.3,a:.04,h:s*.6,d:s*.5,bp:[f*3,f*6,s*.45,f*3.5,s*.55],q:1.2}); noise(v,t,{g:g*.35,a:.05,h:s*.5,d:s*.5,bp:[700,1500,s*.5,800,s*.5],q:.9}); };

  // layer mix per part struck: crack, crack freq, sub, sub freq, clang, clang pitch, clang lowpass, ring time, crunch
  const HIT={ body:[2.2,1500,.95,84,.85,.8,5200,1.5,1.9], head:[2.5,2600,.62,96,1.35,1.45,9000,1.7,1], arm:[1.7,2000,.45,92,1.1,1.15,6000,1.2,.8], block:[1.3,1100,.7,78,1.6,.62,1900,2.4,.35] };
  const impact=(k,kind,pan,t=ctx.currentTime+.002)=>{
    const [cr,cf,sb,sf,cl,cp,clp,rt,cn]=HIT[kind]||HIT.body, big=clamp((k-.5)/1.7,0,1), j=()=>R(.8,1.2), low=1-.18*big;
    const v=voice({g:.62*k**.75,pan:pan*.7,send:.3+.2*big});
    duck(t,k);
    crack(v,t,cr*j(),cf*R(.8,1.25));
    sub(v,t,sb*R(.92,1.08),sf*low*R(.9,1.12),(kind==='block'?.32:.42)+.4*big);
    play(v,t,any('plate'),{g:cl*j(),rate:cp*low*R(.86,1.16),lp:clp*j(),d:rt*(.7+.5*big)});
    play(v,t+R(.004,.022),any('plate'),{g:cl*.55*j(),rate:cp*low*R(1.25,1.8),lp:clp*j(),d:rt*.6});
    play(v,t+.003,any('crunch'),{g:cn*j(),rate:low*R(.75,1.15),lp:kind==='block'?3000:8000,d:.45+.35*big});
    if(k>.75) play(v,t+R(.1,.2),any('debris'),{g:.95*(.4+big)*j(),rate:R(.75,1.2),d:1.1+.8*big});
    if(k>1) rumble(v,t,{g:.9*big,a:.02,lp:130,d:.5+.8*big});
    if(big>.6) crack(v,t+R(.045,.07),.55,900);                                            // finisher: armour gives way a moment later
    if(kind==='head'){ play(v,t+.006,any('glass'),{g:.42*j(),rate:R(.8,1.1),d:.8}); play(v,t+R(.03,.08),B.crackle,{g:.5,off:R(0,1),hp:1800,d:.5}); }
    if(kind==='arm') play(v,t+.012,B.tear,{g:.42*j(),off:R(0,2),rate:[R(1.1,1.4),R(.7,.9),.3],hp:700,a:.015,d:.38});
    if(kind==='block') for(const m of [1,2.41]) play(v,t,any('plate'),{g:.4,rate:.95*m*R(.95,1.05),bp:R(300,420)*m,q:3,d:2});
  };

  // ---------- one-shot sounds ----------
  // the light mech wakes up without a reactor: thin current, three rings locking, an iris, then the jets and the line. Times are LB in game_hud.js
  const lightBoot=(T,v,P)=>{ P.cancelScheduledValues(0); P.setValueAtTime(0,T); P.setValueAtTime(0,T+3.6); P.linearRampToValueAtTime(1,T+9.2);
    noise(v,T+.08,{g:.3,a:.004,d:.05,hp:2600}); for(const m of [1,1.004,2.5]) tone(v,T+.1,'sine',[620*m,1180*m,2.6],{g:.035/m,a:.5,h:2.2,d:.5}); rumble(v,T+.2,{g:.45,a:1.2,h:1.8,d:.6,lp:130});
    [1,1.65,2.3].forEach((L,i)=>{ const c=T+L; tone(v,c-.6,'sawtooth',[150+i*55,60+i*20,.58],{g:.13,a:.1,h:.42,d:.06,bp:[1500,600,.58],q:1.2}); for(let k=0;k<7;k++) click(v,c-.55*(1-(k/7)**.6),.22,2400+i*400);
      duck(c,.3); clunk(v,c,.6+i*.16,1.7-i*.3); play(v,c,any('plate'),{g:.42,rate:2.3-i*.35,hp:500,d:.8}); });
    const o=T+2.9; duck(o,.9); crack(v,o,.6,2400); sub(v,o,.9,80,.5); play(v,o+.01,B.tear,{g:.12,off:.4,rate:[1.5,2.2,.14],a:.01,h:.1,d:.08,hp:1200}); play(v,o+.3,B.tear,{g:.12,off:.9,rate:[1.4,1.9,.2],a:.02,h:.14,d:.08,hp:1200}); clunk(v,o+.5,.4,1.6);
    noise(v,o+.1,{g:.12,a:.2,h:.9,d:.7,bp:[700,2600,.5,900,.5],q:1.5});
    const w=T+3.75; duck(w,.7); play(v,w,B.tear,{g:.2,off:1.3,rate:[1.2,2.5,.55],a:.02,h:.5,d:.12,hp:700}); noise(v,w,{g:.5,a:.3,h:.1,d:.6,bp:[300,1900,.4,500,.6],q:.8}); clunk(v,w+.6,.8,.9); sub(v,w+.6,.7,70,.5);
    const l=voice({g:.8,pan:-.65,send:.25}), r=voice({g:.8,pan:.65,send:.25}); v.also=[l,r];
    arm(l,T+5.1,.55,.7,150); clunk(l,T+6.33,.4,1.5); noise(l,T+5.3,{g:.5,a:1.05,h:.1,d:.7,bp:[380,2400,1.1,700,.7],q:.9}); rumble(l,T+5.4,{g:1,a:.9,h:.15,d:.7,lp:260});
    arm(r,T+7,.55,.7,162); for(let k=0;k<26;k++) click(r,T+7.15+1.12*(k/26)**.8,.3,1500+k*50); tone(r,T+7.15,'sawtooth',[90,310,1.1],{g:.14,a:.05,h:1.02,d:.08,bp:[700,2100,1.1],q:1.1}); clunk(r,T+8.3,.85,1.3); play(r,T+8.3,any('plate'),{g:.6,rate:2,hp:600,d:.7});
    const p=T+9.1; duck(p,.7); crack(v,p,.5,1800); sub(v,p,1.05,74,.7); noise(v,p,{g:.6,a:.02,h:.12,d:.9,bp:[2600,400,.9],q:.6});
    for(const [f,g] of [[55,.28],[82.4,.22],[164.8,.12],[246.9,.07]]) for(const det of [-6,6]) tone(v,p,'sawtooth',f,{g:g*.5,det,a:.02,h:.3,d:1.4,lp:[400,2600,.14,320,1.2],hot:1}); };
  const S={
    boot(kind){ S.stopBoot(); const T=ctx.currentTime+.004, v=bootV=voice({g:.8,send:.25}), P=N.power.gain;
      if(kind==='light') return lightBoot(T,v,P);
      P.cancelScheduledValues(0); P.setValueAtTime(0,T); P.setValueAtTime(0,T+6.0); P.linearRampToValueAtTime(1,T+10.6);
      clunk(v,T+.35,1.1,.8); clunk(v,T+.41,.35,1.5);                                                     // main relay
      tone(v,T+.5,'sawtooth',50,{g:.16,a:1.8,h:5.2,d:1.8,lp:[180,420,3]}); tone(v,T+.5,'square',100.4,{g:.035,a:1.7,h:5,d:1.6,bp:900,q:.8});
      for(let t=.55;t<2.6;t+=R(.035,.14)){ click(v,T+t,R(.12,.3),R(1300,3600)); if(Math.random()<.18) clunk(v,T+t,.13,R(1.8,2.4)); }   // drives and small relays, no beeps
      for(const m of [1,1.012,2.02]) tone(v,T+2.6,'sawtooth',[34*m,230*m,2.72,95*m,.35],{g:.17/m,a:2.6,h:.12,d:3.2,lp:[150,1900,2.72,420,.5]});   // reactor spin-up
      tone(v,T+2.6,'triangle',[160,1400,2.72,700,.4],{g:.06,a:2.68,h:.04,d:1}); noise(v,T+2.6,{g:.26,a:2.68,h:.04,d:1.6,bp:[250,2300,2.72,700,.6],q:.8}); rumble(v,T+2.6,{g:.5,a:2.9,h:.5,d:2.2,lp:110});
      // 100 percent: it catches. The climb stops dead on a bang, one deep hit you feel, a falling howl as the load comes on, and the shutters go straight after
      const c=T+5.32; duck(c,1); crack(v,c,1.1,900); sub(v,c,1.5,88,1.1); clunk(v,c,1.3,.55); play(v,c,any('plate'),{g:.8,rate:.48,lp:1800,d:1.8}); rumble(v,c,{g:1.8,a:.01,h:.2,d:1.4,lp:[420,60,1.1]}); noise(v,c,{g:.5,a:.004,h:.03,d:.7,bp:[3200,260,.55],q:.6});
      for(const m of [1,1.5,2.01]) tone(v,c,'sawtooth',[220*m,58*m,.5],{g:.2/m,a:.008,h:.1,d:.7,lp:[2600,220,.6],hot:1});
      const s=T+5.7; duck(s,.8); crack(v,s,.7,1300); sub(v,s,1.05,74,.45); play(v,s,any('plate'),{g:.9,rate:.7,lp:2600,d:1.2});                // shutters unlock
      play(v,s+.09,B.groan,{g:.5,off:1,rate:[1.4,2,.7],a:.06,h:.55,d:.2,lp:2200}); play(v,s+.09,B.tear,{g:.17,off:.5,rate:[.42,.6,.7],a:.08,h:.52,d:.18,lp:2400}); rumble(v,s+.05,{g:.7,a:.05,h:.6,d:.25,lp:170});
      for(let t=.12;t<.76;t+=.058) click(v,s+t,R(.2,.34),R(700,1200)); clunk(v,s+.8,.75,.8);
      const l=voice({g:.8,pan:-.65,send:.25}), r=voice({g:.8,pan:.65,send:.25}); v.also=[l,r];
      clunk(l,T+6.8,.4,1.3); arm(l,T+6.8,.55,.9,92); clunk(l,T+7.4,.35,1.1); arm(l,T+7.6,.3,.7,104); clunk(l,T+7.95,.45,1.1); clunk(r,T+8.5,.4,1.3); arm(r,T+8.5,.55,.9,101); clunk(r,T+9.1,.35,1.1); arm(r,T+9.3,.3,.7,112); clunk(r,T+9.65,.5,1.1);
      const p=T+10.3; duck(p,.7); crack(v,p,.42,900); sub(v,p,1.15,66,.9); play(v,p,any('plate'),{g:.5,rate:.6,lp:1500,d:1.4});                 // full power: D5 chord bloom
      for(const [f,g] of [[36.7,.3],[55,.26],[73.4,.26],[110,.16],[146.8,.1]]) for(const det of [-7,7]) tone(v,p,'sawtooth',f,{g:g*.5,det,a:.03,h:.35,d:1.5,lp:[240,1900,.16,260,1.3],hot:1}); },
    stopBoot(){ if(!bootV) return; if(voices.has(bootV)){ for(const v of [bootV,...bootV.also||[]]) if(voices.has(v)) kill(v); const P=N.power.gain, t=ctx.currentTime; P.cancelScheduledValues(0); P.setTargetAtTime(1,t,.15); } bootV=null; },
    step(k,pan){ k=num(k,1,.05,1.5); const t=ctx.currentTime+.002, near=clamp(.3+.7*k,.3,1), v=voice({g:.55*k**.8,pan:num(pan,0,-1,1)*.6,send:.12+.2*(1-near)});
      sub(v,t,.7,R(58,68),.3); rumble(v,t,{g:.6,lp:210,d:.3}); noise(v,t,{g:.3,bp:R(260,400),q:.7,d:.05});
      play(v,t+R(.004,.012),any('plate'),{g:.85*near,rate:R(1.15,1.5),lp:400+2000*near,d:.3}); play(v,t+R(.09,.13),any('plate'),{g:.5*near,rate:R(1.7,2.2),lp:500+1900*near,d:.16});   // foot, then ankle joint
      if(k>.3) play(v,t+.012,any('crunch'),{g:1.1*near,rate:R(.8,1.2),hp:500,lp:3400*near,d:.32}); if(k>.8) duck(t,.25); },
    swing(k,pan){ k=num(k,1,.3,2); pan=num(pan,0,-1,1); const t=ctx.currentTime+.002, v=voice({g:.62*k**.6,pan:pan*.6,send:.15}), s=.3+.1*k;
      clunk(v,t,.3,1.1,1800); noise(v,t,{g:.75,a:s*.55,d:s*1.1,bp:[170,560/k**.3,s*.6,180,s*.7],q:.9}); rumble(v,t,{g:1.1,a:s*.5,d:s,lp:240});
      noise(v,t+.03,{g:.2,a:.012,h:.05,d:.32,hp:[2600,4200,.3]}); arm(v,t,s*.7,.3,70*R(.95,1.05)); },
    hit(k,kind,pan){ impact(num(k,1,.3,2.4),kind,num(pan,0,-1,1)); },
    // a blow thrown back: a hard, high ring over the thud, so you know it by ear
    parry(pan){ const t=ctx.currentTime+.002, v=voice({g:.85,pan:num(pan,0,-1,1)*.5,send:.35}); duck(t,.8); crack(v,t,1.5,3200); sub(v,t,.8,92,.3);
      play(v,t,any('plate'),{g:1.3,rate:2.1,hp:700,d:1.6}); play(v,t+.012,any('plate'),{g:.8,rate:3.1,hp:1200,d:1.1}); play(v,t+.03,B.groan,{g:.6,off:R(0,2),rate:[1.8,.7,.7],a:.03,h:.3,d:.5}); },
    hurt(k,pan){ k=num(k,1,.3,2.4); const t=ctx.currentTime+.002, v=voice({g:.72*k**.7,pan:num(pan,0,-1,1)*.5,send:.1}); duck(t,k*.9);
      sub(v,t,1.05,R(60,70),.5+.15*k); noise(v,t,{g:.8,bp:R(240,340),q:.6,d:.12,hot:1}); noise(v,t,{g:.35,bp:1400,q:.6,d:.03}); rumble(v,t,{g:1.1,lp:150,d:.5+.3*k});
      play(v,t,any('plate'),{g:1.7,rate:R(.65,.85),lp:700,d:1.2}); play(v,t+.01,any('crunch'),{g:1.7,rate:.6,lp:1100,d:.6});
      for(let i=0,at=.04;i<4+4*k;i++,at+=R(.03,.06)+i*.004) play(v,t+at,any('plate'),{g:.6*(1-i/14),rate:R(3,4.6),bp:R(900,1900),q:1.1,d:.06});     // racks and panels rattling
      if(k>.9) play(v,t+.12,any('debris'),{g:.14,lp:2600,d:.9});
      if(k>1.3) for(const f of [2870,2893]) tone(v,t+.05,'sine',f,{g:.016*(k-.9),a:.15,h:.2,d:1.5}); },
    spark(k){ k=num(k,1,.2,2); const t=ctx.currentTime+.002, v=voice({g:.7*k**.6,pan:R(-.3,.3),send:.12});
      play(v,t,B.crackle,{g:1,off:R(0,1.2),hp:1300,rate:R(.8,1.2),h:.12*k,d:.4}); for(let i=0,a=0;i<2+k;i++,a+=R(.05,.13)) noise(v,t+a,{g:R(.25,.5),bp:[R(3000,5000),R(900,1600),.05],q:1.2,d:R(.03,.07)});
      tone(v,t,'sawtooth',R(96,122),{g:.3,h:.06*k,d:.1,bp:R(1300,2000),q:.8,hot:1}); },
    debris(k){ k=num(k,1,.2,2); const t=ctx.currentTime+.002, v=voice({g:.95*k**.7,pan:R(-.35,.35),send:.25}); play(v,t,any('debris'),{g:.85,rate:R(.7,.95),d:2}); if(k>.6) play(v,t+R(.03,.12),any('debris'),{g:.5,rate:R(1,1.35),d:1.6}); rumble(v,t,{g:.4,lp:260,d:.25}); },
    vent(k){ k=num(k,1,.2,2); const t=ctx.currentTime+.002, v=voice({g:.5*k**.7,send:.15}); noise(v,t,{g:.55,a:.015,h:.25*k,d:.75*k,hp:[1500,3600,.7]}); noise(v,t,{g:.4,a:.01,h:.1,d:.5*k,bp:[520,240,.5],q:.8}); clunk(v,t,.5,1.3,2200); },
    // the ram shot: the piston pulled back in two clicks under a rising hiss, the shot, the shell coming out, the shell on the ground
    ramshot(what){ const t=ctx.currentTime+.002, v=voice({g:what=='fire'?1:.6,pan:-.3,send:what=='fire'?.35:.15});
      if(what=='cock'){ clunk(v,t,.8,1.1,2600); clunk(v,t+.16,1,.85,2600); noise(v,t,{g:.42,a:.24,h:.02,d:.04,hp:[1400,5200,.27],q:.7}); }
      else if(what=='fire'){ duck(t,1.3); crack(v,t,1.6,1500); sub(v,t,1.5,48,.9); rumble(v,t,{g:1.5,lp:170,d:.9}); play(v,t,any('plate'),{g:.8,rate:.7,d:1.4}); noise(v,t+.03,{g:.45,a:.01,h:.1,d:.7,hp:[3200,1100,.6]}); }
      else if(what=='eject'){ clunk(v,t,.7,1.5,3400); noise(v,t,{g:.25,d:.25,hp:2200}); }
      else for(const [a,g] of [[0,.5],[.07,.22]]) play(v,t+a,any('plate'),{g,rate:R(3.4,4.2),hp:1500,d:.45}); },
    // brace: two locks as the arms cross, a dull deep thud for every hit it soaks up, the arms tearing open, the punch. The hum under it is in hum()
    brace(what,k){ k=num(k,0,0,1); const t=ctx.currentTime+.002, v=voice({g:what=='hit'?1:.75,send:what=='hit'?.35:.15});
      if(what=='lock'){ clunk(v,t,1,.7,2200); clunk(v,t+.11,.9,.55,2000); play(v,t,B.groan,{g:.35,off:R(0,2),rate:1.1,a:.03,h:.12,d:.25,lp:1200}); }
      else if(what=='soak'){ duck(t,.6); sub(v,t,1.1,58+14*k,.5); play(v,t,any('plate'),{g:.6,rate:.5+.12*k,lp:900+900*k,d:1}); rumble(v,t,{g:.8,lp:200,d:.5}); }
      else if(what=='open'){ clunk(v,t,1,.9,2600); noise(v,t,{g:.2+.4*k,a:.01,h:.05,d:.2,hp:[2400,900,.2]}); }
      else { duck(t,1+.6*k); crack(v,t,1+.7*k,1300); sub(v,t,.9+.8*k,46,.7+.6*k); rumble(v,t,{g:.6+1.1*k,lp:180,d:.7+.5*k}); play(v,t,any('plate'),{g:.8,rate:.6,d:1.6}); } },
    snap(pan){ const t=ctx.currentTime+.002, v=voice({g:.85,pan:num(pan,0,-1,1)*.5,send:.25}); duck(t,.8); crack(v,t,.8,1900); play(v,t,any('plate'),{g:.7,rate:1.25,d:1}); play(v,t+.02,any('crunch'),{g:1,rate:1,d:.5}); play(v,t+.05,B.groan,{g:.7,off:R(0,2),rate:[1.7,.7,.8],a:.02,h:.3,d:.5}); play(v,t+.06,B.crackle,{g:.8,off:R(0,.8),hp:1300,h:.35,d:.4}); play(v,t+.2,any('debris'),{g:.4,rate:.9,d:1.4}); },
    warn(){ const t=ctx.currentTime+.002, v=voice({g:.42,send:.1}); [233,175,233,175].forEach((f,i)=>{ for(const det of [-6,6]) tone(v,t+i*.17,'sawtooth',f,{g:.24,det,a:.012,h:.1,d:.07,lp:950}); tone(v,t+i*.17,'square',f/2,{g:.12,a:.012,h:.1,d:.07,lp:500}); }); },
    telegraph(pan){ const t=ctx.currentTime+.002, v=voice({g:.62,pan:num(pan,0,-1,1)*.7,send:.2});
      noise(v,t,{g:.6,a:.27,h:.05,d:.06,bp:[320,1500,.32],q:1.3}); for(const m of [1,1.06,1.5]) tone(v,t,'sawtooth',[44*m,118*m,.33],{g:.24,a:.24,h:.08,d:.06,lp:[260,1000,.33]}); play(v,t,B.groan,{g:.4,off:R(0,3),rate:[1.4,2.4,.33],a:.2,h:.1,d:.08}); clunk(v,t+.32,.55,1.1); },
    stagger(pan){ const t=ctx.currentTime+.002, v=voice({g:.62,pan:num(pan,0,-1,1)*.6,send:.3}); duck(t,.7);
      play(v,t,B.groan,{g:1,off:R(0,2),rate:[1.25,.6,1.3],a:.05,h:.6,d:.9,lp:1500}); for(const m of [1,1.49,2.01]) tone(v,t,'sawtooth',[150*m,30*m,1.5],{g:.26/m,a:.02,h:.5,d:1.1,lp:[1300,160,1.4]});
      sub(v,t,.8,62,.6); play(v,t+.05,B.crackle,{g:.4,off:R(0,.8),hp:1500,h:.5,d:.5}); for(let i=0,a=.2;i<4;i++,a+=R(.14,.32)) clunk(v,t+a,.35,R(.7,1.2)); play(v,t+.4,any('debris'),{g:.16,d:1.3}); },
    // finisher
    grab(k){ k=num(k,1,.3,2); const t=ctx.currentTime+.002, v=voice({g:.62*k**.6,send:.2}); duck(t,.5*k); [0,.028,.05].forEach((a,i)=>clunk(v,t+a+R(0,.006),.85-.2*i,R(.65,.95),2200)); sub(v,t,.75,72,.28);
      play(v,t,any('plate'),{g:.55,rate:R(.8,.95),lp:1800,d:.7}); noise(v,t+.05,{g:.22,a:.05,d:.35,bp:[1400,600,.3],q:.9}); play(v,t+.1,B.groan,{g:.55,off:R(0,3),rate:1.7,a:.06,h:.15,d:.35}); },
    tear(sec){ sec=num(sec,1.5,.2,8); const t=ctx.currentTime+.002, v=voice({g:.62,send:.22}), up={a:sec*.92,h:sec*.06,d:.1};
      play(v,t,B.tear,{...up,g:.62,loop:1,rate:[.38,.95,sec],lp:[1300,6500,sec]}); play(v,t,B.tear,{...up,g:.35,loop:1,rate:[.25,.5,sec],lp:1500}); play(v,t,B.groan,{g:.75,loop:1,a:sec*.2,h:sec*.74,d:.14,rate:[.8,1.6,sec]}); rumble(v,t,{...up,g:1.1,lp:120});
      for(let u=R(.1,.3);u<sec-.05;u+=R(.16,.42)*(1.25-u/sec)){ const q=.35+.65*u/sec; play(v,t+u,any('crunch'),{g:.8*q,rate:R(.8,1.5),d:.14}); clunk(v,t+u,.5*q,R(.8,1.6),3500); } },   // welds and bolts popping, faster and faster
    rip(){ const t=ctx.currentTime+.002, v=voice({g:.95,send:.32}); duck(t,1.2); crack(v,t,1.2,1700); sub(v,t,1.05,76,.55); play(v,t,any('plate'),{g:.9,rate:.95,d:1.7}); play(v,t+.015,any('plate'),{g:.5,rate:1.6,d:1}); play(v,t,any('crunch'),{g:1,rate:.9,d:.6});
      play(v,t,B.tear,{g:.95,off:R(0,1.5),rate:[1.5,.75,.55],hp:400,h:.22,d:.4}); play(v,t+.02,B.tear,{g:.55,off:R(0,1.5),rate:[.95,.45,.5],h:.2,d:.35}); play(v,t+.14,any('debris'),{g:.42,rate:.85,d:1.8}); },
    gasp(){ const t=ctx.currentTime+.002; radio(voice({g:.11,send:.06}),t,any('gasp'),.42,.8); },
    scream(sec){ sec=num(sec,1.1,.35,3); const t=ctx.currentTime+.002; radio(voice({g:.1,send:.08}),t,Math.abs(sec-1.1)<.16?any('scream'):screamBuf(sec),sec,1); },
    struggle(){ const t=ctx.currentTime+.002, v=voice({g:1.1,send:.1}); for(let i=0,a=0;i<6;i++,a+=R(.09,.19)){ const s=R(.05,.11), f=R(700,1500); noise(v,t+a,{g:R(.35,.75),a:s*.5,d:s*1.6,bp:[f,f*R(1.3,2),s,f*.7,s],q:.8}); if(i%2) click(v,t+a+.03,.6,R(1500,2600)); else play(v,t+a+.02,any('debris'),{g:.16,rate:R(1.6,2.1),d:.12}); tone(v,t+a,'sine',[120,75,.05],{g:.25,d:.08}); } },
    squish(){ const t=ctx.currentTime+.002, v=voice({g:.92,send:.1}); duck(t,.6); play(v,t,any('wet'),{g:1.1,rate:R(.8,.95),d:.7}); play(v,t+.07,any('wet'),{g:.8,rate:R(.55,.7),lp:1500,d:.8});
      play(v,t+.01,any('crunch'),{g:.75,rate:R(1.2,1.5),bp:1500,q:.6,d:.18}); noise(v,t,{g:.6,hp:1400,d:.018}); tone(v,t,'sine',[130,58,.07],{g:.9,d:.22});                      // bones and the first squeeze
      noise(v,t+.09,{g:.7,bp:2100,q:1,d:.02}); play(v,t+.09,any('glass'),{g:.35,rate:.75,d:.3}); play(v,t+.09,any('plate'),{g:.25,rate:3.4,d:.09});                               // helmet
      noise(v,t+.17,{g:1,a:.006,d:.2,lp:[2600,300,.16]}); tone(v,t+.17,'sine',[95,48,.08],{g:.7,d:.2}); for(let i=0,a=.32;i<5;i++,a+=R(.05,.13)) noise(v,t+a,{g:R(.1,.22),bp:[R(500,800),R(1100,1700),.025],q:3,d:.035}); },   // splat, drips
    drop(){ const t=ctx.currentTime+.002, v=voice({g:.8,send:.2}); for(const [a,g] of [[0,1],[.13,.42]]){ tone(v,t+a,'sine',[125,56,.06],{g:.9*g,d:.16}); noise(v,t+a,{g:.6*g,lp:750,d:.07}); play(v,t+a+.01,any('crunch'),{g:.6*g,rate:1.3,lp:2500,d:.12}); } play(v,t+.03,any('debris'),{g:.5,rate:1.7,d:.5}); },
    fall(){ const t=ctx.currentTime+.002, I=t+1.4, v=voice({g:.95,send:.34}); play(v,t,B.groan,{g:.8,off:R(0,1),rate:[.7,1.05,.8,.62,.7],a:.35,h:.95,d:.25}); play(v,t,B.tear,{g:.2,off:R(0,1),rate:[.3,.55,1.4],a:1,h:.35,d:.1,lp:1700});
      noise(v,t+.3,{g:.4,a:1,h:.05,d:.15,bp:[140,480,1.1],q:.8}); rumble(v,t,{g:.6,a:1.2,h:.15,d:.2,lp:120}); for(const a of [.12,.5,.83,1.12]) clunk(v,t+a+R(-.04,.04),.45,R(.6,1));
      duck(I,1.3); crack(v,I,1.1,1000); sub(v,I,1.35,60,1.2); play(v,I,any('plate'),{g:.85,rate:.55,lp:2600,d:2.2}); play(v,I+.02,any('plate'),{g:.6,rate:.85,lp:3500,d:1.6}); play(v,I,any('crunch'),{g:1.1,rate:.6,d:1.1}); rumble(v,I,{g:1.7,a:.02,h:.25,d:2.2,lp:[260,70,1.8]});
      noise(v,I+.03,{g:.5,a:.08,d:1.6,bp:[900,300,1.4],q:.5}); play(v,I+.12,any('debris'),{g:.4,rate:.7,d:2.2}); play(v,I+.3,any('debris'),{g:.28,rate:1,d:1.8});
      sub(v,I+.42,.6,58,.5); play(v,I+.42,any('crunch'),{g:.55,rate:.75,lp:2500,d:.5}); play(v,I+.42,any('plate'),{g:.45,rate:.8,lp:1800,d:1}); },            // limbs settle
    // something very heavy on its way in: a scream that climbs until it hits
    incoming(sec,pan){ sec=num(sec,1.2,.3,4); const t=ctx.currentTime+.002, v=voice({g:.7,pan:num(pan,0,-1,1)*.6,send:.35}), up={a:sec*.95,h:sec*.05,d:.07};
      noise(v,t,{...up,g:.95,bp:[260,2300,sec],q:.9}); noise(v,t,{...up,g:.3,hp:[1200,4200,sec]}); rumble(v,t,{...up,g:1.5,lp:[90,260,sec]});
      for(const m of [1,1.012,1.5]) tone(v,t,'sawtooth',[520*m,190*m,sec],{...up,g:.16/m,lp:[700,2400,sec]}); play(v,t,B.tear,{...up,g:.3,loop:1,rate:[.4,.9,sec],lp:2600});
      crack(v,t+sec*.42,.8,900); sub(v,t+sec*.42,.7,70,.5); },
    touchdown(pan){ const t=ctx.currentTime+.002, v=voice({g:1.05,pan:num(pan,0,-1,1)*.4,send:.4}); duck(t,1.5);
      crack(v,t,1.5,900); sub(v,t,1.6,54,1.5); sub(v,t+.05,.9,36,1.8); play(v,t,any('plate'),{g:.95,rate:.45,lp:2400,d:2.6}); play(v,t+.02,any('plate'),{g:.6,rate:.8,lp:3600,d:1.6}); play(v,t,any('crunch'),{g:1.3,rate:.5,d:1.3});
      rumble(v,t,{g:2.1,a:.015,h:.35,d:2.6,lp:[320,60,2.2]}); noise(v,t+.04,{g:.65,a:.06,d:2.4,bp:[1100,260,2],q:.5}); play(v,t+.1,any('debris'),{g:.55,rate:.65,d:2.4}); play(v,t+.32,any('debris'),{g:.35,rate:1,d:2});
      play(v,t+.18,B.groan,{g:.5,off:R(0,2),rate:[1.2,.7,.9],a:.08,h:.3,d:.6,lp:1400}); },
    down(){ const t=ctx.currentTime+.002, v=voice({g:.72,send:.25}), P=N.power.gain; P.cancelScheduledValues(0); P.setTargetAtTime(0,t,.7); duck(t,.6);
      sub(v,t,.7,64,.5); for(const m of [1,1.013,2.02]) tone(v,t,'sawtooth',[190*m,120*m,.5,22*m,2.4],{g:.28/m,h:1.3,d:1.7,lp:[1500,130,2.7]}); tone(v,t,'triangle',[1050,70,2.6],{g:.05,h:1,d:1.7}); noise(v,t,{g:.22,h:.4,d:2.4,bp:[1500,180,2.5],q:.8});
      play(v,t+.2,B.crackle,{g:.3,off:.2,hp:1500,h:.3,d:.6}); clunk(v,t+.9,.45,1.1); clunk(v,t+1.55,.55,.9); play(v,t+1.2,B.groan,{g:.45,rate:[.9,.5,1.5],a:.3,h:.5,d:.9}); clunk(v,t+2.75,.95,.65); sub(v,t+2.75,.6,54,.45); },
    win(){ const t=ctx.currentTime+.002, v=voice({g:.55,send:.4}); const brass=(at,f,g,h,d)=>{ for(const det of [-8,0,9]) tone(v,t+at,'sawtooth',[f*.985,f,.07],{g:g*.33,det:det+R(-2,2),a:.09,h,d,lp:[f*1.6+100,f*7+1100,.22,f*3+300,h+d*.7]}); };
      sub(v,t,.5,62,.5); for(const [f,g] of [[73.4,.4],[110,.42],[146.8,.36]]) brass(0,f,g,.38,.25); sub(v,t+.55,.75,58,.9); for(const [f,g] of [[73.4,.4],[110,.42],[146.8,.4],[185,.32],[220,.22]]) brass(.55,f,g,.85,1.3); },
    click(){ const v=voice({g:1.5,send:.03}), t=ctx.currentTime+.002; click(v,t,.8,R(1700,2100)); tone(v,t,'sine',[210,120,.015],{g:.35,d:.035}); click(v,t+.028,.35,2600); }
  };
  // helmet radio: squelch click, band-limited overdriven voice, hiss and dropouts under it
  const radio=(v,t,b,s,g)=>{ click(v,t,.4,1900); noise(v,t,{g:.09,h:s,d:.09,bp:1900,q:.8}); play(v,t+.015,b,{g:g*.9,hp:430,lp:3100,h:s,d:.03}); play(v,t+.015,b,{g:g*.55,hp:700,lp:2600,h:s,d:.03,hot:1}); play(v,t,B.crackle,{g:.14,off:R(0,.5),bp:1800,h:s,d:.05}); noise(v,t+s+.03,{g:.2,bp:2100,q:.8,h:.03,d:.03}); };

  // ---------- continuous cockpit bed ----------
  const makeBed=()=>{ const lp=(f,type='lowpass',q=.7)=>{ const n=ctx.createBiquadFilter(); n.type=type; kr(n.frequency).value=f; n.Q.value=q; return n; };
    const osc=(type,f,to)=>{ const o=ctx.createOscillator(); o.type=type; kr(o.frequency).value=f; o.connect(to); o.start(); return o; };
    const loop=(b,to)=>{ const s=ctx.createBufferSource(); s.buffer=b; s.loop=true; s.connect(to); s.start(); return s; }, chain=(...n)=>{ n.reduce((a,b)=>(a.connect(b),b)); return n[0]; };
    const b={rg:gain(0),rf:lp(140),tg:gain(0),tf:lp(500,'bandpass',1.4),vg:gain(0),vf:lp(420,'bandpass',.6),eg:gain(0),sg:gain(0),sf:lp(600,'bandpass',1.1),sn:gain(.6),sp:ctx.createStereoPanner(),bg:gain(0),bf:lp(300),t:-1,st:-1};
    chain(b.rf,b.rg,N.bed); chain(b.tf,b.tg,N.bed); chain(b.vf,b.vg,N.bed); chain(b.bf,b.bg,N.bed); chain(lp(700,'bandpass',.9),b.eg,N.bed);
    b.r=[1,1.011,2.005].map(m=>[osc('sawtooth',38*m,b.rf),38*m]); b.b=[1,1.006,1.5].map(m=>[osc('sawtooth',55*m,b.bf),55*m]); b.w=[1,1.007].map(m=>[osc('sawtooth',170*m,b.tf),170*m]); loop(B.brown,b.rf); loop(B.white,b.vf); osc('square',60,chain(lp(700,'bandpass',.9),b.eg));
    chain(b.sf,b.sg,b.sp,N.bed); b.s=[1,1.507].map(m=>[osc('sawtooth',80*m,b.sf),80*m]); chain(b.sn,b.sf); loop(B.white,b.sn); return b; };
  const to=(p,x,tau)=>p.setTargetAtTime(x,ctx.currentTime,tau);
  // k = how charged a brace is: silent at 0, and it stops at once
  const hum=(s,l,k)=>{ if(ctx.currentTime-bed.t<.04) return; bed.t=ctx.currentTime; s=num(s,0,0,1); l=num(l,0,0,1); k=num(k,0,0,1); const e=clamp(s*.6+l*.6,0,1);      // throttled: called every frame
    to(bed.bg.gain,k?.2+.75*k:0,k?.06:.012); to(bed.bf.frequency,220+1300*k*k,.08); if(k) for(const [o,f] of bed.b) to(o.frequency,f*(1+k),.05);
    to(bed.rg.gain,.16+.1*e,.15); to(bed.rf.frequency,120+190*e,.2); for(const [o,f] of bed.r) to(o.frequency,f*(1+.22*e),.35);
    to(bed.tg.gain,.05+.12*e,.2); to(bed.tf.frequency,380+520*e,.3); for(const [o,f] of bed.w) to(o.frequency,f*(1+.65*e),.4); to(bed.vg.gain,.13+.07*l,.3); to(bed.eg.gain,.012+.014*l,.2); };
  const servo=(x,pan)=>{ if(ctx.currentTime-bed.st<.025) return; bed.st=ctx.currentTime; x=num(x,0,0,1);
    to(bed.sg.gain,x<.02?0:.12+.5*x,x<.02?.07:.03); to(bed.sf.frequency,420+900*x,.05); for(const [o,f] of bed.s) to(o.frequency,f*(1+1.1*x),.06); to(bed.sp.pan,num(pan,0,-1,1)*.7,.04); };

  // ---------- context and master chain ----------
  const start=()=>{ paused=false; if(ctx){ if(ctx.state==='suspended'&&ctx.resume&&!ctxFactory) ctx.resume(); return; }
    ctx=ctxFactory?ctxFactory():new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'}); sr=ctx.sampleRate; if(!ctxFactory) ctx.resume(); B=bake();
    N={sfx:gain(1),hot:gain(1),rev:ctx.createBiquadFilter(),conv:ctx.createConvolver(),bed:gain(.22),power:gain(1),duck:gain(1),slowF:ctx.createBiquadFilter(),slowG:gain(1),comp:ctx.createDynamicsCompressor(),pre:gain(.3),vol:gain(muted?0:vol)};
    const {comp:c}=N; c.threshold.value=-9; c.knee.value=8; c.ratio.value=6; c.attack.value=.004; c.release.value=.14;       // slow enough to let the crack through
    const clip=shaper(x=>.93*Math.tanh(x*4),'2x'), sat=shaper(x=>.75*Math.tanh(x*3.2),'2x');                                 // clip input is scaled by 1/4, so it never exceeds .93
    N.rev.type='highpass'; N.rev.frequency.value=130; N.conv.buffer=impulse(); kr(N.slowF.frequency).value=18000;
    N.hot.connect(sat); sat.connect(N.sfx); N.sfx.connect(c); N.rev.connect(N.conv); N.conv.connect(c); N.bed.connect(N.power); N.power.connect(N.duck); N.duck.connect(N.slowF); N.slowF.connect(N.slowG); N.slowG.connect(c);
    c.connect(N.pre); N.pre.connect(clip); clip.connect(N.vol); N.vol.connect(ctx.destination); bed=makeBed(); };
  // every public call is inert before start() or while paused, and never throws
  const safe=(fn,always)=>(...a)=>{ if(!ctx||!bed||(!always&&paused)) return; try{ fn(...a); }catch(e){ console.warn('sound:',e); } };
  const setVol=()=>N.vol.gain.setTargetAtTime(muted?0:vol,ctx.currentTime,.02);

  const api={ get ready(){ return !!bed&&(!!ctxFactory||ctx.state==='running'); }, get nodes(){ let n=0; for(const v of voices) n+=v.nodes.length; return n; },
    start(){ try{ start(); if(!bootV&&N.power.gain.value<1){ N.power.gain.cancelScheduledValues(0); N.power.gain.setTargetAtTime(1,ctx.currentTime,.2); } }catch(e){ console.warn('sound:',e); } },
    mute(b){ muted=!!b; safe(setVol,1)(); }, volume(x){ vol=num(x,.9,0,1); safe(setVol,1)(); },
    pause(b){ paused=!!b; if(ctx&&!ctxFactory) (paused?ctx.suspend():ctx.resume()).catch(()=>{}); },
    slow:safe(x=>{ x=num(x,1,.05,1); if(Math.abs(x-slowX)<.01) return; slowX=x; to(N.slowF.frequency,x>.98?18000:260+5000*x*x,.03); to(N.slowG.gain,.3+.7*x,.04); }),
    hum:safe(hum), servo:safe(servo) };
  for(const k in S) api[k]=safe((...a)=>{ if(k==='stopBoot'||voices.size<MAX_VOICES) S[k](...a); });
  return api;
};
