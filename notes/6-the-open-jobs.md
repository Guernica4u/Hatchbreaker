# 6. A full brief for every open job

The list of jobs and their order is in `HANDOFF.md`. Here is how to do each one well the first time: the beats, what every part of the body does, what you see from the cockpit, what it sounds like, and what will go wrong. Times and numbers are a starting point. If the pictures say otherwise, believe the pictures, and write the new numbers here.

---

## A. Ram Shot (first mech, Q)

*The piston on his left arm fires as the fist lands. Goes through a block, launches them back.*

The idea to get across: **two hits in one, the fist and then the gun inside it.**

| Time | Body | From the cockpit | Sound and effects |
|---|---|---|---|
| 0 to .1 | Weight drops, left shoulder back | Left fist sinks out of guard, lower left | `servo` |
| .1 to .45 | Hips turned -25, torso -38 (left side back), left fist by the ribs at 2 m out. Piston pulls in (`ram` 1 → 0) in two clicks | The arm fills the left edge, you **see** the piston slide back. A small glow in the slot behind it | two metal clacks, a rising hiss, a wisp of steam |
| .45 to .53 | Held. Tiny tremble | Everything still. This half-breath is what sells it | almost silent |
| .53 to .66 | Step and lunge from 6 m to 4.6 m, hips and torso through to +25 and +38, fist straight out | Fist goes to the middle, under your eye line | `swing(2)`, dust at the back foot |
| .66 | Fist lands | Frozen .05 | `hit(1.4)`, `impact` |
| .72 | **Piston fires** (`ram` 0 → 1 in .04 s). Your own shoulder is thrown back 10 degrees | Flash at the knuckles, view kicks up, he is **gone** backwards | `hit(2.3)`, `burst(.3)`, `ring`, `boom` low, chunks, smoke from the slot |
| .75 to 1.2 | Arm stays out, smoking | He slides 6 to 8 m, feet scraping, arms flung forward | scraping dust, `debris` |
| 1.0 | A shell drops out of the arm | It tumbles past the lower left of the view | `snap`, then a clink on the ground |
| 1.2 to 1.6 | Back to guard, slowly, arm heavy | | `vent(.5)` |

- **He flies like something hit:** limp arms, chest first, not a mech walking backwards. See how the hauled body does it (`fly` in `JOBS.gut`), turned round
- Against a block: his guard is blown apart, arms thrown wide
- Will go wrong: both hits at the same moment (then it is just a loud punch). Keep the .06 s between them. And the enemy flying out of the arena: `apart()` keeps him in, let him crash into the containers and shake them
- Left arm broken: no ability, box dark, a click and `Left arm disabled`
- **Built. What the pictures changed:** the body turns only 13 and -20, not 38. With more, the right arm fills half the view in the wind-up and the piston is out of sight, and after the shot the left shoulder hides him flying. The right arm tucks down, and the left fist drops .95 m right after the shot, for the same reason

## B. Brace (first mech, R)

*He plants his feet, soaks up hits, then gives it all back in one punch.*

The idea: **a kettle coming to the boil.** Each hit makes him more dangerous.

| Phase | Body | From the cockpit | Sound and effects |
|---|---|---|---|
| Going in, .25 s | Hips to -1.0, feet 1.3 apart, left foot stamps ahead, forearms cross in front like a gate, chin down | Two forearms close in from the sides, a gap in the middle to look through | heavy `step`, two metal locks |
| Holding, up to 3 s | Still as a rock. Each hit pushes him back 10 cm and he leans back into it | After each hit the seams of the arms glow a bit more: dull red, orange, almost white. Edges of the picture warm up | hits sound dull and deep, a hum goes up one step each time |
| Let go, .3 s | Arms tear open, right fist to the ribs, torso -42 | The gate opens, light spills out | the hum stops dead. A quarter second of nothing |
| The punch, .14 s | Everything forward, as in the close Gutline | Glowing fist down the middle | the biggest `hit` in proportion to what was stored |
| After | Glow fades from the fist up the arm in .8 s | Heat shimmer | `vent(1)` |

- Must be told apart from a block at a glance: crossed instead of side by side, lower, wider, feet planted
- He can't walk while holding. Turning, yes
- Nothing stored: a weak punch and a puff. Then the player learns what it is for
- How to beat it: grab an arm. The enemy should do that sometimes
- Will go wrong: arms hiding the enemy for 3 s. Leave a gap at least a third of the picture wide, at eye height. Look at it for the whole time, not one frame
- **Built. What the pictures changed:** the arms cross low, wrists .42 below the shoulders, so the whole enemy stays in view above them. The body turns only -20 and +22 for the punch, not 42, or a shoulder fills the view. Heating the dark parts of the picture made whole plates glow orange; it has to be the bare steel (the metal picture), broken up with grain, or it looks like paint. Yellow at the end, not white: white looked like paint too

## C. Meltdown (first mech, core)

*No overheating and burning fists for a few seconds, then he shuts down for a moment.*

