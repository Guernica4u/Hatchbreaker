// Finds syntax errors in every script packed into game.html. Prints nothing when all is well.  node tools/check.js
const s=require('fs').readFileSync(require('path').join(__dirname,'..',process.argv[2]||'game.html'),'utf8');[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m,i)=>{try{new Function(m[1])}catch(e){console.log(i,m[1].slice(0,80),e.message);process.exitCode=1}})
