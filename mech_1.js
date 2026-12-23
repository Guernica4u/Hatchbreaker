// The mech we have, described in one place: everything about its body, moves and habits that another mech would have differently.
// build_game.js pastes this into game_mech.js. A mech finds its description in `mech.spec`; joints and limb lengths come from the model itself.
// Metres, seconds, degrees. Points marked "hull" are measured from the torso joint: x to its own left, y up, z forward. V3 = a point.
MECHS.mech_1=(()=>{
// punches thrown from behind the guard: shorter and lighter than the open ones, but whole-body punches. The other arm stays up
{const[,a,,,b,c]=MOVES.hook.keys;a.L=[.1,-.02,3.0,1];a.Larc=[1.9,.05,1.5,1];a.pel=[-.12,-.76,.42];b.L=[-.5,-.05,2.95,1];c.L=[-.55,-.1,2.9,1];c.pel=[-.12,-.76,.46]}
Object.assign(BLOCK,{L:[.84,.22,1.72,0],R:[.84,.17,1.72,0]});
const GP={};{
GP.gRam=['L',.62,.3,[{t:.17,e:'out',pel:[-.12,-.7,-.2],prot:[4,0,9],tor:[10,0,20],L:[1.25,-.55,.75,0],Lp:[.6,-.6,-1]},{t:.31,e:'in',pel:[.08,-.78,.45],prot:[6,0,-14],tor:[9,0,-22],L:[.3,-.4,3.45,1],Lp:[1,-.6,0],Lw:[0,0,-40]},{t:.31,e:'lin',ram:[0]},{t:.35,e:'out',ram:[1]},{t:.42,e:'out',tor:[9,0,-26],L:[.28,-.45,3.55,1],ram:[1]},{t:.75,e:'io',ram:[0]}]];
GP.gHookL=['L',.64,.33,[{t:.19,e:'out',pel:[.16,-.75,-.1],prot:[4,-2,12],tor:[11,-3,26],L:[2.0,-.35,.8,0],Lp:[.8,.1,-1]},{t:.34,e:'in',pel:[-.1,-.8,.3],prot:[6,2,-16],tor:[11,3,-28],L:[.3,-.1,3.05,1],Larc:[1.7,0,1.4,1],Lp:[1,.12,.1],Lw:[0,0,-70]},{t:.46,e:'out',tor:[11,4,-36],L:[.05,-.1,3.0,1]}]];
GP.gUpL=['L',.68,.35,[{t:.2,e:'out',pel:[.15,-1.1,0],prot:[8,3,8],tor:[16,4,16],L:[1.2,-1.55,.8,0],Lp:[.5,-.4,-1]},{t:.36,e:'in',pel:[0,-.45,.38],prot:[0,-2,-12],tor:[0,-2,-18],L:[.35,.35,2.75,1],Larc:[.9,-1.7,2.7,1],Lp:[.6,-1,-.1]},{t:.48,e:'out',pel:[0,-.35,.42],tor:[-5,-3,-22],L:[.36,1.0,2.4,1]}]];
GP.gCross=['R',.62,.29,[{t:.16,e:'out',pel:[.12,-.7,-.2],prot:[4,0,-9],tor:[10,0,-20],R:[1.25,-.5,.75,0],Rp:[.6,-.6,-1]},{t:.3,e:'in',pel:[-.05,-.78,.45],prot:[6,0,14],tor:[9,0,24],R:[.27,-.38,3.45,1],Rp:[1,-.55,0],Rw:[0,0,60]},{t:.41,e:'out',tor:[9,0,29],R:[.23,-.42,3.55,1]}]];
GP.gHookR=['R',.64,.33,[{t:.19,e:'out',pel:[-.16,-.75,-.1],prot:[4,2,-12],tor:[11,3,-26],R:[2.0,-.35,.8,0],Rp:[.8,.1,-1]},{t:.34,e:'in',pel:[.1,-.8,.3],prot:[6,-2,16],tor:[11,-3,28],R:[.1,.05,2.7,1],Rarc:[2.5,.1,2.2,1],Rp:[1,.18,.1],Rw:[0,0,60]},{t:.46,e:'out',tor:[11,-4,36],R:[.02,0,2.85,1]}]];
GP.gChop=['R',.68,.36,[{t:.21,e:'out',pel:[-.08,-.5,-.2],prot:[-2,1,-8],tor:[0,2,-16],R:[1.2,1.45,.7,0],Rp:[1,.2,.2]},{t:.37,e:'in',pel:[.05,-.95,.42],prot:[12,-1,12],tor:[18,-2,18],R:[.3,-.75,2.85,1],Rarc:[.7,1.7,2.7,1],Rp:[1,-.1,.1]},{t:.49,e:'out',tor:[22,-2,20],R:[.25,-1.2,2.6,1]}]]}
const SLOW=1.42;for(const k in GP){const[h,pw,at,keys]=GP[k];for(const q of keys)q.t*=SLOW;MOVES[k]={name:'Guard punch',jab:1,chain:.8,end:1.3,keys,ev:[[at*SLOW,'hit',h,pw+.18]]}}
const GSET={L:['gRam','gHookL','gUpL'],R:['gCross','gHookR','gChop']};
// as you see your own arms from inside, and as the enemy holds them
const inside={...GUARD,L:[1.5,-.95,1.9,0],R:[1.46,-.92,1.8,0]},insideBlock={...BLOCK,L:[.87,-.04,2.0,0],R:[.87,-.1,2.02,0],Lp:[.7,-1,.1],Rp:[.7,-1,.1]},outside={...GUARD,L:[1.72,-.85,1.0,0],R:[1.72,-.8,.85,0]};
// powered down, both hands out to grab an arm, and dazed
const off={...GUARD,pel:[0,-.95,-.05],prot:[7,0,0],tor:[17,0,0],L:[1.5,-2.35,.6,0],R:[1.5,-2.35,.6,0],Lp:[1,-.2,-.8],Rp:[1,-.2,-.8]};
const reach={...GUARD,pel:[0,-.7,.1],prot:[3,0,0],tor:[11,0,0],L:[2.05,-.15,1.55,0],R:[2.05,-.05,1.6,0],Lp:[1,-.7,-.4],Rp:[1,-.7,-.4]};
// beaten: down on the right knee, left foot forward, arms hanging. Both feet and the knee sit on the ground
const kneel={...GUARD,pel:[0,-2.12,0],prot:[5,0,0],tor:[13,3,4],L:[1.75,-2.25,.75,0],R:[1.7,-2.3,.55,0],Lp:[1,-.3,-.8],Rp:[1,-.3,-.8],fL:[1.0,1.3,0,8,0],fR:[-.95,-3.0,0,-6,105]};
const buckle=chans({name:'Buckle',chain:9,end:1.5,keys:[{t:.3,e:'out',pel:[.18,-.7,-.4],prot:[-3,4,6],tor:[-10,5,10],L:[2.0,-1.0,.9,0],R:[2.0,-.9,.7,0]},{t:.4,e:'io',fL:[1.0,1.3,0,8,0]},{t:.82,e:'in',pel:[.05,-2.02,-.05],prot:[8,-2,2],tor:[24,-2,6],L:[1.9,-1.9,1.1,0],R:[1.9,-1.9,.9,0],fR:kneel.fR},{t:.95,e:'out',pel:[.05,-2.16,0],tor:[31,-3,5],L:[1.7,-2.3,1.2,0],R:[1.7,-2.3,1.0,0]},{t:1.45,e:'io',pel:kneel.pel,prot:kneel.prot,tor:kneel.tor,L:kneel.L,R:kneel.R}],ev:[[.38,'stomp','L',.7],[.82,'stomp','R',1.5]]});
const slump={...GUARD,pel:[.12,-1.0,-.12],prot:[7,3,3],tor:[25,6,5],L:[1.7,-2.35,.7,0],R:[1.6,-2.35,.5,0],Lp:[1,-.3,-.8],Rp:[1,-.3,-.8],fL:[1.25,.8,0,20,0],fR:[-1.2,-.75,0,-26,0]};
const reel=chans({name:'Reel',chain:9,end:1.6,keys:[{t:.2,e:'out',pel:[.1,-.6,-.55],prot:[-5,3,-6],tor:[-15,4,-10],L:[2.2,-.7,.8,0],R:[2.1,-.6,.6,0]},{t:.42,e:'io',fR:slump.fR},{t:.62,e:'in',pel:[.15,-1.2,-.2],prot:[9,3,4],tor:[31,6,8],L:[1.9,-2.0,1.2,0],R:[1.8,-2.0,1.0,0]},{t:.7,e:'io',fL:slump.fL},{t:.95,e:'out',pel:[.1,-.93,-.1],tor:[20,5,3],L:[1.7,-2.4,.6,0],R:[1.6,-2.4,.45,0]},{t:1.55,e:'io',pel:slump.pel,prot:slump.prot,tor:slump.tor,L:slump.L,R:slump.R}],ev:[[.42,'stomp','R',1],[.7,'stomp','L',.8]]});
// coming down out of the sky: slam into a deep crouch on one knee and a fist, hold it, then get up
const falling={...GUARD,pel:[0,-.5,0],prot:[-6,0,0],tor:[10,0,0],L:[2.3,.1,-.2,0],R:[2.2,.2,-.3,0],Lp:[.6,-.6,-1],Rp:[.6,-.6,-1],fL:[.95,.75,.35,10,30],fR:[-.95,-.55,.7,-12,45]};
const land=chans({name:'Land',chain:9,end:2.75,keys:[{t:.02,e:'lin',fL:[1.15,1.35,0,12,0],fR:[-1.05,-1.9,0,-10,80]},{t:.09,e:'out',pel:[0,-2.15,.25],prot:[15,-6,0],tor:[44,-13,-16],L:[2.35,-.35,-.6,0],R:[.55,-3.0,1.3,0],Lp:[.5,-.4,-1],Rp:[1,-.2,-.4]},{t:.32,e:'io',pel:[0,-2.05,.22],prot:[13,-6,0],tor:[40,-12,-15]},{t:1.15,e:'io',pel:[0,-2.0,.2],prot:[12,-5,0],tor:[37,-11,-14],L:[2.2,-.6,-.4,0],R:[.6,-2.95,1.25,0]},{t:1.45,e:'io',pel:[0,-1.9,.25],prot:[8,-2,0],tor:[12,-2,-4],L:[1.9,-1.3,.4,0],R:[1.4,-2.2,.9,0]},{t:2.0,e:'io',fR:GUARD.fR,pel:[-.12,-1.05,.12],prot:[6,0,0],tor:[17,0,5]},{t:2.35,e:'io',fL:GUARD.fL,pel:[.05,-.5,0],prot:[3,0,0],tor:[4,0,-4]}],ev:[[2.0,'stomp','R',.9],[2.35,'stomp','L',.7]]});
const stun={...GUARD,pel:[.05,-.85,-.12],prot:[4,2,4],tor:[8,4,3],L:[1.55,-2.35,.55,0],R:[1.5,-2.3,.5,0],Lp:[1,-.2,-.8],Rp:[1,-.2,-.8]};
return{name:'mech_1',model:'mech.glb',
// colours laid over the model's own, [armour, inside of the cockpit]: own = when you wear it (null = as it is), foe = when the enemy does
paint:{own:null,foe:['#c98f74','#e6d6c8']},

/* ---- how it moves and fights ---- */
moves:MOVES,sets:SETS,guardSets:GSET,                       // every punch, the order each fist throws them in, and the ones from behind the guard
poses:{inside,insideBlock,outside,block:BLOCK,off,reach,stun,falling,kneel,slump,buckle,reel,land},
// walk is metres a second; back and side are shares of it. busy = while punching. hop, retreat and turn (radians a second) are only for the enemy
speed:{walk:5,back:.75,side:.85,guard:2.4,busy:1.7,gripped:.6,dash:22,ram:17,hop:[15,13],retreat:4.4,turn:{free:2.4,punch:.8,stun:.5}},
armour:1,limb:1,power:1,                                    // 2 = takes twice as much on the hull, twice as much on each limb, hits twice as hard
// what each thing costs (1 = overheated), and the cooling: per second, per second once overheated, seconds before it starts, and where an overheat ends
heat:{guardPunch:.045,punch:.11,smash:.2,dash:.27,ram:.16,grapple:.2,cool:.36,hotCool:.42,rest:.85,clear:.25},
// how it fights as an enemy. What each one means is explained at WAYS in game.src.html
style:{go:.55,answer:.8,wait:1,near:5.8,orbit:2.4,run:4.2,dart:3.5,leave:1.4,chain:[.65,.35],rest:1,guard:0,shield:false,hop:false,punish:0,low:.2,grab:1,grabWait:11,back:[.35],sore:{go:.75}},
finish:{hand:'crush',none:'butt'},                          // with the pilot in the hand, and with no arms left. See JOBS

/* ---- distances, from the middle of one mech to the middle of the other ---- */
range:{finish:7.5,grapple:6.4,slip:6.3,lunge:6.2,lungeTo:4.8,mark:6.6,ram:4.5,strike:4.3,strikeLow:.35,foeStrike:4.35,windUp:5,standOver:4.2,startRip:4.5},
room:{fight:3.95/2,job:1.6},                                // half the closest it lets another mech come
// where it stands for each move, with the other one kneeling or slumped on its feet. back = steps back while pulling the pilot out, spill = when he falls out on the sand
gaps:{arm:3.75,butt:4.6,spill:6.5,back:.8,hatch:{kneel:3.6,slump:3.8},grab:{kneel:5.1,slump:4.6},boot:{kneel:4.3,slump:4.7}},

/* ---- hit boxes, in the model's rest pose ---- */
boxes:[['torso','body',-.6,.6,5.2,6.5,-1,1.05],['torso','body',-.94,.94,5.3,6.95,-1.2,.72],['torso','head',-.55,.55,6.5,7.2,-.8,1.04],['torso','head',-.42,.42,7.2,7.75,-.7,.5],['torso','body',-1,1,6.9,7.55,-.66,.5],['torso','body',-.66,.66,5.5,7.2,-1.6,-.9],['pelvis','body',-.66,.66,3.55,4.7,-.6,.75]],
limbs:[['shoulder','arm',.82],['elbow','arm',.85],['wrist','arm',.8],['hip','body',.8],['knee','body',.8]],      // boxes taken from the model, shrunk by this much
fists:{L:[['wristL',V3(0,-.76,0),.34],['ramL',V3(-.01,-.4,0),.27]],R:[['wristR',V3(0,-.76,0),.36]]},           // what connects: joint, point on it, radius
hull:[1.32,1.5,-2.2,.8],                                    // its own arms stay out of this: half width, half depth, bottom, top, from between the shoulders

/* ---- weight and footwork ---- */
springs:{tor:[11,.42,34],pel:[12,.5,.75]},                  // how the body gives when hit: stiffness, damping, limit
chest:[5.4,1.6],                                            // a hit this high pushes straight back, this much higher or lower tips it over
step:{far:.5,turn:.42,settle:.14,move:.25,leash:1.35},      // a foot steps when it is this far from where it belongs
crouch:1.05,lame:.3,                                        // hips down for a low punch, and for each dead leg
deadArm:{reach:2.6,drop:2.58,out:.22,ahead:.12,sag:V3(.05,-.17,.03)},
ram:{stroke:.36,rod:[.05,.55,.24,.27]},                     // the piston on the left arm: travel; rod radius, length, spacing, height
// falling as a heap of weights: radius and how much of a shove each takes; then the closest that parts of it can fold together
rag:{hip:[.6,.25],shoulder:[.72,1],elbow:[.45,.7],wrist:[.42,.5],knee:[.5,.1],ankle:[.5,0],front:[V3(0,1.3,.95),.08,.8],back:[V3(0,1.7,-1.45),.08,.8],top:[V3(0,2.9,.1),.12,1.2],lie:1.06,fold:{leg:1.15,arm:1,elbow:2.5,across:1.9,hull:1.15,knees:1.1}},

/* ---- the cockpit ---- */
eye:{at:V3(0,2.47,-.1),height:7},                           // hull. Height is for aiming the view
look:{fight:6.2,job:5,hatch:5.5,middle:4.5,drop:5.6,landed:4.6},                       // heights the other player's view aims at when this is what they face
// your own shoulders: which part of the hull is kept as the mount, and the plates of the cover that closes it: [radius, width, x, paint, up, forward, sides]
mount:{x:.93,y:1.88,z:-.05,r:.52,cover:[[.45,.05,.92,0],[.33,.05,.89,1],[.27,.06,.87,0],[.12,.08,.83,1,0,0,6]],bolts:[8,.028,.04,.885,.39],torn:[.12,.7,.85]},
flex:{from:[.5,-2.1,1.1],to:[.5,-.86,2.3]},                 // the arm check at start-up: right, up, forward, from the shoulder and from the eye

/* ---- places on it, all hull ---- */
at:{seat:V3(0,1.27,-.03),lamp:V3(0,2.15,.35),hatch:V3(0,2.05,1),seam:V3(0,1.9,1.1),plate:V3(0,1.6,1.05),chest:V3(0,1.7,1),core:V3(0,1.4,.3),smokeA:V3(.5,2.4,-1.1),smokeB:V3(-.55,1.4,.7),wreckA:V3(.3,1.8,.6),wreckB:V3(-.3,1.8,.6),
  kick:{kneel:V3(0,2.3,1.05),slump:V3(0,2.05,1.05)},kicked:{kneel:V3(0,2.3,1.1),slump:V3(0,2.05,1.1)},kickView:V3(0,1.6,.6)},
stump:[.14,1],loose:V3(.16,.05,.34),                            // how far in the torn end sits and its size, and how a shoulder comes out of its socket (left one)
cabin:{in:{kneel:.38,slump:.3},out:1.75},                   // how far short of the seat a hand stops, and how far it has to come back out

/* ---- where others hold it ---- */
// where the left hand braces the wreck while the right one goes in: palm on the front of its right shoulder, fingers hooked over the top. wide = the same, further out, for the pilot grab
hold:{p:V3(-.8,2.5,1.1),wide:V3(-.8-.15,2.5,1.3),pole:V3(1.3,-1.2,-.2),palm:V3(0,-.45,1),aim:V3(-.05,.85,.5)},
// the grip on the doors: where on the edge, how the hand turns from the first grab (0) to the open door (1), and which way the elbow sits, in the frame of the one who pulls
doors:{top:V3(.36,-1.12,1.35),low:V3(-.27,1.2,.42),
  R:{pole:V3(-1.7,.5,-.5),aim:[V3(.12,-1,.2),V3(.1,-.75,.75)],palm:[V3(0,.2,1),V3(0,.75,.75)],off:[V3(0,-.34,.08),V3(0,-.3,.1)]},
  L:{pole:V3(1.5,-1,-.35),aim:[V3(-.5,.9,.25),V3(-.35,.1,1)],palm:[V3(0,-.2,1),V3(0,-1,.15)],off:[V3(0,.24,.12),V3(0,.32,.2)]}},
// where on the forearm a hand closes (0 = the elbow, 1 = the wrist; high up, for leverage), how deep the palm sits, how tight the fist
forearm:{at:.24,sink:.06,fist:.5},

/* ---- its hands ---- */
// palm = right hand, from the wrist joint. The others are how far from the wrist the hand touches: closed round something, laid flat, fingers hooked, holding a torn arm, open. grip = how far it shuts on a pilot
hand:{palm:V3(.19,-.78,.02),hold:.74,flat:.62,hook:.86,torn:.78,open:.8,grip:.54,arm:[[-.35,.62],[-1.0,.6],[-1.45,.5]]},      // arm: a thick line down the hand and forearm that your view keeps clear of
// where it carries a pilot: up in front of the glass, a little to the right. foe = the same for the enemy, measured from its eye
carry:{y:6.45,right:.12,ahead:2.3,look:6.3,foe:{y:-.75,ahead:2.35}},
butt:{kneel:{gap:3.15,y:-1.5,z:.55,tor:36},slump:{gap:3.0,y:-.75,z:.5,tor:30},at:.46},       // the headbutt: how far short of their hatch it stands, and how low, how far forward and how bent over it is when it lands
sling:{back:.2,go:.4,wind:[2.35,.15,4.7],fling:[1.45,2.65,5.75]}}})();                       // throwing a torn arm aside: when it is wound up and let go, and where the hand is: out, forward, height