| Phase | Body | From the cockpit | Sound and effects |
|---|---|---|---|
| Start, 1.0 s, nobody can interrupt it | Both fists slam together in front of the chest, arms thrown wide, chest out, head up | Fists meet in the middle of the view: flash. Heat bar shoots to the top, **breaks through it** and burns away | reactor whine up over .7 s, then a bang exactly when the arms open. Vents on the back blow, dust ring at the feet |
| 7 s of it | Quicker punches, a little more shoulder in each | Fists glow white-orange with heat haze, embers drift past, edges of the glass red-hot. The core ring runs empty | a low roar under everything, each punch has a hiss after it |
| Each hit | | Glowing dent that cools over 3 s, burning flakes | |
| Last 1.5 s | | The ring blinks, picture flickers | warning tone, faster and faster |
| Shutdown, 1.6 s | Arms fall, torso drops to 25 forward, knees soften | Display dies from the edges in, only the enemy's eye glows through. Comes back as in the start-up, one second long | power down, silence, one heartbeat of the reactor, then on again |

- The price has to be felt: he can be hit freely for those 1.6 s. The enemy steps in, but gives you the first half second
- **Not** a red filter over everything. The heat is on the fists and at the edges
- "No vibrant colours" is about paint. Glowing metal is fine, as long as it looks like hot metal: white in the middle, orange, then dark red
- Will go wrong: brightness that hides the enemy, and lights that slow the game down. One point light per fist, no shadows

## D. The light mech's core

*Hooks him with the Gutline, flies up, swings him round, slams him, then jets down and lands with a knee.* The owner's own idea. About 4 seconds.

| # | Time | You | Him | From the cockpit |
|---|---|---|---|---|
| 1 Hook | 0 to .45 | the known throw, straight into the chest | staggers, grabs at the line | as now |
| 2 Load | .45 to .75 | crouch, arms down along the line, jets flare | leans back against the pull | line runs from your fists to him, he is in the middle |
| 3 Up | .75 to 1.3 | up 14 m, stretched, line paying out below | line snaps tight at 1.15, he is **torn off his feet** | ground drops away, look down along the line: he gets small, then comes up with a jerk |
| 4 Swing | 1.3 to 2.5 | hang on the jets, turn once round, hauling with both arms and the whole back | one big circle, 9 m wide, slowly at first, then faster and faster. Limp, arms and legs streaming outwards | **he stays in the middle of the picture, the world turns behind him** |
| 5 Slam | 2.5 to 2.9 | both arms from overhead down to the hips, folding over | over the top and straight down on his back | he drops away from you, ground rushes up behind him, huge dust ring |
| 6 Hang | 2.9 to 3.15 | let go of the line, tuck one knee, turn head down | lies in the crater | half a second of quiet, him far below, you above him |
| 7 Knee | 3.15 to 3.45 | jets full, straight down, right knee ahead, fists back | | he fills the picture in .3 s |
| 8 Hit | 3.45 | knee on his chest | folds up round it, bounces | frozen .13, cracks in the ground, dust over everything |
| 9 Off | 3.6 to 4.2 | push off, land in a crouch 5 m back, one hand on the ground | rolls over, gets up slowly over 1.5 s, or stays down if that was the end | |

**The camera is the hard part.** During the swing the view turns **with** him: set the heading from the direction of the line yourself, one smooth turn, never `follow` him with a delay. Keep the horizon in the picture so you know which way is up. One full turn, not two: two makes people sick.

