// The animation viewer: animations.html opens game.html#watch, and this takes over from the title screen.
// It plays the game's own moves on the game's own mechs, seen from outside, so it can never be out of date.
// A new move: add a line to LIST. go = set the scene and start it, until = when it is over (default: nobody is busy any more), then = what to do each time both hands are free.
if(location.hash.includes('watch'))(()=>{
const css=document.createElement('style');css.textContent=`
#title,#pick,#pause,#hud,#build,#black{display:none!important}#c{cursor:grab}#c:active{cursor:grabbing}
#wt{position:fixed;left:0;top:0;bottom:0;width:304px;display:flex;flex-direction:column;background:#0b0d0ff0;color:#e9ecea;font-size:16px;z-index:60}
#wt h1{font-size:34px;line-height:1;margin:22px 22px 14px;letter-spacing:0}
#wt .who{display:grid;grid-template-columns:78px 1fr 1fr;gap:6px;align-items:center;padding:0 22px 6px}
#wt button,#wb button{clip-path:none;background:#1d2225;color:#e9ecea;font-family:inherit;font-weight:600;font-size:15px;line-height:1.2;padding:8px 10px;cursor:pointer}
#wt button:hover,#wb button:hover{background:#2d3438}#wt button:focus-visible,#wb button:focus-visible{outline:2px solid #fff;outline-offset:-2px}
#wt button[aria-pressed=true],#wb button[aria-pressed=true]{background:#ffa24d;color:#17130d}
#wl{flex:1;overflow-y:auto;margin-top:10px;padding:0 12px 20px;scrollbar-color:#3a4246 #0000}
#wl h2{font-family:inherit;font-weight:600;font-size:15px;line-height:1.1;text-transform:none;color:#ffa24d;margin:20px 10px 8px}
#wl button{display:block;width:100%;text-align:left;background:none;font-weight:500;font-size:16px;padding:7px 10px}
#wb{position:fixed;left:304px;right:0;bottom:0;display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;padding:14px 22px;background:linear-gradient(0deg,#0b0d0fd9,#0b0d0f00);z-index:60;font-size:15px}
#wb div{display:flex;gap:4px;align-items:center}#wb span{margin-right:6px;color:#c3c9c6}
#wn{position:fixed;left:328px;top:20px;margin:0;font:700 40px/1 "Bahnschrift Condensed",Bahnschrift,"Arial Narrow",sans-serif;color:#fff;text-shadow:0 2px 12px #000a;z-index:60}
@media(max-width:760px){#wt{width:auto;right:0;bottom:auto;height:42vh}#wb{left:0;padding:10px}#wn{display:none}}`;document.head.append(css);

const el=(t,p,o={})=>{const e=document.createElement(t);Object.assign(e,o);p?.append(e);return e},draw=R.render.bind(R),sleep=n=>new Promise(r=>setTimeout(r,n));
let me_='light',foe_='first',cur=null,view_='side',speed=1,play=true,sound=true,yaw=1.2,tilt=.16,far=15,brain=false,mid=null,clock=0,rest=0,busy=0,moved=false,ready=false;
const outside=new T.PerspectiveCamera(40,1.6,.1,500);
// the enemy only thinks when a move needs it to; and every frame the game draws goes through our camera instead
const mind=think;think=d=>{if(brain)mind(d);else{foe.vel.multiplyScalar(Math.exp(-8*d));ai.t-=d;if(ai.mode=='stun'&&ai.t<0){foe.idle=null;ai.mode='rest'}}};
let hush=false;R.render=(s,c)=>{if(hush)return;if(s!=S)return draw(s,c);if(view_=='eyes')return draw(s,c);inside(false);look_();draw(s,outside);inside(true)};
loop=()=>{};
const quiet=f=>{hush=true;try{f()}finally{hush=false}},run=s=>{for(let i=0;i<s*60;i++)tick(1/60)};

/* ---------- scenes ---------- */
function stage(z=-2){jobs.length=0;stop=0;slowT=0;ts=1;dropAll();hud.reset();hud.show(true);hud.dark(0,'');clock=0;brain=false;for(const k in keys)keys[k]=false;for(const a of[me,foe]){a.stand();a.act=null;a.job=null;a.queue.length=0;a.block=false;a.ram=null;a.slam=null;a.fade={};a.swing=null;a.push.set(0,0,0);a.vel.set(0,0,0);a.kneel=false;a.height=0;a.fall=0;a.parts={...FULL};a.jit=0;a.low=a.aim=0;repair(a,0)}
  foe.mend();fx.clearScars();fx.smoke('a',null);fx.smoke('b',null);state='fight';round=1;st.hp=1;st.heat=0;st.hot=false;slamCd=gutCd=shotCd=braceCd=0;ai.hp=1;ai.mode='rest';ai.t=99;ai.reach=null;ai.mad=false;ai.boot=false;ai.bled=0;ai.wait=0;ai.glow.emissiveIntensity=1.6;me.dodge=0;me.run=0;me.look=0;me.eyeOff=false;
  me.pos.set(0,0,-7);me.yaw=view.yaw=0;view.pitch=-.2;view.look=null;view.seat=false;view.idle=9;foe.pos.set(0,0,z);foe.yaw=Math.PI;for(const a of[me,foe]){a.idle=null;a.cur=K.clone(a.guard);a.plant()}quiet(()=>run(.5));me.pos.setX(0)}
const alone=()=>stage(16),beaten=(knee=true)=>{stage(-2);state='down';ai.hp=0;foe.kneelDown(knee);quiet(()=>run(2))},noArms=(a,L=['L','R'])=>{for(const s of L){a.gone[s]=true;a.parts['arm'+s]=0;a.J['shoulder'+s].visible=false}},
  open_=()=>{beaten();begin(me,'rip',foe);quiet(()=>{let n=0;while(me.job&&n++<600)tick(1/60);run(.3)})},held_=()=>{open_();begin(me,'grab',foe);quiet(()=>{let n=0;while(me.job&&n++<400)tick(1/60);run(.3)})};
const swing=id=>()=>{stage(-2);me.begin(K.MOVES[id].arms[0],id)},walk=(k,s=4)=>({go(){alone();me.pos.set(0,0,-14);for(const q of k)keys[q]=true},until:t=>t>s,solo:1}),wait=s=>t=>t>s,over=()=>state=='won'&&foe.falling==null,late=s=>state=='lost'&&clock-(cur.x??=clock)>s,
  // clicking for you in a tug of war
  clicks=n=>t=>{const w=clock*n|0;if(w!=cur.w){cur.w=w;if(tugging())hit('L')}};
const die=boot=>()=>{stage(-2);if(boot)noArms(foe,['L']);brain=true;st.hp=.01;hurtMe(.05,1)};
const LIST=()=>{const L=me_=='light',B=me.spec,ids=a=>[...new Set(a)],name=id=>({gRam:'Ram jab, guard up',gHookL:'Left hook, guard up',gUpL:'Left uppercut, guard up',gCross:'Right cross, guard up',gHookR:'Right hook, guard up',gChop:'Right chop, guard up'})[id]||K.MOVES[id].name,hits=(a,x='')=>ids(a).map(id=>({n:name(id)+x,go:swing(id)}));return[
  ['Standing and moving',[{n:'Guard',go:alone,until:wait(4),solo:1},{n:'Walk',...walk(['w'])},...L?[{n:'Sprint',...walk(['w','shift'],3)}]:[],{n:'Walk backwards',...walk(['s'],3)},{n:'Step sideways',...walk(['d'],3)},{n:'Dash',go(){alone();keys.w=true;dash()},until:wait(1.6),solo:1},...L?[]:[{n:'Block',go(){alone();keys.shift=true},until:wait(2.5),solo:1}],{n:'Drop in',go(){stage(-2);nextRound();foe.pos.set(0,0,0)},until:t=>state=='fight'&&t>5}]],
  ['Punches',[...hits(B.sets.L),...hits(B.sets.R),{n:K.MOVES[B.finish].name,go:swing(B.finish)},{n:'Heavy left',go:swing(L?'l_hvL':'hvL')},{n:'Heavy right',go:swing(L?'l_hvR':'hvR')}]],
  ...L?[]:[['Punches from behind the guard',hits([...B.gsets.L,...B.gsets.R])]],
  ...L?[]:[['Abilities',[{n:'Ram shot',go(){stage(-1);ramShot()}},{n:'Ram shot into a block',go(){stage(-1);foe.block=true;ramShot()}},{n:'Brace, nothing to give back',go(){stage(-2.4);digIn();keys.r=true},each(){if(me.job?.t>1)keys.r=false}},{n:'Brace, soaking up three hits',go(){stage(-2.4);digIn();keys.r=true},each(){if(dug(me)&&!foe.act&&me.job.t>.4&&me.job.t<2.4)foe.begin(me.job.t<1?'R':'L')}}]]],
  ...L?[['Abilities',[{n:'Jet slam, standing',go(){stage(-2);slam()},until:t=>!me.act&&t>1},{n:'Jet slam, running',go(){stage(6);keys.w=keys.shift=true;quiet(()=>run(.8));slam()},until:t=>!me.act&&t>1},{n:'Gutline, thrown',go(){stage(8);gutline()}},{n:'Gutline, up close',go(){stage(-2);gutline()}}]]]:[],
  ['Grappling',[{n:'Tear an arm off',go(){stage(-2);foe.parts.armL=.05;repair(foe,0);beginArm(me,foe,'L')},each:clicks(7),until:t=>t>1&&!me.job&&!me.ripped},{n:'Rip open an armless enemy',go(){stage(-2);noArms(foe);foe.parts.torso=.3;begin(me,'pry',foe);Object.assign(me.job,{a:me,s:'R',vs:'L',tug:.5,open:true,next:.2,luck:1})},each:clicks(6)},{n:'Ram, no arms left',go(){stage(-1);noArms(me);ram(me,foe)},until:wait(1.4)}]],
  ['Finishers',[{n:'Rip the hatch',go(){beaten();begin(me,'rip',foe)}},{n:'Pull the pilot out',go(){open_();begin(me,'grab',foe)},until:()=>me.held&&!me.job},L?{n:'Throw him up and punch',go(){held_();begin(me,'launch',foe)},until:over}:{n:'Crush and throw',go(){held_();begin(me,'crush',foe)},until:over},{n:'All of it in one go',go(){beaten();begin(me,'rip',foe)},then:()=>me.held?begin(me,finisher(),foe):foe.open&&!foe.empty&&begin(me,'grab',foe),until:over},
    ...L?[{n:'Gutline finish, up close',go(){beaten();gutline(true)},until:over},{n:'Gutline finish, thrown',go(){beaten();me.pos.z-=9;me.plant();gutline(true)},until:over}]:[],{n:'One arm: kick it down',go(){beaten();noArms(me,['L']);begin(me,'boot',foe)},until:over},{n:'No arms: headbutt',go(){beaten();noArms(me);begin(me,'butt',foe)},then:()=>foe.falling==null&&foe.butts<4&&begin(me,'butt',foe),until:over}]],
  ['Finishers saved for later mechs',[{n:'Slam him about by the ankle',go(){held_();begin(me,'thrash',foe)},until:over},{n:'One-armed throw',go(){held_();begin(me,'hurl',foe)},until:over}]],
  ['What the enemy does to you',[{n:'Leaps and tears your arm off',go(){stage(-1);me.parts.armL=me.parts.armR=.05;brain=true;lunge()},until:t=>t>2.4&&!foe.job&&!foe.ripped,each(){if(clock>1.8&&!foe.job)brain=false}},...foe_=='light'?[{n:'Jet slam',go(){stage(3);brain=true;foeSlam(V3(0,0,-1),9)},until:t=>!foe.act&&t>1,each(){if(!foe.act&&clock>1)brain=false}}]:[],{n:'You lose: hatch, grab, crush',go:die(false),until:t=>late(2.4)},{n:'You lose to one arm: kicked down',go:die(true),until:t=>late(1.5)}]]]};

/* ---------- camera: drag to go round, wheel to come closer. It keeps both machines in the middle ---------- */
function look_(){const w=innerWidth,h=innerHeight,side=w>760?304:0,p=me.pos.clone();if(!cur?.solo)p.lerp(foe.pos,Math.min(.5,3/Math.max(.1,me.pos.distanceTo(foe.pos))));p.y=3.3+Math.max(0,me.w("torso").y-5.4)*.55;(mid??=p.clone()).lerp(p,.12);outside.aspect=w/h;outside.position.set(mid.x+Math.sin(yaw)*Math.cos(tilt)*far,Math.max(.4,mid.y+Math.sin(tilt)*far),mid.z+Math.cos(yaw)*Math.cos(tilt)*far);outside.lookAt(mid);outside.setViewOffset(w,h,-side/2,0,w,h);outside.updateProjectionMatrix()}
const ANGLE={side:[-Math.PI/2,.08],front:[.5,.1],back:[Math.PI-.55,.22],top:[-Math.PI/2,1.1]};
cv.addEventListener('pointerdown',e=>{if(view_=='eyes')return;moved=true;cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointerup',()=>moved=false);cv.addEventListener('pointercancel',()=>moved=false);
cv.addEventListener('pointermove',e=>{if(!moved)return;yaw-=e.movementX*.006;tilt=clampN(tilt+e.movementY*.005,-.2,1.45);if(view_!='free'){view_='free';marks()}});
cv.addEventListener('wheel',e=>{e.preventDefault();far=clampN(far*Math.exp(e.deltaY*.001),4,40)},{passive:false});
// the game itself hears no mouse and no keys here
for(const n of['mousedown','mouseup','mousemove'])addEventListener(n,e=>e.stopImmediatePropagation(),true);
addEventListener('keyup',e=>e.stopImmediatePropagation(),true);
addEventListener('keydown',e=>{e.stopImmediatePropagation();const b=document.activeElement?.tagName=='BUTTON';if(e.key==' '&&!b){e.preventDefault();$('wplay').click()}const k={ArrowDown:1,ArrowUp:-1}[e.key];if(k&&ready){e.preventDefault();const A=flat(),i=A.findIndex(q=>q.n==cur?.n);start_(A[(i+k+A.length)%A.length])}},true);

/* ---------- panel ---------- */
const W=el('nav',document.body,{id:'wt'});el('h1',W,{textContent:'Animations'});const who=(t,get,set)=>{const d=el('div',W,{className:'who'});el('span',d,{textContent:t});for(const[k,n]of[['first','FM-07'],['light','LM-02']]){const b=el('button',d,{textContent:n});b.dataset.on=k;b.onclick=()=>{if(get()==k||!ready)return;set(k);swap_()};b.mark=()=>b.setAttribute('aria-pressed',get()==k);all.push(b)}},all=[];
who('Mech',()=>me_,k=>me_=k);who('Enemy',()=>foe_,k=>foe_=k);const box=el('div',W,{id:'wl'}),title=el('p',document.body,{id:'wn',textContent:'Loading'}),bar=el('div',document.body,{id:'wb'});
const group=(t,L,get,set)=>{const d=el('div',bar);el('span',d,{textContent:t});for(const[k,n]of L){const b=el('button',d,{textContent:n});b.onclick=()=>{set(k);marks()};b.mark=()=>b.setAttribute('aria-pressed',get()==k);all.push(b)}};
{const d=el('div',bar),b=el('button',d,{id:'wplay',textContent:'Pause'});b.onclick=()=>{play=!play;b.textContent=play?'Pause':'Play'};el('button',d,{textContent:'Next frame'}).onclick=()=>{if(!ready)return;if(play)b.click();tick(1/60);clock+=1/60};el('button',d,{textContent:'Again'}).onclick=()=>cur&&start_(cur)}
group('Speed',[[1,'Normal'],[.5,'1/2'],[.25,'1/4'],[.1,'1/10']],()=>speed,k=>speed=k);
group('View',[['side','Side'],['front','Front'],['back','Behind'],['top','Above'],['eyes','Cockpit']],()=>view_,k=>{view_=k;if(ANGLE[k])[yaw,tilt]=ANGLE[k];$('hud').style.setProperty('display',k=='eyes'?'block':'none','important')});
group('Sound',[[true,'On'],[false,'Off']],()=>sound,k=>{sound=k;snd.mute(!k)});
const marks=()=>all.forEach(b=>b.mark()),flat=()=>LIST().flatMap(([,L])=>L);
function list(){box.replaceChildren();for(const[g,L]of LIST()){el('h2',box,{textContent:g});for(const q of L){const b=el('button',box,{textContent:q.n});b.dataset.n=q.n;b.onclick=()=>start_(q)}}}
function start_(q){snd.start();snd.mute(!sound);cur={...q};title.textContent=q.n;for(const b of box.querySelectorAll('button')){const on=b.dataset.n==q.n;b.setAttribute('aria-pressed',on);if(on)b.scrollIntoView({block:'nearest'})}rest=0;busy=0;mid=null;try{q.go()}catch(e){console.error(q.n,e)}clock=0}
async function swap_(){ready=false;const n=cur?.n;title.textContent='Loading';marks();await sleep(30);if(cur)dropAll();build(me_,foe_);list();ready=true;start_(flat().find(q=>q.n==n)||flat()[0])}

/* ---------- run ---------- */
let was=0;function frame(ms){requestAnimationFrame(frame);const dt=Math.min(.05,(ms-was)/1000);was=ms;if(ready)step_n(dt)}
// a throw in one move must not stop the whole page
function step_n(dt){if(!play||!cur){resize();R.render(S,cam);return}const d=dt*speed;view.idle=9;clock+=d;cur.each?.(clock);tick(d);
  const free_=!me.job&&!me.act&&!foe.job,idle=free_&&!me.held;if(free_&&cur.then){busy+=d;if(busy>.35){busy=0;cur.then()}}const end=cur.until?cur.until(clock):idle&&clock>.5;if(end){rest+=d;if(rest>(cur.solo?.1:1))start_(cur)}else rest=0}
window.WATCH={start:n=>start_(flat().find(q=>q.n==n)),names:()=>flat().map(q=>q.n),step:step_n,pick(a,b){me_=a;foe_=b;ready=false;build(a,b);list();ready=true;marks()},get cur(){return cur},get clock(){return clock}};
(async()=>{while(state!='title')await sleep(60);loop=()=>{};me_=PICK.me=='first'&&!location.hash.includes('me=')?(HAS2?'light':'first'):PICK.me;$('hud').style.opacity=1;R.toneMappingExposure=1.15;[yaw,tilt]=ANGLE.side;await swap_();requestAnimationFrame(frame)})();
})();
