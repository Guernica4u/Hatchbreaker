// Checks the built game by itself, in a hidden browser, and prints a pass or fail line for each check.
//   node build_game.js && node tools/test.js            all four pairings, 5 bot rounds each
//   node tools/test.js --rounds 1 --only light/first    quicker: fewer rounds, one pairing (your mech/opponent)
//   node tools/test.js some/other.html                  another built file, for example one broken on purpose
// Needs Node 22 or newer and Chrome, Edge or Chromium (or its path in the variable CHROME). Nothing to install. Ends with code 1 if anything failed.
const path=require('path'),{serve,sideBySide,browser,stop,PAIRS:ALL}=require('./browser.js');
const ROOT=path.dirname(__dirname),args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args.splice(i,2)[1]};
const ROUNDS=+opt('rounds',5),ONLY=opt('only'),FILE=path.resolve(args[0]||path.join(ROOT,'game.html')),PAIRS=ALL.filter(p=>!ONLY||p==ONLY);
if(!PAIRS.length||!(ROUNDS>0))stop('Use --only first/first, first/light, light/first or light/light, and --rounds with a number above 0');

// ---- the checks. They run inside the page, with tools/dev.js loaded. Each gives back a list of what is wrong; empty = pass ----
const SETUP=`window.clean=z=>{fight(z);for(const m of[me,foe])m.parts={...FULL};foe.low=foe.aim=0;for(const k in keys)keys[k]=false}`;      // both whole, facing each other
const CHECKS={
  'every punch lands':()=>quick(()=>{const bad=[];
    for(const[a,light,who]of[[me,LIT,'you'],[foe,FLIT,'enemy']])for(const id in K.MOVES){const m=K.MOVES[id];if(!m.at||id.startsWith('l_')!=light)continue;
      for(const s of m.arms){let landed=0;
        for(let n=0;n<2;n++){clean(-2.4);view.pitch=-.2;view.yaw=me.yaw=0;
          const n0=log.length;a.begin(s,id);let g=0;while(a.act&&!a.act.hit&&g++<150){ai.mode='x';view.idle=0;tick(1/60);foe.push.set(0,0,0)}      // 'x' = the enemy stands still, or it would hop away
          if(log.slice(n0).some(l=>l[0]==(a==me?'me':'foe')&&l[1]==K.MOVES[id].id))landed++}
        if(landed<2)bad.push(`${who}: ${id} with ${s} landed ${landed} of 2`)}}
    return bad}),
  // soles against the sand, vertex by vertex, while walking, dashing and punching
  'feet stay above the ground':()=>quick(()=>{const low={},v=V3(),look=what=>{for(const[m,who]of[[me,'you'],[foe,'enemy']]){if(m.height>.01)continue;m.g.updateMatrixWorld(true);for(const s of['L','R'])for(const o of m.skin['ankle'+s]){const q=o.geometry.attributes.position;for(let i=0;i<q.count;i+=3){const y=v.fromBufferAttribute(q,i).applyMatrix4(o.matrixWorld).y,k=who+' '+what;if(y<(low[k]??0))low[k]=y}}}},
      play=(what,s)=>{for(let i=0;i<s*60;i++){tick(1/60);if(i%2==0)look(what)}};
    clean(-2);play('standing',1);clean(6);for(const k of'wasd'){keys[k]=true;play('walking',1);dash();play('dashing',.8);keys[k]=false}
    for(const[a,light]of[[me,LIT],[foe,FLIT]])for(const id in K.MOVES){const m=K.MOVES[id];if(!m.at||id.startsWith('l_')!=light)continue;clean(-2.4);a.begin(m.arms[0],id);play(id,1.6)}
    for(const knee of[true,false]){clean(-2);beat(knee);play('beaten',1)}
    return Object.entries(low).filter(([,y])=>y<-.05).map(([k,y])=>`${k}: ${(-y*100).toFixed(0)} cm under`)}),
  'a new round puts everything back':()=>quick(()=>{const bad=[];clean(-2);
    for(const m of[me,foe]){for(const s of['L','R'])tearOff(m==me?foe:me,m,s,'R');m.J.hatch_top.removeFromParent();m.J.hatch_low.position.y-=1;m.topless=m.open=true}
    round=0;nextRound();till(()=>state=='fight',900);run(1);
    for(const[m,who]of[[me,'you'],[foe,'enemy']]){for(const s of['L','R']){if(m.gone[s]||!m.J['shoulder'+s].visible)bad.push(`${who}: arm ${s} still gone`);if(m.parts['arm'+s]<1)bad.push(`${who}: arm ${s} at ${m.parts['arm'+s]}`)}
      if(m.open||m.topless)bad.push(who+': hatch still open');for(const n of['hatch_top','hatch_low'])if(m.J[n].parent!=m.J.torso||m.J[n].position.distanceTo((m.home||home)[n])>.01)bad.push(`${who}: ${n} not back in place`)}
    if(state!='fight')bad.push('stuck in '+state);return bad}),
  // pick a machine and its pilot is up on the deck soon; change your mind halfway and the two never share the ladder
  'the hangar pilots take turns on the ladder':()=>{const bad=[],two=bay.people.filter(p=>p.path),up=p=>p.s>p.path[1][3]+.01,go=(id,s)=>{bay.focus(id);for(let i=0;i<s*60;i++){bay.tick(1/60);if(two.every(up))return bad.push('both on the ladder, on the way to '+id)}};
    if(two.length!=2)return[two.length+' pilots with a way up, not 2'];
    for(const[id,s]of[['first',2],['light',1],['first',3],['light',14],['first',14]])go(id,s);
    for(const p of two)if(p.s!=(p.id=='first'?p.len:0))bad.push(`pilot of ${p.id}: ${p.s.toFixed(1)} of ${p.len.toFixed(1)} m`);
    bay.far();for(let i=0;i<900;i++)bay.tick(1/60);if(two.some(p=>p.s))bad.push('not back in the line');return bad},
  // through a block too, 6 to 9 m back, not with a broken arm, not twice in a row, not from across the arena
  'the ram shot throws them back':()=>LIT?[]:quick(()=>{const bad=[],go=(z,how)=>{clean(z);shotCd=0;ai.mode='x';if(how=='block'){ai.mode='block';ai.t=9;foe.block=true;run(.4)}if(how=='broken')me.parts.armL=0;const p=foe.pos.clone();ramShot();const j=me.job,was=!!j;ramShot();till(()=>!me.job,300);const o={was,blk:!!j?.blk,hp:ai.hp,back:foe.pos.distanceTo(p),mode:ai.mode};return o};
    for(const how of FLIT?['open']:['open','block']){const o=go(-1,how);if(Math.abs(o.hp-.86)>.03)bad.push(`${how}: armour left ${o.hp.toFixed(2)}, not .86`);if(o.back<6||o.back>9)bad.push(`${how}: thrown ${o.back.toFixed(1)} m`);if(o.blk!=(how=='block'))bad.push(how+': guard up was '+o.blk);if(foe.gripBy||foe.vel.length()>9)bad.push(how+': never let go')}
    ramShot();if(me.job)bad.push('ready again at once');clean(-1);shotCd=0;beginArm(foe,me,'R');ramShot();if(me.job)bad.push('starts while the enemy has your arm');if(go(-1,'broken').was)bad.push('fires with a broken arm');if(go(14).hp<1)bad.push('lands from 21 m');
    clean(-1);shotCd=0;ai.hp=.1;ramShot();till(()=>!me.job,300);if(state!='down'||foe.gripBy)bad.push('the last of the armour: '+state);return bad}),
  // a quarter of each hit gets through, the rest comes back in the punch. No walking, no worn arms, no second go at once. A grab beats it, and you can still die in it
  'brace stores the hits and gives them back':()=>LIT?[]:quick(()=>{const bad=[],start=z=>{clean(z);braceCd=0;st.hp=1;st.heat=0;st.hot=false;ai.mode='x';digIn();keys.r=true;run(.4)},
      go=(n,block)=>{start(-2.4);if(!me.job){bad.push('did not start');return{}}for(let i=0;i<n;i++){foe.begin(i%2?'L':'R');till(()=>!foe.act,60)}const o={held:me.job?.held,you:st.hp,arms:Math.min(...Object.values(me.parts))};if(block){ai.mode='block';ai.t=9;foe.block=true;run(.3)}keys.r=false;till(()=>!me.job,300);o.hp=ai.hp;return o};
    const a=go(0),b=go(3),c=FLIT?null:go(2,true);if(Math.abs(a.hp-.92)>.01)bad.push('nothing stored: armour left '+a.hp);if(!(b.held>.04))bad.push('three hits stored only '+b.held);if(Math.abs((1-b.you)*3-b.held)>.01)bad.push(`let through ${(1-b.you).toFixed(3)}, stored ${b.held?.toFixed(3)}`);if(b.arms<1)bad.push('wore a limb to '+b.arms);if(!(b.hp<.89&&b.hp>=.699))bad.push('three hits back: armour left '+b.hp);if(c&&!(c.hp<.9))bad.push('stopped by a block: '+c.hp);
    digIn();if(me.job)bad.push('ready again at once');start(4);const p=me.pos.clone();keys.w=true;run(1);if(me.pos.distanceTo(p)>.3)bad.push('walked '+me.pos.distanceTo(p));run(3.8);if(me.job)bad.push('never lets go by itself');
    start(-2.4);beginArm(foe,me,'L');run(.2);if(me.job||!me.gripBy)bad.push('a grab does not beat it');clean(-2.4);braceCd=0;me.parts.armR=0;digIn();if(me.job)bad.push('works with a broken right arm');
    start(-2.4);st.hp=.001;hurtMe(.2,1);run(.5);if(state=='fight'||me.job)bad.push('hit to death in it: '+state);
    start(-2.4);ai.hp=.05;keys.r=false;till(()=>!me.job,300);if(state!='down')bad.push('the last of the armour: '+state);return bad}),
  'winning ends in "won"':()=>quick(()=>{const bad=[];for(const knee of[true,false]){clean(-2);beat(knee);if(state!='down'){bad.push('beaten enemy, but the game says '+state);continue}
      till(()=>{if(canRip())want.f=time+1;else if(canGrab())want.e=time+1;else if((me.held||me.job?.heave)&&time%.2<.02)hit('R');return state=='won'},1800);if(state!='won')bad.push(`${knee?'kneeling':'standing'} wreck: still ${state} after 30 s`)}
    return bad}),
  'losing ends in "lost", and Reboot works':()=>{const bad=[];for(const arms of[2,1,0]){const r=loseTo(arms);if(r.state!='lost')bad.push(`enemy with ${arms} arms: ended in ${r.state} after ${r.t} s`);else if(r.afterR=='lost')bad.push(`enemy with ${arms} arms: R did nothing`)}return bad},
};
const BOT=first=>{if(first)round=0;return quick(()=>bot2(1,.6))[0]};