- The line: `line.lay` with slack 0 and `hum` rising with the speed
- Him: a weight on a string, not an animation. One point at the end of the rope, body hung from it by the chest (as `drape` does for the pilot), limbs through `ragdoll` or trailing poses
- New work: a mech getting **up** from the ground. `ragdoll` only knows how to stay down. Record his pose where he lies, blend from it to one knee in .6 s, then to guard in .6 s
- Things in the way: containers. Swing above 6 m, slam into open ground (there is `SLAM.edge` for the arena's border)
- Interrupted? No. But a miss of the hook costs only a third of the charge
- Will go wrong: he shows up behind you, the view spins, the line goes through your own hull (`clips`), and landing inside him. Check frames at every line of the table, from both views

## E. The first mech's paint

*"Stop giving them their own super vibrant color."*

1. Take the bare file, make **three** versions with `tools/repaint.py`:
   - **Gunmetal:** main `#3a3e3f`, second `#625f56`, marks `#6a5636`
   - **Field drab:** main `#41443a`, second `#58564b`, marks faded white `#8d8a80`
   - **Bare and patched:** main `#4a4844`, second `#35383a`, one arm in a different grey, as if from another machine. It fits its story: rescued from a scrapyard
2. For each: a picture in the arena from the front and the side, one next to the light mech, one in the hangar
3. Show all three side by side. The owner picks. Then `HANDOFF.md`
- Compare the brightest plate with the sand: the mech must be darker than the ground, or it washes out
- The enemy's tint is one line in `build()`: `'#efded3'`. Keep it that weak

## F. The hangar

Order that gives the most for the work: people, light, walls, props, control room.

**People** (poses and code in part 3). A cast that makes sense, about ten:

| Who | Where | Doing | Pose |
|---|---|---|---|
| Two mechanics | at each mech's front ankle, on the deck plate | one with a wrench, one handing tools | `wrench`, `typing` turned to a tool cart |
| One per gantry | end of the walkway next to the shoulder clamp | arms up in the shoulder joint, sparks now and then | `overhead` |
| Crew chief | at the screen between the bays | typing, looks up at the mech every few seconds | `typing` |
| Signaller | on the yellow line under the crane | waving it on, turning as it passes | `signal` |
| Welder | bay 3 scaffold | there already | |
| Four pilots | one line in front of the blast door, 1.1 m apart, facing you | at ease, ready for war. When a mech is chosen, the first one runs to its ladder | `atEase` |
| Officer | pacing in front of that line | walking, hands on the back, stops at each | walk + `atEase` arms |

The two on the gantries and the two `stand` figures now there are the stiff ones: replace them. Monitors and the red cart stand in front of the blast door: move them aside or the pilots are hidden.

**Light:** lower the key lamps (`g.key` 1000 → about 550) until the floor under the mech is no longer white, and raise the rim lamps a little. The mech's own paint must be recognisable.

**Walls:** the plain squares → ribbed panels, cable trays, pipes with valves, a fire point, big stencils, a clock, a safety board, one broken panel with cables hanging out.

**Props to redo:** the lift truck (mast, chain, seat, roll cage, forks with a load on them), the floor lamps (they are seen from behind: give them a housing, a handle, a cable).

**Control room:** real figures at desks, lit screens, a lamp, blinds half down.

Finished when: from each of the three views you can name what every person is doing, nothing is plain grey, and it still runs as before.

## G. The loading screen

*"This is hideous."* Don't repair it. Rejected: line drawing, blue glow, orange striped bar, big percentage.

**The owner has decided: "cool cinematic shots".** Real scenes with our own mechs and people, like frames from a film. One fills the whole screen, a different one each time. Theirs, in their order:

| Shot | What is in it | Light and camera |
|---|---|---|
| **1. Two mechs in the rain** | FM-07 and LM-02 facing each other or locked together. Water running off the plates, splashing at the feet, steam from the vents | Night or storm. Lit from behind, so the rain and the edges shine. Low camera, long lens. One eye glowing in each hull |
| **2. The hatch comes off** | Inside the cockpit, a pilot in the seat, and the other mech's hand tearing the hatch away. The cockpit "is lit up by all the sparks" | Almost black, only the sparks light it, hard and orange, from the gap. The pilot's face or visor catches it. Wide lens, close |
| **3. The pilot on the cliff** | A pilot sitting on the edge of a cliff on a mountain, legs hanging over. The mech stands beside, looking down at the pilot | Quiet. Evening or early morning, haze in the valley, long shadows. Pilot small, mech huge, a lot of sky. This one must feel like friendship |
| **4. The engineer** | An engineer repairing a mech: up on the arm or in an open panel, welding or with a wrench, tools about | Hangar, one work lamp and the welding light. Close on the hands and the panel, the mech's bulk filling the background |

How to get there:

- They are **pictures**, made once and packed in, not scenes that run. So they can be as rich as you like. Take them in Blender (`mech.blend`, `mech_light.blend`, `pilot_blend.py`, `hangar_blend.py`) with real light, depth of field, rain and haze, or in the game with a free camera if that looks as good
- Pose the mechs by hand for it: weight on one leg, head turned, fingers doing something. Never the guard pose, never standing straight
- Leave a quiet, dark corner for the small text. Nothing else on the screen: the name of what is loading and a thin line, or no line at all
- A very slow push in or drift (3 % over ten seconds) makes a still picture feel like film. No other movement
- Shot 4 wants the engineer model, which is still to come. The pilot model in work clothes will do until then, or start with the other three
- Original mechs and people only. Nothing copied from Titanfall, not even the framing of a known poster
- **Show the owner shot 1 first,** finished, before making the other three

- The picture has to show at once, before the 17 MB arrive: one WebP, 1600 to 1920 wide, 150 to 250 KB, inside the page near the top. The first screen needs one packed in; the others can come along with the rest of the page
- One line of text at a time, no tips that lecture. In the fight screen: `LM-02  against  FM-07`, that's all
- Same look for both: opening the game, and going from hangar to fight
- The working part stays: `LOAD.step(share,text)`, `show(text)`, `done()`, `fail(e)`. It sets `--p` from 0 to 1 on `#load`, so the design can be driven from CSS alone
- Try it with a slow line: in the browser's developer tools, Network, "Slow 4G"

## H. Known faults, measured

From `tools/reports/clipping.md` (380 moves, every frame):

- **Beaten enemies sink their feet and hands .5 to 1 m into the ground** when they topple. Worst: a slumped light mech, left foot, about 1 m. It is the falling body (`ragdoll`, `ragStep`): the leg's end points are kept above the ground, the long foot in front of them isn't. Fix it once there and dozens of lines disappear
- Balance (`balance.md`): the first mech beats everything 100 of 100 times with the bot, the light mech about half. The first mech's fights are too safe. Ask the owner before changing it
- The fist jumps about 2.7 m between two frames when the thrown Gutline goes from whirling to throwing (`jumps('Gutline, thrown')`, at .43 s). Nobody complained yet
