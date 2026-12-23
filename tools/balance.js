// Lets a bot fight hundreds of rounds in every pairing, measures the arm grabs, and writes tools/reports/balance.md. Changes nothing in the game.
//   node build_game.js && node tools/balance.js                         100 rounds per pairing, 50 tries per arm grab
//   node tools/balance.js --rounds 10 --tries 5 --out shots/try.md      a quick try, somewhere else
const fs=require('fs'),path=require('path'),{serve,sideBySide,browser,stop,PAIRS}=require('./browser.js');
const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]},ROOT=path.dirname(__dirname);
const ROUNDS=+opt('rounds',100),TRIES=+opt('tries',50),OUT=path.resolve(opt('out',path.join(__dirname,'reports','balance.md'))),RATES=[3,5,7,9];
if(!(ROUNDS>=5&&ROUNDS%5==0&&TRIES>0))stop('--rounds must be a multiple of 5, --tries above 0');

// One series: rounds 1 to 5 in a row, as in a real game: armour and limbs are only partly repaired after a win, and whole again after a loss. Runs inside the page.
// The bot fights like bot2 in tools/dev.js. On top of that it grabs an arm (or the hatch) when the game shows the E for it, and clicks 6 times a second in every grab
const SERIES=()=>quick(()=>{const out=[];round=0;st.hp=1;for(let r=1;r<=5;r++){nextRound();let t=0,cd=0,click=.35,guard=false,was=false;const o={round:r,time:0,lost:0,torn:0,grabs:0,leaps:0},seen={};let mine=null,its=null;
    while(!['down','dead'].includes(state)&&t<200){tick(1/60);t+=1/60;cd-=1/60;keys.w=keys.shift=false;
      for(const[m,k]of[[me,'lost'],[foe,'torn']])for(const s of['L','R'])if(m.gone[s]&&!seen[k+s]){seen[k+s]=1;o[k]++}
      if(tugging()&&me.job!=mine){mine=me.job;o.grabs++}if(me.gripBy&&me.gripBy!=its){its=me.gripBy;o.leaps++}
      if(state!='fight')continue;o.time+=1/60;const d=me.pos.distanceTo(foe.pos);keys.w=d>5.4;view.pitch=-.25;view.idle=0;view.yaw=wrap(view.yaw+wrap(Math.atan2(foe.pos.x-me.pos.x,foe.pos.z-me.pos.z)-view.yaw)*.2);
      const threat=ai.mode=='tele'||foe.act&&foe.act.m.at&&foe.act.t<foe.act.m.at+.1;if(threat&&!was)guard=Math.random()<.6;was=threat;
      if(me.gripBy||tugging()){if((click-=1/60)<0){click=rnd(.8,1.2)/6;hit('L')}}
      else if(canPry()||canGrip()&&(ai.mode=='stun'||foe.parts['arm'+armAt()]<.5))want.e=time+.2;
      else if(threat&&!me.act&&guard)keys.shift=true;
      else if(d<6.5&&cd<0){hit(Math.random()<.5?'L':'R');cd=.25+Math.random()*.5}}
    o.end=state;o.armour=st.hp;out.push(o);if(state!='down'){st.hp=1;me.parts={...FULL};me.idle=null}}
  return out});

const fights=Object.fromEntries(PAIRS.map(p=>[p,[]])),odds={},bad=[],t0=Date.now(),jobs=[];
// every pairing in pieces, so they can run side by side
for(const p of PAIRS){const n=ROUNDS/5,step=Math.ceil(n/3);for(let i=0;i<n;i+=step)jobs.push({p,series:Math.min(step,n-i)});for(const c of RATES)jobs.push({p,c})}
const work=(url,j)=>browser(url,async({run,load,errors})=>{await load(j.p);
  await run(`hud.update=()=>{};for(const k in fx)if(typeof fx[k]=='function')fx[k]=()=>{}`);      // no display, no sparks: they decide nothing and take half the time
  if(j.series)for(let i=0;i<j.series;i++)fights[j.p].push(...await run(`(${SERIES})()`));
  else odds[j.p+j.c]=await run(`quick(()=>({arm:armOdds(${j.c},${TRIES}),keep:snatchOdds(${j.c},${TRIES})}))`,300);
  errors.push(...await run('errs'));if(errors.length)throw new Error(errors[0])}).catch(e=>bad.push(`${j.p} ${j.series?'fights':j.c+' clicks'}: ${e.message}`));

