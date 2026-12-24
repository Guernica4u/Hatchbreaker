# 3. Code recipes

Everything here was run before it was written down. Copy it, change it, keep the order.

## A new move, from nothing to finished

1. Say the move in one sentence, and name its five parts with times (`HOW_TO_MAKE_THINGS.md`, part 3)
2. Write it as a job (below)
3. Give it a key, a wait and a heat cost
4. Add it to `LIST` in `game_watch.js`, or no checking tool can see it
5. Pictures from the side and from the cockpit, `clips`, `jumps`
6. Fix, look again. Both mechs, both opponents
7. `node tools/test.js`, then write it into `HANDOFF.md`

## The example: a palm strike that knocks them back

A job is one function that is called every frame. It gets `j` (its own memory), `t` (seconds since it began), `d` (seconds since the last frame), `once(time, fn)` (does something exactly once), `a` (who does it) and `v` (who it is done to). It returns when it is over.

```js
// the worked example of the notes: a palm strike that knocks them back
JOBS.palm=(j,t,d,once,a,v)=>{
  const G=a==me?myGuard:a.guard,r=rightOf(a),f=fwdOf(a),HIT=.62,END=1.25;
  const to=v.pos.clone().sub(a.pos).setY(0),l=to.length()||1,dir=to.clone().divideScalar(l);
  const at=(x,y,z)=>a.pos.clone().addScaledVector(r,x).addScaledVector(f,z).setY(y);          // a point in your own frame: right, up, ahead
  const c=smooth(0,.42,t),u=clampN((t-.5)/(HIT-.5),0,1),out=smooth(HIT+.1,END-.1,t);            // coiled 0..1, striking 0..1, coming back 0..1
  // 1. the hand: one path from the wind-up to the target, then home
  j.p0??=a.J.wristR.localToWorld(V3(0,-.7,0));                                                  // start where the hand really is
  j.mark=v.J.torso.localToWorld(V3(0,1.2,1.05));                                              // every frame: it moves, and the hand has to go with it
  const wound=j.p0.clone().lerp(at(1.95,5.1,.2),c),p=wound.lerp(j.mark,u**2).lerp(at(1.3,5.2,2),out),n=dir.clone().applyAxisAngle(UP,-a.yaw);
  reach(a,'R',p,smooth(0,.12,t)*(1-smooth(END-.2,END,t)),.75,V3(-1.1,-.9,-.4),n.clone(),V3(0,1,.25));a.grip.R=.05;   // palm forward, fingers up, hand open
  // 2. the body does the work
  a.idle={...G,pel:[-.2*c+.3*u-.1*out,-.5-.35*c+.1*out,-.45*c+1.45*u-.9*out],prot:[2+9*u,0,-16*c+42*u-26*out],tor:[3+10*u-8*out,0,-30*c+74*u-44*out],
    fL:[1.05,1+u-.8*out,0,8,0],fR:[-1.15,-1.1,0,-30,8+30*u*(1-out)]};a.ease=u>0&&out<=0?32:12;
  // 3. close the distance: hang back, then lunge
  a.vel.copy(dir).multiplyScalar(clampN((l-(u<=0?5.8:out>0?5.6:4.6))*(u>0?20:6),-6,17));
  // 4. sound and effects, each exactly once
  once(.02,()=>snd.servo?.(.9,.3));once(.5,()=>{snd.swing(2,.2);snd.step(1.2,0);fx.dust(a.w('ankleR').setY(.08),1.2)});
  once(HIT,()=>{fx.impact(j.mark,v.facing(),1.2,'body',f);fx.chunks(j.mark,v.facing(),.8);v.dent('torso',j.mark,v.facing(),1);v.hitBy(f,j.mark,1.3);v.push.addScaledVector(dir,14);snd.hit(1.8,'body',0);freeze(.1);shake(.6);kick([-10,-6,6],[0,0,2.6]);if(v==foe){hurtFoe(.08,1,'body');if(state=='fight'){reel();ai.t=.9}}});
  return END};
```

Start it with `begin(me,'palm',foe)`. The enemy can do it to you with `begin(foe,'palm',me)`, because it only talks about `a` and `v`.

**What went wrong in the first version of this very example, and how the pictures showed it.** The target point was kept from the moment of the hit. You kept moving forward, the point stayed behind, and at .75 s the back of your own hand filled the whole screen. From the side it looked almost fine. Two changes: the target is worked out anew every frame, and he stops lunging once the hit has landed. **That is why both views are checked, and why more than the moment of the hit is.**

### Rules for a job

- Work out the target **every frame** from the thing itself. Never store a point in the world, except to start a throw from it
- Return `99` while it depends on something (a click battle, reaching the enemy), and a real time or `0` when done
- End with the hand weights at 0. The game sets them to 0 anyway, and a hand that is still stretched out would jump
- Leave safely: `state` can change in the middle. If the fight is over, let go and return 0
- Whatever you hide, open or hold must be undone in `dropAll()`, or the next round starts with it
- If it holds the enemy: set `v.gripBy=j` so his brain waits, and set it to `null` at the end

### Making it a real ability

