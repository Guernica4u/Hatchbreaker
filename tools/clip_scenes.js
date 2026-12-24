// The moves tools/clipping.js looks at, by group. Runs in the page, after dev.js and clip_page.js. scenes(group) plays them and gives back one record per move
// the moment: seconds since the move began, and the part of a finisher or grab with its own time. The game's own punch timer starts again after a hit, so it is no use here
{let rec=null,clock=0;const step=tick,when=()=>{const j=me.job||foe.job;return clock.toFixed(2)+' s'+(j?`, ${j.k} at ${j.t.toFixed(2)}`:'')};
tick=d=>{step(d);clock+=d;if(rec)clipLook(rec,when)};hud.update=()=>{};for(const k in fx)if(typeof fx[k]=='function')fx[k]=()=>{};
const S_=['L','R'],whole=z=>{rec=null;fight(z);for(const m of[me,foe])m.parts={...FULL};foe.low=foe.aim=0;ai.mode='x';for(const k in keys)keys[k]=false;st.heat=0;st.hot=false},still=n=>{for(let i=0;i<n*60;i++){ai.mode='x';view.idle=0;tick(1/60)}},
  noArm=(m,...s)=>{for(const q of s){m.gone[q]=true;m.parts['arm'+q]=0;m.J['shoulder'+q].visible=false}},
  wreck_=knee=>{rec=null;let n=0;do{whole(-2);beat(knee)}while(!!foe.kneel!=knee&&++n<12)},pose=k=>k?'kneeling':'slumped',
  // the hatch rip and the pilot grab, then `then`
  open=then=>{begin(me,'rip',foe);till(()=>!me.job);run(.3);begin(me,'grab',foe);till(()=>!me.job);run(.3);then()},job=k=>{begin(me,k,foe);till(()=>!me.job,900);run(1.2)};
window.scenes=group=>quick(()=>{const out=[],go=(name,setup,play)=>{if(window.ONLY&&name!=ONLY)return;setup();const was={};clipLook(was,when);const into={};rec=into;clock=0;try{play()}catch(e){errs.push(name+': '+e.message)}rec=null;
    // what already touched before the move began is not the move's doing, unless it gets 5 cm deeper
    for(const k in into)if(was[k]&&into[k].d<was[k].d+.05)delete into[k];out.push([name,into])};
  const punches=(a,light)=>{for(const id in K.MOVES){const m=K.MOVES[id];if(!m.at||id.startsWith('l_')!=light)continue;for(const s of m.arms)for(const low of[0,1])go(`${a==me?'you':'enemy'}: punch ${m.name}, ${s=='L'?'left':'right'}${low?', aimed low':''}`,()=>{whole(-2.4);view.yaw=me.yaw=0;if(a==me){view.pitch=low?-.88:-.2;still(.4)}else{foe.low=low;foe.aim=low?-.45:0}},()=>{a.begin(s,id);let n=0;while(a.act&&n++<200){ai.mode='x';view.idle=0;tick(1/60);if(a==foe)foe.push.set(0,0,0)}})}};
  ({you:()=>punches(me,LIT),enemy:()=>punches(foe,FLIT),
  finish:()=>{for(const k of[true,false]){
      go(`enemy: falls beaten, ${pose(k)}`,()=>whole(-2),()=>{ai.hp=.001;hurtFoe(1,k?1.2:.7,'body');run(2.2)});
      if(!LIT)for(const f of['crush','launch','thrash'])go(`you: rip, grab and ${f}, ${pose(k)} wreck`,()=>wreck_(k),()=>open(()=>job(f)));
      if(!LIT)go(`you: rip, grab and hurl with one arm, ${pose(k)} wreck`,()=>{wreck_(k);noArm(me,'L')},()=>open(()=>job('hurl')));
      if(LIT)for(const far of[0,1])go(`you: Gutline through the hatch, ${pose(k)} wreck${far?', from afar':''}`,()=>{wreck_(k);if(far){me.pos.z-=9;me.plant()}gutCd=0},()=>{gutline(true);let n=0;while(me.job&&n++<900){if(n%12==0)hit('L');tick(1/60)}run(1.5)});
      go(`you: kick with one arm, ${pose(k)} wreck`,()=>{wreck_(k);noArm(me,'L')},()=>job('boot'));
      for(const f of['butt','stomp'])go(`you: ${f=='butt'?'headbutts':'headbutt and stomp'}, no arms, ${pose(k)} wreck`,()=>{armlessWin(k);foe.fin=f},()=>{for(let i=0;i<5&&state=='down';i++){hit('L');till(()=>me.job,60);till(()=>!me.job,300);run(.2)}run(2)})}},
  rest:()=>{go('both: stand in guard, 4.6 m apart',()=>{whole(-2.4);me.pos.z-=30;me.plant();me.g.position.copy(me.pos);tick(1/60);clipLook({},when)},()=>{me.pos.set(0,0,-7);me.plant();still(1.5)});
    for(const k of[1,.5])go(`you: fall beaten, ${k==1?'kneeling':'slumped'}`,()=>whole(-2),()=>{st.hp=.01;hurtMe(1,k);run(2)});
    for(const n of[2,1,0])go(`enemy: ends you with ${['no arms','one arm','both arms'][n]}`,()=>whole(-2),()=>{const f=fight;fight=()=>{};try{loseTo(n)}finally{fight=f}});
    for(const s of S_)for(const win of[true,false]){const h=win?'wins':'loses';
      go(`you: grab its ${s=='L'?'left':'right'} arm, ${h}`,()=>{armSet(.4,false,s,me)},()=>{const j=me.job;run(.6);j.tug=win?1.01:-.01;till(()=>!me.job,400);run(.8)});
      go(`enemy: grabs your ${s=='L'?'left':'right'} arm, ${h}`,()=>{armSet(.4,false,s,foe)},()=>{const j=foe.job;run(.6);j.tug=win?1.01:-.01;till(()=>!foe.job,400);run(.8)})}
    go('enemy: leaps for your arm',()=>whole(-1.5),()=>{ai.mode='rest';ai.grabT=0;lunge();till(()=>me.gripBy||ai.mode=='rest',200)});
    go('you: pull at the hatch of an armless enemy, wins',()=>prySet(.3),()=>{const j=me.job;run(.6);j.tug=1.01;till(()=>!me.job,500);run(.5)});
    go('you: pull at the hatch of an armless enemy, loses',()=>prySet(.3),()=>{const j=me.job;run(.6);j.tug=-.01;till(()=>!me.job,500);run(.8)});
    go('you: ram without arms',()=>{whole(-1.5);noArm(me,'L','R')},()=>{ram(me,foe);run(1.2)});go('enemy: rams without arms',()=>{whole(-1.5);noArm(foe,'L','R')},()=>{ram(foe,me);run(1.2)});
    if(LIT)for(const[n,z,w,sh]of[['standing, close',-2.4],['walking',1,1],['sprinting',8,1,1]])go('you: jet slam, '+n,()=>{whole(z);slamCd=0;keys.w=!!w;keys.shift=!!sh;still(w?.6:.1)},()=>{slam();still(2.4)});
    if(LIT)for(const[n,z]of[['stabbed, close',-2.4],['stabbed after a step',1],['thrown',9]])go('you: Gutline, '+n,()=>{whole(z);gutCd=0;still(.1)},()=>{gutline();let i=0;while(me.job&&i++<700)tick(1/60);run(.6)});
    if(FLIT)for(const z of[1,5])go(`enemy: jet slam from ${z+7} m`,()=>whole(z),()=>{ai.mode='rest';const to=V3().copy(me.pos).sub(foe.pos);foeSlam(to,to.length());run(2.6)})}})[group]();
  return out})}