const avg=(a,f)=>a.length?a.reduce((s,x)=>s+f(x),0)/a.length:NaN,num=(x,n=0)=>isNaN(x)?'-':x.toFixed(n),table=(head,rows)=>[head,head.map(()=>'---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n'),name=p=>p.replace('/',' against ');
const share=s=>{const[w,n]=s.split(' ')[0].split('/');return Math.round(w/n*100)+'%'};
serve(path.join(ROOT,'game.html')).then(async url=>{await sideBySide(jobs,j=>work(url,j));if(bad.length)stop('Nothing written, something went wrong:\n  '+bad.join('\n  '));
  const F=PAIRS.map(p=>{const a=fights[p],won=a.filter(o=>o.end=='down'),sum=f=>a.reduce((s,x)=>s+f(x),0);return{p,a,won,stuck:a.filter(o=>o.end!='down'&&o.end!='dead').length,row:[name(p),`${won.length} of ${a.length}`,num(avg(a,o=>o.time))+' s',num(avg(won,o=>o.armour)*100)+'%',sum(o=>o.torn)+' of '+sum(o=>o.grabs),sum(o=>o.lost)+' of '+sum(o=>o.leaps)]}});
  const T=(what,key)=>table(['You against enemy',what,...RATES.map(c=>c+' clicks/s')],PAIRS.flatMap(p=>Object.keys(odds[p+3][key]).sort((a,b)=>a.startsWith('open')-b.startsWith('open')||b.replace('open ','')-a.replace('open ','')).map(k=>[name(p),(k.startsWith('open')?'stunned, ':'')+{1:'whole',.4:'at 40%',0:'broken'}[k.replace('open ','')],...RATES.map(c=>share(odds[p+c][key][k]))])));
  const md=`# Balance: what the numbers say

Made by \`node tools/balance.js\` (build the game first). Running it again gives slightly other numbers: with ${ROUNDS} rounds a share can be off by about ${Math.round(98/Math.sqrt(ROUNDS))} points either way, with ${TRIES} tries by about ${Math.round(98/Math.sqrt(TRIES))}.

"First" is the first mech, "light" the light one. The one named first is you.

## Fights

${ROUNDS} rounds for each pairing, as ${ROUNDS/5} series of rounds 1 to 5. After a win you are partly repaired, as in the game. After a loss you start the next round whole.

${table(['You against enemy','Rounds won','Average length','Your armour left, when you won','Your grabs that tore an arm off','Enemy grabs that tore your arm off'],F.map(f=>f.row))}

Rounds won, by round number:

${table(['You against enemy',...[1,2,3,4,5].map(r=>'Round '+r)],F.map(f=>[name(f.p),...[1,2,3,4,5].map(r=>f.won.filter(o=>o.round==r).length+' of '+f.a.filter(o=>o.round==r).length)]))}
${F.some(f=>f.stuck)?'\nRounds not over after 200 s, counted as not won: '+F.filter(f=>f.stuck).map(f=>`${name(f.p)} ${f.stuck}`).join(', ')+'\n':''}
**How the bot plays.** It walks up, throws a normal left or right punch every .25 to .75 s, and presses Shift for 60% of the enemy's punches. For the first mech that is a block; the light mech cannot block, there it is a sprint. It grabs an arm when the game shows the E, and clicks 6 times a second in every grab. It never dashes, aims low, or uses heavy punches, the jet slam or the Gutline. So these numbers compare the pairings with each other. They do not say how hard the game is for a person.

## Tearing off the enemy's arm

How often you win, ${TRIES} tries each (\`armOdds\`). The arm's state is in the second column; "stunned" is when the enemy is dazed.

${T("The enemy's arm",'arm')}

## Keeping your own arm

How often the enemy's leap ends with your arm still on, ${TRIES} tries each (\`snatchOdds\`), leaps that miss included.

${T('Your arm','keep')}
`;
  fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,md);console.log(md);console.log(`Written to ${path.relative(process.cwd(),OUT)} in ${Math.round((Date.now()-t0)/1000)} s`);process.exit(0)});