```js
// near JET: how long until it can be used again
let palmCd=0;const PALM_WAIT=8;
function palmStrike(){if(palmCd>0||me.act||me.job||me.held||me.gripBy||st.hot||state!='fight'||me.dead('R'))return;palmCd=PALM_WAIT;begin(me,'palm',foe);warm(.18)}
// in drive(), every frame:            palmCd=Math.max(0,palmCd-d);
// in the keydown listener:            if(k=='q')palmStrike();
// in tick(), in what hud.update gets: abilities:[1-palmCd/PALM_WAIT, ...]
```

- `slam()` and `gutline()` belong to the light mech and start with `if(!LIT)`. Do the same the other way round for the first mech: `if(LIT)return`
- Keys in use: W A S D, Shift, Space, both mouse buttons, Q and 1, R and 2, E, F, Escape. **C is free: the core**
- The display draws the boxes already. They need `abilities:[0..1, 0..1]` (1 = ready) and `core:0..1`. `tick()` only sends them for the light mech today (`...LIT&&{abilities`): send them for the first mech too. The names on the boxes are in `slotBox` in `game_hud.js`
- Put it on the mech's card in the hangar (`CARD`, `kit`)

### Letting the enemy use it

In `think(d)`, before the ordinary modes, the way `foeSlam` does it: a timer, a distance, a chance. Then a **warning you can see for at least .5 s**: the eye flares (`ai.glow.emissiveIntensity=9`), `snd.telegraph(pan(foe.pos))`, and a wind-up pose. And a way out for the player: a dash makes it miss, or two solid punches stop it.

## A normal punch

Punches are data, not code: `MOVES` in `viewer.src.html` (first mech), `game_light.js` (light mech). A list of poses with times, and one event:

```js
l_cross:{name:'Cross',chain:.5,end:.98,keys:[
  {t:.17,e:'io', pel:[-.15,-.55,-.2],prot:[4,0,-18],tor:[4,0,-20],R:[1.8,-.4,.5,0],Rp:[.6,-.4,-1]},                            // coil
  {t:.3, e:'in', pel:[.2,-.62,.8],prot:[9,0,24],tor:[8,0,30],R:[.25,-.1,3.8,1],Rp:[1,-.5,0],Rw:[0,0,55],fR:[-1.05,-.8,0,-8,38]}, // strike
  {t:.4, e:'out',tor:[8,0,36],R:[.18,-.14,3.9,1]},                                                                              // carries on
  {t:.66,e:'io', R:[1.4,-.5,1.6,0]}],                                                                                           // comes back
 ev:[[.3,'hit','R',.8]]}
```

`e` is how it gets **to** that key: `in` speeds up (strikes), `out` slows down (follow-through), `io` both (wind-ups), `lin` even. The event time must be the time of the strike key. A `Larc`/`Rarc` on a key bends the fist's path (hooks). Add its name to `SETS`. The game finds the contact by itself and puts the fist exactly on the armour.

## Helpers you will use

| Call | Gives or does |
|---|---|
| `at(x,y,z)` (make your own, see the example) | a point right, up, ahead of you |
| `rightOf(a)`, `fwdOf(a)`, `UP` | directions |
| `a.w('wristR')`, `a.J.torso.localToWorld(V3(..))` | where a joint or a point on a part is, now |
| `hatchOf(v)`, `gutOf(v)`, `v.facing()` | the hatch, the belly, which way he looks |
| `reach(a,side,point,weight,length,pole,palm,aim)` | puts a hand there. `length` wrist to contact: .74 a palm, .86 fingertips on an edge. `pole` which way the elbow goes. `palm` which way the palm faces, `aim` where the fingers point, both in the mech frame |
| `a.grip.R` | 0 open, 1 a fist. `a.fan.R` spreads the fingers |
| `brace(a,v,vs,j)` | a point on his real armour for the free hand to push on |
| `v.hitBy(dir,point,k)` | his body jolts. `.3` a tug, `1` a punch, `1.5` huge |
| `v.push.addScaledVector(dir,k)` | shoves him. 5 a step, 14 thrown back |
| `v.jit=.03` | he trembles |
| `v.dent('torso',point,normal,k)` | a real dent |
| `hurtFoe(amount,k,'body')`, `hurtMe(amount,k)` | damage. 1 is all the armour there is. A jab about .02, a good punch .06, an ability .1 to .15 |
| `harm(v,'armL',x)` | wears a limb down |
| `reel()` then `ai.t=.9` | the enemy is dazed for that long |
| `warm(x)` | heat. A punch .04 to .11, a dash .2 to .27, an ability .1 to .2 |
| `freeze(s)`, `shake(k)`, `kick([pitch,yaw,roll],[side,up,ahead])`, `view.fovv+=60` | stop, shake, jolt the view, widen it for a moment |
| `follow=Object.assign(()=>point,{k:4,min:-.8})` | guides the view. `k` how fast, `min` how far down. Set it to `null` at the end |
| `blowOff(v,'hatch_top',velocity,spin)` | a part flies off with real weight |
| `v.ragdoll(push,onLand)`, `topple(v)` | falls as loose weights |
| `later(s,fn)` | does something after that many seconds |
| `line.lay(from,to,slack,t,hum)` | the cable. Slack 0 is dead straight, `hum` makes it tremble under load |
| `drape(j,P,c,face,d,damp)` | a pilot hanging by the chest from the point `c` |

