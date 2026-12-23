// A stand-in for the first new class, only here to prove that two different mechs can fight: the mech we have at 94% size, in another colour.
// Not in the normal game. See it with game.html?me=mech_2 or ?foe=mech_2. The real mech_2 replaces this whole file with a description like mech_1.js and has its own model
MECHS.mech_2=(()=>{const s=.94,b=MECHS.mech_1,G=structuredClone(Object.fromEntries(Object.entries(b).filter(([k])=>!['moves','poses'].includes(k)&&!hasPoint(b[k]))));
function hasPoint(o){return!!o&&typeof o=='object'&&(!!o.isVector3||Object.values(o).some(hasPoint))}
const n=x=>typeof x=='number'?x*s:x?.isVector3?x.clone().multiplyScalar(s):Array.isArray(x)?x.map(n):x&&typeof x=='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,n(v)])):x;      // everything in it is a length
const some=(o,...k)=>({...o,...Object.fromEntries(k.map(q=>[q,n(o[q])]))}),first=(a,c)=>a.map((x,i)=>i<c?x*s:x);
// poses and moves: hips, fists and feet are places, the rest are angles and directions
const pose=p=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,/^(pel|[LR]|f[LR]|[LR]arc)$/.test(k)?first(v,3):v])),move=m=>chans({...m,keys:m.keys.map(pose)});
const grip=q=>({...q,off:n(q.off)});
return{...G,name:'mech_2',scale:s,paint:{own:['#8ea0ad','#ffffff'],foe:['#7f93b8','#c8d4e6']},
moves:Object.fromEntries(Object.entries(b.moves).map(([k,m])=>[k,move(m)])),poses:Object.fromEntries(Object.entries(b.poses).map(([k,p])=>[k,p.keys?move(p):pose(p)])),
range:n(b.range),room:n(b.room),gaps:n(b.gaps),boxes:b.boxes.map(([j,z,...q])=>[j,z,...n(q)]),fists:n(b.fists),hull:n(b.hull),chest:n(b.chest),step:some(b.step,'far','settle','move','leash'),
crouch:n(b.crouch),lame:n(b.lame),deadArm:n(b.deadArm),ram:n(b.ram),eye:n(b.eye),look:n(b.look),flex:n(b.flex),at:n(b.at),stump:n(b.stump),loose:n(b.loose),cabin:n(b.cabin),carry:n(b.carry),
rag:Object.fromEntries(Object.entries(b.rag).map(([k,v])=>[k,!Array.isArray(v)?n(v):v[0].isVector3?[n(v[0]),v[1]*s,v[2]]:first(v,1)])),
mount:{...n(b.mount),cover:b.mount.cover.map(([r,w,x,paint,y=0,z=0,sides=12])=>[r*s,w*s,x*s,paint,y*s,z*s,sides]),bolts:b.mount.bolts.map((x,i)=>i?x*s:x)},
hold:some(b.hold,'p','wide'),doors:{top:n(b.doors.top),low:n(b.doors.low),R:grip(b.doors.R),L:grip(b.doors.L)},forearm:some(b.forearm,'sink'),hand:{...n(b.hand),grip:b.hand.grip},
butt:{kneel:some(b.butt.kneel,'gap','y','z'),slump:some(b.butt.slump,'gap','y','z'),at:b.butt.at},sling:some(b.sling,'wind','fling')}})();
