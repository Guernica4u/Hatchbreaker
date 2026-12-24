// Writes tools/reports/code-map.md: every function and every block of settings in the game's code, with its line and one sentence on what it does.   node tools/map.js
// Names and lines are read from the code each time. The sentences are in tools/map_notes.txt; new names without a sentence and sentences without a name are listed, and it ends with an error.
const fs=require('fs'),path=require('path'),here=f=>path.join(__dirname,f);
// Node has a full JavaScript reader inside (acorn), so nothing has to be installed. It only opens up with this switch
if(!process.execArgv.includes('--expose-internals'))process.exit(require('child_process').spawnSync(process.execPath,['--expose-internals',__filename,...process.argv.slice(2)],{stdio:'inherit'}).status??1);
let acorn;try{acorn=require('internal/deps/acorn/acorn/dist/acorn')}catch{console.error('This version of Node ('+process.version+') has no built-in acorn. It worked with v26.');process.exit(2)}
const FILES={'game.src.html':'The game: page, map, controls, hits, enemy, finishers, rounds','game_mech.js':'The mech: posing, legs, punches, dents, falling','game_hud.js':'The cockpit display','game_fx.js':'Sparks, dust, smoke, marks','game_sound.js':'All sound'};

const isFn=n=>!!n&&/Function/.test(n.type),once=n=>n?.type=='CallExpression'&&isFn(n.callee);      // once: (()=>{...})(), a function that runs a single time to make something
// a list or table of values. {value:x} is a slot a shader reads, and Array.from fills a pool: neither is a setting
const box=n=>n.type=='ObjectExpression'&&n.properties.length>0&&!(n.properties.length==1&&n.properties[0].key?.name=='value')||n.type=='ArrayExpression'&&n.elements.length>0;
const data=n=>!!n&&(n.type=='Literal'||n.type=='TemplateLiteral'||n.type=='UnaryExpression'&&data(n.argument)||n.type=='BinaryExpression'&&data(n.left)&&data(n.right)||box(n)||n.type=='CallExpression'&&!isFn(n.callee)&&n.callee.object?.name!='Array'&&n.arguments.some(box));
// a setting: a fixed table or number at the top of a file, or anything there with a name in CAPITALS, the way this code marks them
const setting=(n,d)=>d.init&&(n.kind=='const'&&data(d.init)||d.id.type=='Identifier'&&/^[A-Z][A-Z0-9_]+$/.test(d.id.name));
function read(file){let t=fs.readFileSync(here('../'+file),'utf8').replace(/\r/g,'');const lines=t.split('\n');if(file.endsWith('.html')){let o='',at=0;for(const m of t.matchAll(/<script>([\s\S]*?)<\/script>/g)){const a=m.index+8;o+=t.slice(at,a).replace(/[^\n]/g,' ')+m[1];at=a+m[1].length}t=o+t.slice(at).replace(/[^\n]/g,' ')}
  const list=[],text=n=>t.slice(n.start,n.end),unnamed=[],taken=new Set();
  // the outermost function of a file (makeHUD and so on) is only its wrapping: what is inside counts as the top
  const top=file.endsWith('.html')?0:1;
  const add=(kind,own,name,n,body)=>{const base=[...own.slice(top),name].join(' > ');let full=base;for(let i=2;list.some(e=>e.name==full);i++)full=base+' ('+i+')';list.push({kind,name:full,last:name,line:n.loc.start.line,ch:n.loc.start.column,end:n.loc.end.line,src:text(n),depth:own.length});if(body)taken.add(body);return name};
  const walk=(n,own,obj)=>{if(!n||typeof n.type!='string')return;let name=null,inner=obj;
    if(n.type=='FunctionDeclaration')name=add('function',own,n.id.name,n,n);
    else if(n.type=='VariableDeclaration'){for(const d of n.declarations){let q=null;if(d.id.type=='Identifier'){if(isFn(d.init))q=add('function',own,d.id.name,d,d.init);else if(once(d.init))q=add('runs once',own,d.id.name,d,d.init.callee);else if(own.length<=top&&setting(n,d))q=add('settings',own,d.id.name,d)}
          else if(once(d.init))q=add('runs once',own,text(d.id),d,d.init.callee);else if(own.length<=top&&setting(n,d))q=add('settings',own,text(d.id),d);
        if(isFn(d.init)||once(d.init)){const f=isFn(d.init)?d.init:d.init.callee;walk(f,[...own,q],null);if(once(d.init))d.init.arguments.forEach(a=>walk(a,own,null))}else{walk(d.id,own,null);walk(d.init,own,d.id.type=='Identifier'?d.id.name:null)}}return}
    else if(n.type=='ClassExpression'||n.type=='ClassDeclaration'){inner=n.id?.name||obj;add('class',own,inner,n)}
    else if((n.type=='Property'||n.type=='MethodDefinition'||n.type=='PropertyDefinition')&&!n.computed){const k=n.key.name??n.key.value,p=(obj?obj+'.':'')+k;if(isFn(n.value)){const q=add('function',own,p,n,n.value);walk(n.value,[...own,q],null);return}walk(n.value,own,p);return}
    else if(n.type=='AssignmentExpression'&&isFn(n.right)){const q=add('function',own,text(n.left),n,n.right);walk(n.right,[...own,q],null);return}
    else if(n.type=='AssignmentExpression'&&own.length<=top&&/^[A-Z][A-Z0-9_]+[.[]/.test(text(n.left))&&box(n.right)){add('settings',own,text(n.left),n);walk(n.right,own,null);return}
    else if(n.type=='AssignmentExpression'){walk(n.left,own,null);walk(n.right,own,n.left.type=='Identifier'||n.left.type=='MemberExpression'?text(n.left):null);return}
    else if(n.type=='CallExpression'&&/(^|\.)addEventListener$/.test(text(n.callee))&&n.arguments[0]?.type=='Literal'&&isFn(n.arguments[1])){const q=add('function',own,'on '+n.arguments[0].value,n,n.arguments[1]);walk(n.arguments[1],[...own,q],null);return}
    if(isFn(n)&&!taken.has(n))unnamed.push(n.loc.start.line+': '+text(n).slice(0,90));
    const o=name?[...own,name]:own;for(const k in n){const v=n[k];if(k=='type')continue;if(Array.isArray(v))v.forEach(x=>walk(x,o,/^(ObjectExpression|ClassBody|ClassExpression|ClassDeclaration|ArrayExpression|ConditionalExpression|LogicalExpression)$/.test(n.type)?inner:null));else if(v&&v.type)walk(v,o,/^(ObjectExpression|ClassExpression|ClassDeclaration|ConditionalExpression|LogicalExpression|SpreadElement)$/.test(n.type)?inner:null)}};
  walk(acorn.parse(t,{ecmaVersion:'latest',locations:true}),[],null);list.sort((a,b)=>a.line-b.line||a.ch-b.ch);
  for(const e of list){const w=e.last.replace(/^on /,'').split('.').at(-1).replace(/^\W*(\w+)[\s\S]*/,'$1');if(!lines[e.line-1].includes(w))throw new Error(`${file}: ${e.name} is not on line ${e.line}`)}
  return{list,unnamed,lines}}

if(process.argv[2]=='--raw'){const{list,unnamed}=read(process.argv[3]),n=+process.argv[4]||200;for(const e of list)console.log(`${e.kind[0]}${e.line} ${e.name} :: ${e.src.replace(/\s+/g,' ').slice(0,n)}`);console.log('UNNAMED',unnamed.length);process.exit()}
const notes={};let into=null;for(const l of fs.readFileSync(here('map_notes.txt'),'utf8').split(/\r?\n/)){if(!l||l[0]=='#')continue;if(/^\[.*\..*\]$/.test(l)){into=notes[l.slice(1,-1)]={};continue}
  const i=l.indexOf(' = '),k=l.slice(0,i);if(i<1||into[k])throw new Error('map_notes.txt: this line is broken or there twice: '+l);into[k]=l.slice(i+3)}
const wrong=[],parts=[],cell=x=>x.replace(/\|/g,'\\|');let all=0;
for(const f in FILES){const{list,unnamed}=read(f),left=new Set(Object.keys(notes[f]||{}));all+=list.length;
  const rows=list.map(e=>{const s=notes[f]?.[e.name];left.delete(e.name);if(!s)wrong.push(`${f}:${e.line} ${e.name} has no sentence`);return`| ${e.line} | \`${cell(e.name)}\` | ${e.kind} | ${cell(s||'**no sentence yet**')} |`});
  for(const k of left)wrong.push(`${f}: there is a sentence for ${k}, but it is not in the code`);
  parts.push(`## ${f}\n\n${FILES[f]}. ${list.length} entries. ${unnamed.length} small functions without a name are not listed; look at the entry above them.\n\n| Line | Name | What | What it does |\n|---:|---|---|---|\n${rows.join('\n')}\n`)}
fs.writeFileSync(here('reports/code-map.md'),`# Map of the code\n\nMade by \`node tools/map.js\`. Run it again after a change, because the lines move. The sentences are in \`tools/map_notes.txt\`.\n\n- \`a > b\` means: b is inside a. \`(2)\` means: the second one with the same name.\n- **function**: does something. **runs once**: a function that runs a single time to make something. **settings**: fixed values at the top of a file. **class**: a kind of thing with its own functions.\n- Many lines are very long. Go to the line, then search for the name.\n- Not listed: settings inside a function, and the small programs for the graphics card, which stand in the code as text.\n\n${parts.join('\n')}`);
console.log(all+' entries, '+wrong.length+' problems');if(wrong.length){console.error(wrong.join('\n'));process.exit(1)}
