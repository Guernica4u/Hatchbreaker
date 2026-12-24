// Steps through every punch, ability, finisher, fall and arm grab frame by frame, measures how deep arms, hands and feet go into the other mech or the ground,
// and writes every case deeper than 10 cm to tools/reports/clipping.md. Changes nothing in the game. Takes about a minute and a half.
//   node build_game.js && node tools/clipping.js        (--out some/file.md writes somewhere else)
// The moves are in clip_scenes.js, the measuring in clip_page.js.
const fs=require('fs'),path=require('path'),{serve,sideBySide,browser,stop,PAIRS}=require('./browser.js');
const i=process.argv.indexOf('--out'),OUT=path.resolve(i>0?process.argv[i+1]:path.join(__dirname,'reports','clipping.md')),LIMIT=.1,t0=Date.now();
const code=['clip_page.js','clip_scenes.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+';0',GROUPS=['finish','you','rest','enemy'],rows=[],bad=[];let moves=0;
const work=(url,[pair,g])=>browser(url,async({run,load,errors})=>{await load(pair);await run(code);
  const[a,b]=pair.split('/');for(const[name,found]of await run(`scenes('${g}')`)){moves++;const cases=Object.entries(found).filter(([,c])=>c.d>LIMIT).map(([k,c])=>{const[who,part,into]=k.split('|');return{...c,who,part,into}}).sort((x,y)=>y.d-x.d);
    for(const ground of[true,false]){const l=cases.filter(c=>(c.into=='ground')==ground);if(l.length)rows.push({pair:`${a} / ${b}`,g,name,ground,l,d:l[0].d,kind:/punch/.test(name)?'punch':/ arm\b|hatch of an armless/.test(name)&&!/one arm|ends you|falls/.test(name)?'grip':'move'})}}
  errors.push(...await run('errs'));if(errors.length)throw new Error(errors[0])}).catch(e=>bad.push(`${pair} ${g}: ${e.message}`));
const cm=d=>Math.round(d*100),SIDE={L:'left ',R:'right '},one=c=>`${c.who}: ${SIDE[c.side]||''}${c.part} into ${c.into=='ground'?'the ground':c.who=='you'?"the enemy's "+c.into:'your '+c.into}`,also=l=>l.slice(1).map(c=>`${c.who} ${c.part}${c.into=='ground'?'':' > '+c.into} ${cm(c.d)} cm at ${parseFloat(c.at)} s`).join(', ');
const table=l=>l.length?['| Depth | You / enemy | Move | Moment | Deepest | Also deeper than 10 cm |','|---|---|---|---|---|---|',...l.sort((x,y)=>y.d-x.d).map(r=>`| ${cm(r.d)} cm | ${r.pair} | ${r.name} | ${r.l[0].at} | ${one(r.l[0])} | ${also(r.l)} |`)].join('\n'):'None.';
serve(path.join(__dirname,'..','game.html')).then(async url=>{await sideBySide(GROUPS.flatMap(g=>PAIRS.map(p=>[p,g])),j=>work(url,j));if(bad.length)stop('Nothing written, something went wrong:\n  '+bad.join('\n  '));
  const n=l=>l.reduce((s,r)=>s+r.l.length,0),is=(k,g)=>rows.filter(r=>r.kind==k&&r.ground==g),ground=rows.filter(r=>r.ground);
  const md=`# Where metal goes through metal, or into the ground

Made by \`node tools/clipping.js\` (build the game first). ${moves} moves, each played once in every pairing it exists in, looked at in every frame. Cases deeper than 10 cm: ${n(ground)} into the ground, ${n(rows)-n(ground)} into the other mech.

**How to read it.** One row is one move in one pairing, worst first. "Depth" is how far the deepest point is below the nearest surface. An arm that goes right through a forearm therefore shows about half the forearm's thickness (45 to 50 cm), not more. The last column has every other case of that move, with its own depth and moment. "Moment" is the time since the move began; behind it stands which part of it was playing (\`rip\`, \`grab\`, \`gut\` is the Gutline, \`arm\` the arm grab, \`pry\` the hatch battle) and how far into that part.

**How exact.** The mechs are measured as blocks of 4 cm, so a depth can be a few cm off. Gaps narrower than about 16 cm count as solid. Dents count as they are at that moment. Falls and fights have some chance in them, so another run gives slightly other depths. Only arms, hands and feet are followed, not hulls or knees, and not torn-off pieces, the harpoon or the pilots.

**To see one again:** load \`tools/dev.js\`, \`tools/clip_page.js\` and \`tools/clip_scenes.js\` into the page, then \`ONLY='the move'; scenes('group')\`, with the group from the heading.

## Into the ground

Groups: \`finish\`, \`rest\`, \`you\`, \`enemy\`.

${table(ground)}

## Into the other mech: abilities, finishers, falls

Groups: \`finish\`, \`rest\`. "Launch", "thrash", "hurl" and "stomp" are not used by any mech in the game now.

${table(is('move',false))}

## Into the other mech: arm grabs and the hatch battle

Group: \`rest\`. A hand around an arm is meant to touch it, so part of this is the grip itself.

${table(is('grip',false))}

## Into the other mech: punches

Groups: \`you\`, \`enemy\`, thrown from 4.6 m apart. ${rows.some(r=>r.name.startsWith('both: stand'))?'Some parts already overlap when both only stand in guard there, see above.':'When both only stand in guard there, nothing overlaps by more than 10 cm.'}

${table(is('punch',false))}
`;
  fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,md);console.log(`${moves} moves, ${n(rows)} cases deeper than 10 cm. Written to ${path.relative(process.cwd(),OUT)} in ${Math.round((Date.now()-t0)/1000)} s`);process.exit(0)});