`tools/reports/code-map.md` lists every function with its line. Make it new with `node tools/map.js`.

## People

The pilot is 1.8 m tall. Joints: `p_root p_chest p_head`, and with `L`/`R`: `p_upper p_fore p_hand p_thigh p_shin p_foot`. The model as it comes has its arms straight down: **that is the "default position" the owner complained about.** Never leave anyone in it.

Angles in degrees, `[x, y, z]`:
- `x` **minus swings a limb forward**: thigh -90 is sitting, upper arm -90 straight ahead, -160 overhead. Forearms bend with minus. **Knees bend with plus**
- `y` turns: head left and right
- `z` spreads: plus for the left side, minus for the right

These five were posed and looked at, front and side:

```js
const PEOPLE={
 atEase:t=>({p_upperL:[24,0,14],p_foreL:[-38,0,-42],p_upperR:[24,0,-14],p_foreR:[-38,0,42],p_thighL:[0,0,7],p_thighR:[0,0,-7],p_head:[Math.sin(t*.4)*2,Math.sin(t*.27)*7,0],p_chest:[-3+Math.sin(t*1.5)*.8,0,0]}),
 wrench:t=>({lower:.42,p_thighL:[-92,0,8],p_shinL:[92,0,0],p_thighR:[4,0,-6],p_shinR:[88,0,0],p_footR:[38,0,0],p_chest:[16,0,0],p_head:[10,Math.sin(t*.7)*8,0],p_upperL:[-62,0,10],p_foreL:[-46,0,0],p_upperR:[-70+Math.sin(t*5)*16,0,-8],p_foreR:[-52-Math.sin(t*5)*18,0,0]}),
 overhead:t=>({p_upperL:[-158,0,12],p_foreL:[-22,0,0],p_upperR:[-150+Math.sin(t*4)*8,0,-12],p_foreR:[-34+Math.sin(t*4+1)*14,0,0],p_chest:[-9,0,0],p_head:[-32,0,0],p_thighL:[-10,0,5],p_shinL:[10,0,0],p_thighR:[8,0,-5]}),
 typing:t=>({p_chest:[9,0,0],p_head:[14,Math.sin(t*.5)*10,0],p_upperL:[-34,0,8],p_foreL:[-62+Math.sin(t*9)*5,0,-8],p_upperR:[-34,0,-8],p_foreR:[-62+Math.sin(t*11+1)*5,0,8],p_thighL:[0,0,4],p_thighR:[0,0,-4]}),
 signal:t=>({p_upperL:[-14,0,20],p_foreL:[-30,0,0],p_upperR:[-150,0,-18+Math.sin(t*3)*20],p_foreR:[-20,0,Math.sin(t*3)*22],p_head:[-18,0,0],p_thighL:[0,0,8],p_thighR:[0,0,-8]})};
// every frame: const P=PEOPLE.wrench(t); figure.position.y=floor-(P.lower||0); for(const n in P)J[n]?.rotation.set(...P[n].map(v=>v*Math.PI/180))
```

- `atEase` pilots lined up, hands at the back · `wrench` kneeling at an ankle, one arm working · `overhead` both arms up into a knee or a hatch · `typing` at a screen or a tool cart · `signal` waving the crane in
- Give each person a different `t` (add 3.7 for each), or they all move together
- Kneeling: lower the figure by .42 and it stands right on the floor
- Hands must touch something. Put the person where the thing is, not the other way round
- All poses in use, also `sort`, `drive`, `radio`, `carry`, `run` and `climb`, are in `PEOPLE` in `game_hangar.js`. Walking (`legs`) is there too: thighs swing half a radian, knees bend as the leg comes through, the body bobs 3 cm

## Traps that cost hours

| Trap | What happens |
|---|---|
| Everything in the page shares one set of names | A second function called `choose`, `lerp` or `reel` silently replaces the first. Search before naming |
| Changing a shared pose in place | It adds up: slow wobble, then nonsense |
| `P.root.position` right after `S.attach` | The numbers jump because the frame changed, not the pilot |
| Setting a hand's weight to 0 while stretched | It snaps back in one frame. Fade it |
| A wrist turns at a limited speed | In a fast body turn the hand lags. Raise `a.hands.R.turn` (15 normal, 140 for a strike) |
| A foot in mid-step when he lunges | It used to jump 4 m. It has a speed limit now. Don't take it out |
| The view following something in your hand | It turns with you: you spin |
| Starting a job from the wrong state | Check: mid-punch, one arm gone, out of reach, armour already broken, overheated |
| A test in a hidden browser tab | Nothing draws, timers crawl. Step the game yourself |
| Another server on port 8137 | You test somebody else's game. Look at the address |
| Two copies of the page open | 35 MB each: the tab runs out of memory |
| Numbers that are true on one mech only | The light mech's nose sticks out 40 cm further |