let failed=0,checked=0;
async function test(pair,url){const out=[],line=(name,bad,more='')=>{checked++;if(bad.length)failed++;out.push(`${bad.length?'FAIL':'pass'}  ${pair.padEnd(12)} ${name}${more&&'  ('+more+')'}`);for(const b of bad.slice(0,8))out.push('        '+b);if(bad.length>8)out.push(`        and ${bad.length-8} more`)};
  try{await browser(url,async({run,load,errors})=>{const t0=Date.now();let why=[];try{await load(pair);await run(SETUP+';0')}catch(e){why=[e.message]}
    line('loads without errors',[...new Set(errors),...why],((Date.now()-t0)/1000).toFixed(1)+' s');if(why.length)return;errors.length=0;
    const collect=async()=>[...new Set([...errors.splice(0),...await run('errs.splice(0)')])];
    const bad=[],said=[];for(let i=0;i<ROUNDS;i++)try{const r=await run(`(${BOT})(${!i})`);said.push(r.split(' ').slice(0,2).join(' in '));if(!/^(won|lost|dead) /.test(r))bad.push(`round ${i+1} never ended: ${r}`)}catch(e){bad.push(`round ${i+1}: ${e.message}`)}
    line(`${ROUNDS} bot round${ROUNDS>1?'s':''}`,[...bad,...await collect()],said.join(', '));
    for(const name in CHECKS){let bad;try{bad=await run(`(${CHECKS[name]})()`)}catch(e){bad=[e.message]}line(name,[...bad,...await collect()])}
  })}catch(e){line('the test itself',[e.message])}
  console.log(out.join('\n'))}
serve(FILE).then(async url=>{await sideBySide(PAIRS,p=>test(p,url));console.log(failed?`\n${failed} of ${checked} checks failed`:`\nAll ${checked} checks passed`);process.exit(failed?1:0)});
