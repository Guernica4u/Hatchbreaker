# Handoff

Last updated: 2026-12-23

**Told to "continue the last task"?** Pull, then do the first open step under "What comes first now". Finish a step, test it, tick it, push, go on to the next. New here? Read `FOR_CONTRIBUTORS.md` first. **Making anything you can see (a move, a model, a place)? Read `HOW_TO_MAKE_THINGS.md` all the way through, and the parts of `notes/` it points to:** the owner asked for it because work kept missing the mark.

## Who is on what

Write your name and step here and push it before you start. Clear it when you stop.

- **Owner:** modelling the first new class, the light one (`mech_light.py`)
  - 2026-12-22: body rebuilt. The owner wants it to look like Ronin merged with Northstar, and gave a picture of the first; this overrides "no copied shapes" for this mech. Curved nose, bent louvre, red slash, upright slit eye, deep jaw, framed shoulders; fins and lift jets on the back; a tidy roof. No logos. Tried and rejected: an egg-shaped hull, a flat brow over a square eye, and four block-out heads. Picture: `shots/light_mech_new.png`. Quick look: `MECH=light`, `MECH_OUT=<folder>`, `mech_blend.py -- preview`
  - Wings removed, red changed to burnt orange, side of the jaw slate grey. The face opens as one door (`hatch_top`) and the front of the jaw folds down (`hatch_low`), with the first mech's cockpit behind. The leg has one joint more than the first mech's: hip, knee, `hock`, ankle
  - **In the real game:** `game.html` now holds both mechs. You pick in the hangar (below). `LIT` = you are the light mech, `FLIT` = the enemy is. **Pushing this puts the light mech on the public page.** The page is 34 MB now, it was 19
  - His poses, nine punches, jet slam and the way he fights as an enemy (`WAY`) are plain data in `game_light.js`, used by the game and the test room. `LIGHT_BODY` in `game_mech.js` holds what differs in the body (hit boxes, fists, doors, beaten poses, seat, where hands go)
  - **Owner's rules for light mechs:** no block, Shift sprints. Many quick, small hits with little shake and little damage (`PW`, `tiny`), hold the button to keep punching, thinner armour (1.3 times the damage). ~~Never reach in for the pilot by hand~~ (changed on 2026-12-23, see "Light mech finishers" below)
  - **Jet slam (Q)**, `JET`: in place from a stand, forward at a walk, far at a sprint, dazes. As an enemy he uses it on you too (`foeSlam`)
  - **Gutline (R)**, `GUT` and `JOBS.gut`. Far away: thrown, and it drags the enemy in. Inside 9.5 m he walks up and stabs instead (`stab`, rebuilt, see below). At 16% armour or less, or with F on a beaten enemy, it goes through the hatch: three heaves (click to haul faster) while the machine claws at it, then the pilot is torn out. Thrown: over your head on a slack line, caught, whipped down in front. The line is a simulated rope (`line.lay`), the pilot is dead weight on its end. The owner disliked the first version: stiff body, no tension, line like a rod. As an enemy he does not use it yet
  - **A punch no longer cancels the jet slam** (2026-12-23, owner). Every solid punch on the way takes a quarter of the force out of it, down to half (`JET.lose`, `JET.least`, `jetTakes`): .13 armour clean, .098, .073, .065. A heavy punch still knocks it out of the air, and so do Ram Shot and a charged Brace. Same rules for the enemy's slam on you
  - **The close Gutline doesn't miss any more** (2026-12-23, owner). He turns to the enemy by himself, runs them down, and they can't dodge once the fist is loaded: 79 of 80 against dodging enemies, the other one was thrown. If it misses all the same: no message, and it is ready again at once. Further than `GUT.side` off to the side the key does nothing and costs nothing
  - The owner found the light mech too fast, so punches, slam, Gutline and sprint were slowed on 2026-12-23
  - **A click punches at once.** (2026-12-23, the owner: "there's no more combos".) The heavy punch had made normal ones wait for the button to come up, and dropped the second button while the first was down: at a calm pace only 5 of 10 clicks threw a punch. Now 10 of 10 for the light mech, 8 of 10 for the first (his punches are longer, one waits in line). Check with `clicking(.35,.09)` in `tools/dev.js` after every change to the mouse
  - **Heavy punch, every mech:** a click is a normal punch, keep holding and that punch is drawn back; hold .55 s and let go = heavy (`HOLD_`, `press`, `release`, `charging`; moves `hvL`, `hvR`, `l_hvL`, `l_hvR`). It goes through a block and stuns for `BREAK` = .6 s; your own guard stays down about a second. A timed block still beats it. Enemies wind one up in plain sight now and then, mostly at someone who blocks (`ai.heavy`)
  - **Stuns are shorter** (owner: overpowered): timed block and torn arm .95 s (was 1.5), jet slam 1.25 (was 2.3), Gutline .7 (was 1.15), escaping a grapple .8 (was 1.3)
  - **Limbs are harder to tear off, by weight** (`TUG.body`): light worst, first mech in between, `heavy` is ready for the heavy mech (set `heavy:true` in its body). Wins out of 5 at 5 / 7 / 9 clicks a second: first mech whole 0/0/5, damaged 0/5/5, broken 5/5/5; light mech whole 0/0/2, damaged 0/0/5, broken 0/4/5. The hatch battle on an armless enemy is unchanged (`TUG.pry`)
  - The free hand in an arm grab finds the real armour (`brace`) when a light mech is involved. The hatch no longer flashes open at the start of the hatch battle: same two lines as on the branch `grab-test`
  - His display is the `light` skin in `game_hud.js` (`LT`): cold colours, no rust. **His boot-up is his own** (2026-12-23, owner: must be completely different): one eye, three rings lock, a steel iris opens, the picture hunts for focus, then he clenches each fist while JETS and GUTLINE report in. `drawLight`, times in `LB`; the sound is `lightBoot` in `game_sound.js` with the same times, so change both together
  - **The hangar** (`game_hangar.js`, and `/* the hangar */` in `game.src.html`) replaces the two buttons, which felt like a test feature. Both mechs stand in it; arrows, A/D or a click on the other mech swap; then the same for the opponent, in red light; then the camera flies into your mech's eye. Name, bars and abilities are in `CARD`; the bars are judged by eye, not measured. `build(me, foe)` puts the pair together after the choice, so nothing reloads. The pause menu has "Leave for the hangar". New states: `pick`, `enter`, `ready`. `#me=light&foe=light` still preselects, for tests. A new mech needs: a `CARD`, a `bay.add`, a place in `bays` and a pose in `POSE`; `swap` handles two mechs so far
  - Tested by script: every step, both boot-ups, switching back and forth, leaving mid-finisher. Not yet played or listened to by a person
  - Bot, 5 rounds each, after all of this: light against first won 5 (27 to 48 s, badly hurt every time); first against light won 5 (16 to 21 s, still too easy); first against first won 4, lost 1. Light against light not run again. Not played by hand
  - **Test room:** open `light_room.html` (built by `node build_room.js`). Export the model again with `MECH=light`, `MECH_OUT=<folder>`, `mech_blend.py -- final`
  - **Merged on 2026-12-23:** the branch `grab-test` (smash-and-grab pilot grab, enemy that leaps for your arm, arm rip costs heat, hatch fixes, reactor start-up, new scream). Its files were combined into this folder by hand
  - Still open: the core (approved, see "Build these: the abilities and cores"), Gutline as an enemy, balance by hand
- **Making another mech? Read `MAKING_A_MECH.md` first:** what we learned about modelling, what a new mech keeps, what it must have for itself.
- `TASKS_FOR_FRIEND.md` lists jobs a helper can take without touching the game files.
  - Job 1 is done by Palewoods on the branch `game-test`: `node tools/test.js` checks the built game in about half a minute. Found with it, not fixed: aimed low, several enemy punches miss someone standing 4.3 m away, see the pull request
  - Job 2 is done by Palewoods on the branch `bot-fights` (built on `game-test`): `node tools/balance.js` runs 400 bot fights and all arm-grab odds in about two minutes and writes `tools/reports/balance.md`
  - Job 3 is done by Palewoods on the branch `clipping` (built on `bot-fights`): `node tools/clipping.js` steps through 380 moves in about a minute and a half and writes `tools/reports/clipping.md`. Worst: the light mech's feet go up to 1 m into the sand once it lies beaten on its back
  - Job 4 is done by Palewoods on the branch `browsers` (built on `clipping`): `node tools/browsers.js` tries every browser it finds at five window sizes and writes `tools/reports/browsers.md`. Chrome and Firefox work everywhere; Edge still has to be run on a computer that has it
  - Job 5 is done by Palewoods on the branch `page-size` (built on `browsers`): `node tools/size.js` weighs the page, tries 16 ways to shrink it on copies and writes `tools/reports/size.md`. 34 MB can become 19 MB without one changed pixel. The slow opening is the graphics card getting ready, not the size
  - Job 6 is done by Palewoods on the branch `code-map`: `node tools/map.js` writes `tools/reports/code-map.md`, a list of every named function and settings block with its line and one sentence. A new function needs its sentence in `tools/map_notes.txt`; the script says which are missing.
- Nobody on the rest. The new cockpit display is on `main`, not yet played by hand. Next: the pilot grab animation, ask the owner first

- **Mech models: the owner makes them, with their own Claude.** Don't start, change or bake any mech model (`mech_*.py`, `mech.blend`, `mech.glb`). Everything else on the roadmap is yours. If a step needs a new model, use the current mech as a stand-in and go on.

## What comes first now

Order of 2026-12-24. The owner: "Make the easier things that are the most important to the top, and the harder things that aren't required, like the story, to the bottom." Sorted by their Claude, the owner can move anything. **New wishes go straight into their place here,** and onto `roadmap.html`, which has the same order.

### Quick ones first (small jobs that matter)

1. **Clear the display.** "At the top of your screen, when it says things like arm grappled or something, let's remove that entirely, and also remove the hits thing on the right of your screen."
   - **All messages at the top,** not only that one: `hud.message(...)`, about 20 different ones. Quickest is to make `message` in `game_hud.js` do nothing; cleaner is to take the calls out too. This wins over every older line about how messages should be worded
   - **The hit counter on the right:** `combo` in `game_hud.js` (the big number with HITS under it). `st.combo` can go with it if nothing else uses it
   - What the words told you has to be felt another way, so check each: overheated (heat blocks, steam, alarm), arm broken (the figure bottom right, a snap), hull critical (alarm, cracks), arm grabbed (you see the hand on it), guard broken (glitch, sound), an ability that won't start (its box flickers, a click)
   - Stays: the key hints (`hud.prompt`, "E Grab the pilot"), armour, heat, abilities, the enemy's name and bar. The owner didn't mention them
2. **The light mech can never tear an arm off.** "I know I told you to make it harder for him to pull off arms, but I've literally never been able to successfully pull off an arm with a light mech. Even when both of this dude's arms are broken and he's on his last leg, I just can't do it."
   - Not a fault, the numbers are too hard: `TUG.body.light` is -.13 a second against -.04 for the first mech. In `tools/reports/balance.md` even a broken arm is lost nearly every time until you click very fast. The bot never tires, a hand does
   - Wanted: still harder than for the first mech, but a broken arm should come off at an easy 4 to 5 clicks a second, a damaged one with real effort, a whole one hardly ever. An enemy with little armour left should give in sooner as well: today `pullOf` looks only at the arm, never at `ai.hp`
   - Check that the heat doesn't end it first: .2 to grab, .022 a click, .05 a second (`Overheated`, `Grip released`)
   - Measure with `armOdds(4)`, `armOdds(5)`, `armOdds(6)` in `tools/dev.js` as the light mech, then have the owner try it by hand. The first mech's grip stays as it is
3. **Ram Shot is "a bit finicky".** The owner didn't say more, so these are guesses from reading the code. Try each by hand first
   - **Q does nothing in the middle of a punch**, and says nothing (`me.act` in `ramShot`). While somebody is throwing punches that is most of the time. Remember the press for about .6 s and fire as soon as the punch may chain (as `want` does for F and E)
   - It is just as silent when he is overheated or it is still recharging. Give a small click and let the Q box flicker (no message: those are going, see "Clear the display")
   - **A miss costs the full 8 s.** He steps aside or you are a bit too far at .66 s (`reach` 5.9, facing within .6 rad), and it is gone. Give most of the wait back on a miss (2 s is enough), as the Gutline does when it is called off
   - Once it is winding up, help more: turn a little toward him, close the distance from further away
   - Done when: Q pressed at any moment of a string of punches fires every time, and it lands on someone who only walks
4. **The Gutline finish only as the last hit.** "The only way you can get the Gutline finisher is if that's your last hit on them, not if the armor is already broken. If the armor is already broken, the only thing you can do is rip their hatch open, or kick them down if you don't have any arms."
   - Stays: a Gutline that takes the last armour goes on into its finish (`GUT.kill`, 16 % or less), close or thrown
   - Goes: the finish on an enemy that is already down. That is `gutline(true)`, called for R in the key handler when `canRip()`, and `j.end` in `JOBS.gut` and `stab`. **This wins over older lines here that say R works on a beaten enemy.** Take out the key hint and the scenes in `game_watch.js` that start it that way, or start them with the enemy at 10 % armour. Look for other ways in, such as from the hatch battle
5. **A new kick that is always the finisher, and the headbutt as a normal attack.** Owner, 2026-12-24, final word after going back and forth: "keep headbutt for normal attacks but make the finisher a kick". One arm gone or both, F kicks the beaten enemy down
   - **Finisher:** `canBoot` leaves out `armless()` today and `canButt` starts the headbutt finisher: let the kick have both cases. It has to look right without any arms too (balance, no hands reaching out). `JOBS.butt` and the stomp after it stay in the code, unused, with the other spare finishers. Change the key hints, loading tips and viewer to match. Does an armless enemy who beats you kick too? He should
   - **In the fight:** without arms a click is a shoulder ram today (`ram`, and `strike` for the enemy). It becomes a headbutt, for you and for him. That it is only for a mech without arms is our reading, the owner didn't say it: ask before giving it to a mech that still has arms. `JOBS.butt` was made for a kneeling wreck, so borrow its feel, not its numbers: dip and coil, snap forward from the hips, hull hits hull, stagger back a step
   - **The kick itself has to be redone:** "the kick animation sucks" (owner, 2026-12-24). No reason given. It has to work for both mechs, with either arm gone or both, and when the enemy does it to you
   - It is `JOBS.boot` in `game.src.html`. What follows is read from the code, not something the owner said: look at it first, from the side and from the cockpit
   - The foot is up at .5 s and hits at .66, so there is hardly a moment where he loads up. The hips move only about half a metre forward and the chest leans 9 degrees, so it may look like only the leg does the work
   - Aim for: weight onto the standing leg, knee pulled up to the chest, a short hold, then the hips drive the sole through the hull. He stays on it as the wreck goes over, then steps down hard with that foot in front
   - What it does stays: the wreck goes onto its back, the hatch stays shut, and that ends the round
   - Done when: the pictures from the side, the front and the cockpit look right for both mechs, and `clips` and `jumps` are fine
6. **A new leap.** "The leaping animation is bad" (owner, 2026-12-24). No reason given. We take it to be the enemy's jump for your arm, the only move the game calls a leap. The jet slam has its own jump: leave that alone
   - It is `WIND`, `LEAP`, `crouch()` and `leaping()` in `game.src.html`, for both mechs. What follows is read from the code, not something the owner said: look at it first with `leapSheet('name')`, from the side and from the cockpit
   - The whole flight is one smooth curve for hips, chest, arms and legs together (`u` from 0 to 1, .52 s), so nothing leads and nothing trails. That tends to look like a pose being slid through the air
   - Aim for: a deep crouch that loads both legs, a hard push-off with the back leg last to leave, the body stretched out behind the grabbing hand, legs pulled in at the top, then a heavy landing on the front foot with the knees giving way and dust, straight into the grab
   - Each mech its own: the first one throws his weight, the light one springs with the jets
   - The play stays the same: the warning (.72 s), the time in the air (.52 s), where he lands (4.35 m), and that a dash beats it. Measure with `snatchOdds(5)` before and after
7. **A new animation for when the armour breaks.** The owner named it right after the leap, as bad too (2026-12-24), without a reason. We take it to be the moment a mech is beaten and goes down
   - There are two, for each mech, for you and the enemy, started by `kneelDown()` in `game_mech.js`. After a hard last hit he drops on one knee (`BUCKLE` into `KNEEL`), otherwise he staggers and hangs there on his feet (`REEL` into `SLUMP`). The light one has `LBUCKLE`, `LKNEEL`, `LREEL`, `LSLUMP`. Redo both, or drop the weaker one if one good one is better
   - Look at it first, from the side, the front and the cockpit. Read from the code, not something the owner said: it always plays the same whatever hit him and from wherever, it is over in 1.5 s, and the arms sink together
   - Aim for: the last hit throws him the way it came from, one leg gives way before the other, he tries to catch himself and fails, the knee hits the ground hard (dust, a heavy thud, the whole hull rocks), then the power goes: the chest sags, the arms drop one after the other, the eye dims
   - **Where he ends up is used by everything after it.** The hatch rip, pilot grab, kick and Gutline finish all measure from `KNEEL` and `SLUMP`. Change the way down, not the end pose, or check every finisher again with `ripSheet`, `grabSheet` and `clips`. You can start the rip while he is still going down, so that has to look right as well
8. **Brace: his arms look stuck together.** "It ain't bad, but the animation for it, his arms are literally like stuck together." The ability itself can stay
   - Likely cause, read from the code, not yet looked at: in `JOBS.brace` both fists go to nearly the same place, `L:[-.5,-.42,1.72]` and `R:[-.5,-.5,2.08]`. That is .36 m apart in depth, and a fist is 1.1 m thick, so they sit inside each other
   - Put one forearm clearly in front of the other, a full arm's thickness apart (about 1.2 m), or don't cross them: two arms side by side, tilted, with a gap to see through. Then the two arms need to move a little on their own: one takes a hit, the other gives later
   - Check with pictures from the side, the front and the cockpit for the whole hold, not one frame. `clips` only knows the right arm against your own hull, not arm against arm
9. **The flap between the first mech's legs.** "Remove that thing in between the first mech's legs, or just make it shorter." It is the armoured plate that hangs from the hips: `tab` in `mech_parts.py`, under `# pelvis`, from 3.5 m down to 2.42 m, with the vent, two plates and a tow hook at 2.85 m on it
   - Shorter is the safer choice: without it you look straight at the bare frame behind. End it level with the two hip plates beside it (2.98 m), take the lower plate and the hook off it, keep the vent. Look at it standing, walking and kneeling
   - This is a change to the model, so ask the owner who does it. A new export brings back the old olive paint: run `tools/repaint.py` on it, and build. `mech_blend.py` was repaired but hasn't been baked since, so compare the whole mech with the old one before you push

### Then the bigger ones that matter most

10. **The light mech's walk and run.** "The light mech's running animation is beyond horrible." And: "The walk is like he's a little stubby, like slight pickup of the feet. And then the sprint, it's the same thing, but it's faster. He's pumping his arms like they're a cylinder in a car engine." So: a walk of its own, a run of its own, and arms that swing. What eight pictures of `Sprint` from the side show (`sheet('run',[['Sprint',[1,1.1,1.2,1.3,1.4,1.5,1.6,1.7]]],4)`):
   - It is a fast walk: one foot is always on the ground, never both in the air. `walk()` in `game_mech.js` lifts a foot only while the other one stands (`O.u<0`), and only .5 m at most (`F.h`). It was made for walking
   - The arms stay stretched out in front and the fists go straight in and out, like pistons: `RUN` in `game_light.js` moves almost only the third number (ahead, .75 m) and hardly the height (.1 m). A real swing is an arc from the shoulder, with the elbow bending as the fist comes up and opening as it goes back. Also the swing runs on its own clock (`me.stride`), not on the feet
   - The body stays upright at one height: 11 degrees of lean in all, no bounce, no turning of the hips against the shoulders
   - The knees don't come up, the foot doesn't push off, the back leg doesn't stretch out behind
   - **Make instead:** one run cycle on one clock for everything, about .55 s for two steps at 9.6 m/s (so about 2.6 m a step). Push off from a stretched back leg, both feet in the air for a moment, the front knee high, land under the body, sink, push again. Lean 15 to 20 degrees, hips up and down about .3 m, shoulders turning against the hips. Elbows bent, fists pumping from the hip to the chest, opposite to the legs. The feet must not slide: the foot on the ground stays where it is
   - From the cockpit: a fist comes up into view on each side in turn, the view dips on each landing. Not more than now, or it makes people sick
   - **The walk** is a different movement, not a slow run: long, easy steps for his long legs, the foot clearly picked up (.5 m or more, now it is .16 plus a little for speed), swung through and set down heel first, the weight rolling over it, hips swaying a little to the standing side, arms hanging loose or in guard. Fewer and longer steps than now (`F.dur`, and `er>.25` in `walk()` starts a new step far too early). The first mech uses the same `walk()`: make the numbers part of the body (`LIGHT_BODY`), so his doesn't change
   - Starting, stopping, turning and going into a punch or the jet slam from the run must be smooth. Then the same run for him as an enemy
11. **The loading screen.** The owner again: "still really, really bad". They have said what they want now: **cinematic shots**, four of them, listed in `notes/6-the-open-jobs.md`, part G. See "The loading screen: redo the look"
12. **Optimize the game, a lot** (owner, by voice). It must look the same afterwards: pictures before and after, side by side. Measure first, on a slow computer too, not only a fast one, and write the numbers here before and after
   - **Download:** `game.html` is 48 MB, and GitHub warns above 50. `tools/reports/size.md` has what each way saves; it was written before the hangar model (14 MB), so weigh again. Its ways without a changed pixel come first
   - **Opening:** the wait is mostly the graphics card getting ready (same report). Only build what the hangar needs, get the arena ready while the player is choosing
   - **Frames:** last measured, a fight is 224 draw calls and 623,000 triangles, the hangar about 200 and 900,000. Try: simpler copies of far mechs and people, fewer triangles in the shadow pass, a smaller shadow picture, parts that never move joined together, no new objects every frame in `tick`, `pose` and `game_fx.js` (they make small stutters), a cap on sparks, smoke and scars
   - **Memory:** two open tabs crash the browser. Free the hangar while fighting, throw away the packed text of the models once they are unpacked
   - **Slow computers:** lower the picture size by itself when frames take too long, and get it back when they don't
   - Goal to start with: a steady 60 pictures a second on an ordinary laptop, under 25 MB, no stutter on the first punch or finisher
13. Beaten mechs sinking their feet and hands into the ground (`tools/reports/clipping.md`)
14. Balance, by hand, with the owner
15. **The hangar crew.** The owner has seen the new hangar and named one problem: **"Everyone is in the same exact outfit, and a lot of them are just doing hoopla."**
   - Clothes by job: mechanics in worn overalls, a welder with mask and apron, signaller and driver in hi-vis, pilots in flight suits with helmets, an officer in a cap and coat, control room in shirts and headsets. Different heights and builds, some sleeves rolled up. Dull colours, nothing bright but the hi-vis
   - Go through all 22 and ask what each is doing. If you can't tell from the far camera, give them a real task with a thing in their hands that touches the mech, or take them out. Fewer people who really work beat 22 who fidget
16. **Choosing a mech: rework all of it.** The owner wants three things "completely reworked". They didn't say what is wrong with them, so ask, and show two or three clearly different designs as pictures before building one. The hall itself and the crew are separate jobs
   - **The overview and the statistics** (`CARD` in `game.src.html`, `#pick` in the page). Now: a name, a tag line, four plain bars judged by eye, and a list of keys. Worth trying: numbers that come from the game itself (hits to break the armour, metres a second, seconds from click to hit), the two mechs next to each other, each ability shown by the mech doing it instead of a sentence, the display's own look instead of a web form
   - **What happens when you click on a mech** (`takeIt`, `look`, `bay.focus`). Now the camera slides over and the pilot runs to the ladder. The machine itself should answer: the eye lights up, clamps let go one after the other, it lifts its head, a fist closes, steam
   - **The move in before the fight** (`bay.dive`, 1.35 s, then black and the loading screen). Now a plain push into the eye. Think of it as one shot with a beginning and an end: hatch closing over the pilot, dark, the display starting up, and that runs straight into the start-up in the arena. It must hide the loading, not add to it, and a key press skips it
17. **A finisher for Ram Shot.** "The same way Gutline has its own finisher if you land the last shot, Ram Shot should also have that." If Ram Shot takes the last armour, it doesn't end in the normal kneeling: it goes on by itself into its own finish
   - Not decided: what happens in it. An idea to show the owner, not agreed to: the fist lands on the hatch and stays there, he leans in, the piston cocks once more in a moment of quiet, then fires right through. The hatch and the pilot go out of the back, the wreck drops off the arm
   - In the code: `JOBS.shot` at `Z.fire`, with the same kind of check as `GUT.kill`, set before `hurtFoe` puts him on his knees. Every part of `HOW_TO_MAKE_THINGS.md` about finishers counts. It must work on both bodies, up close and at the far end of its reach
   - Same rule as the Gutline: only as the last hit, never on an enemy already beaten
18. **The close-up Gutline's look, for later.** The owner still doesn't like the animation: "the close up gut line animation still, I don't like it. Just don't fix it right now." They didn't say what about it. Ask, and show two or three clearly different versions as pictures before building one. It hits reliably since 2026-12-23, keep that
19. The Gutline as an enemy weapon

### Last: big, and the game is fine without them for now

20. **Two new people models, for later** (owner): **an engineer and a ground soldier.** Today everyone is the pilot model in the same gear. The engineer: worn overalls or work trousers, tool belt, gloves, welding mask that flips up, no armour. The soldier: helmet, plate carrier, rifle, pack, weathered. Same skeleton and joint names as `pilot.glb` (`pilot_blend.py`), so every pose and walk fits them at once. Light: they stand in the hangar by the dozen, so well under the pilot's triangles, and mind the size of the page. They also solve "everyone is in the same exact outfit"
21. **Meltdown,** the first mech's core. See "Build these: the abilities and cores"
22. **The light mech's core.** Same place
23. **Several mechs in one fight.** Needed for lobbies and teams, see the first point of the next one
24. **Multiplayer: private lobbies** (see "What kind of game this is"). One player opens a lobby, friends join it, everyone picks a mech and a team, somebody picks the map, bots fill the rest. The owner doesn't want to pay for servers, so the browsers talk directly (WebRTC). A code or a link to join is a suggestion
   - **More than two mechs at once comes first.** The game knows exactly one `me` and one `foe`, in hundreds of places: who you grab, who `think()` looks at, `state`, the camera, the display. Turn that into a list of mechs, each with a target, and test it alone with bots: you and a bot against two. That is also "several enemies at once" from the roadmap
   - **It has to be fast enough.** One mech is about 250,000 to 300,000 triangles. 4 against 4 is eight of them. See "Optimize the game, a lot", and measure with 4, 8 and 12 mechs before anybody promises a team size
   - A finisher takes several seconds and holds two mechs: decide with the owner what happens when a third one hits them
   - Something still has to introduce the two browsers to each other. Look for a free way, and tell the owner what it needs (an account?) before using it. Some home networks refuse a direct line; that needs a paid relay or a clear message
   - The biggest job on the list. You and the enemy are not built alike: you have `st`, keys and `view`, he has `ai` and `think()`. First step, useful by itself: let a second set of inputs drive `foe` in place of `think()`, two players in one browser, no network
   - Decide who is right when the two games disagree: simplest is that one player's game counts for both. The stops at a hit (`freeze`, `slowTo`) and the click battles are the hard parts with a delay on the line
   - The two mechs have to be fair against each other first: the first one wins 100 of 100 against the light one today
25. **The storm map.** See "Later"
26. **A heavy mech.** The owner makes the model. The first mech's weight is the middle
27. **The story mode.** See "What kind of game this is"

### What kind of game this is (decided by the owner, 2026-12-24)

"It's gonna have a story and it's gonna have a multiplayer mode, but the multiplayer mode isn't gonna be like Titanfall where you press play, then you get in a 6v6 game. It's basically just gonna be a bunch of private lobbies."

- **A story mode.** Nothing about the story itself is decided. What there is: the first mech came out of a scrapyard, the light one is fresh from the factory. A suggestion nobody has agreed to: damage stays between fights until the crew repairs it, and you take parts from the machines you beat
- **Multiplayer in private lobbies.** No quick play, no matchmaking. In the lobby you choose the map, your mech and your team: with your friend against bots, or against each other, for example 2 against 2
- **The hangar is not the home base** (owner: "I don't want hangar to be home base"). What else happens in it, and what the main menu is, is still open
- **Still open: how many in a team.** The owner thinks of four, maybe six, and wants to decide it later

**The first mech's weight stays as it is** (owner, 2026-12-24, after first asking for a lighter one: "I changed my mind. This dude is actually like a perfect weight."). His punches, damage and grip are the measure for the medium mech. The heavy one has to be slower and harder than him

### Experiments (owner, 2026-12-23, by voice)

Both are tries: build them next to what we have, behind a switch, so the owner can compare. Don't replace anything until they say so.

- [ ] **A view from physically inside the cockpit.** "Where you're actually looking like you're inside of the cockpit. Like, not how it looks now, like you're physically inside of the cockpit." Suggestions, not the owner's words: the pilot's seat, consoles, frame and hatch around you in 3D, the outside seen through a screen or slit, the display on real screens in there, your hands on the sticks, the cabin shaking a moment after the machine. The first mech already has a modelled cockpit (`mech_cockpit.py`). Show a still picture or two before building it. The arms and the enemy must stay easy to see
- [ ] **A complete sound redesign.** All of `game_sound.js`, not a few fixes. The owner: "There's nothing about the sounds really that bad. They're just not that good." So nothing to repair, the whole level has to go up: more weight, more layers, more air around them. Not said yet: whether recorded sounds are allowed (today everything is made in code, and the page is already 48 MB). Ask that first, then make three or four key sounds (a step, a punch, a hit, the hatch) and let the owner listen before doing the rest

**The web page has a front page now:** `index.html`, with links to the game, the animation viewer and `roadmap.html`. Shared style and pictures are in `site/`. `roadmap.html` is the public side of this file: when you finish a step, move its line there too, and change the date.

## The first mech's paint: redo it

Full brief with three palettes to try: `notes/6-the-open-jobs.md`, part E.

The owner on the navy and bone white in test build 6: **"I don't like the paint jobs. Stop giving them their own super vibrant color."** That is a rule for every mech from now on: no mech gets a bright colour of its own.

- [x] Repaint the first mech in dull, worn military colours: greys, dark metal, drab greens or browns, low contrast between the two tones, markings barely there. They also asked to get away from the olive and sand it had before, so don't just go back
- [x] Show two or three versions as pictures first, in the arena sun and in the hangar, and let the owner pick
- [x] Friend and enemy stay nearly the same colour, the enemy with its red eye
- Quick way: `tools/repaint.py`. Take the unpainted file first (`git checkout 7bb38f5 -- mech.glb`), change `PAINT`, run it, build. A starting point nobody has looked at yet: main `0x3a3e3f`, second `0x625f56`, marks `0x6a5636`
- **Done: dark steel**, picked on 2026-12-23 from three (the others: grey green, dull brown). Main `0x32373d`, second `0x4c5056`, marks `0x5e5c58`. The orange stripes on the thighs were missed by the script before and are repainted too, and the first mech's shoulder mount in the cockpit (`plate` in `build()`) was still olive
- Only the paint. The model itself is the owner's

## The hangar: finished, waiting for the owner's eye

Done on 2026-12-23 in `game_hangar.js`, from the brief in `notes/6-the-open-jobs.md`, part F.

- [x] **The people.** 22 of them, each with a job. Per mech: one kneels at the ankle with a wrench, one picks through a tool cart, one has a hose coupling open on the gantry, one works the console and looks up at the mech. In front of the blast door: four pilots at ease and an officer who walks the line and stops at each. Around them: a signaller with two lit wands who follows the crane, a porter carrying boxes, someone on a ladder, the welder, the truck driver, three in the control room
  - When a mech is chosen, its pilot runs to the ladder, climbs up and waits on the deck. Change your mind and that one comes back; the other waits until the ladder is free (checked by `tools/test.js`)
  - Poses are in `PEOPLE` (degrees), who stands where in `crew()`, the movers are the functions above it (`officer`, `porter`, `climber`, `caller`, `ready`). They are drawn together, one call for each body part, so another person costs no draw calls but about 20,000 triangles
- [x] **The hall is a real model now.** The first version was plain-coloured boxes and came back: "way more realistic, like how the mechs are". `hangar_blend.py` builds everything that stands still, paints it with the mechs' recipe (chips, scratches, rust runs, grime), bakes soft light and shadow, and writes `hangar.glb`
  - Build: `blender -b --factory-startup -P hangar_blend.py`, about 3 minutes, then `node build_game.js`. Add `-- quick` for a look at the shapes with small pictures
  - Only what the hangar cameras can see is kept (`CAMS`). A new camera place needs a new line there, or things are missing from behind
  - Crane, trolley, hook and the shoulder clamps are separate objects, `game_hangar.js` moves them. People, lamps on the machines and screens are in `game_hangar.js` too
  - Places people touch (carts, consoles, ladders, couplings, decks) are numbers in both files. Move one, move the other
- [x] Light: key lamps 1000 and 950 down to 300 and 290, rim lamps low and aimed up. The hall's own light is baked, and the hall is mirrored in the mechs' metal
- [x] Control room with desks, screens and blinds; lift truck with driver and load; floor lamps; bay signs above the beams
- [x] Looked at from far, on each mech, and in red
- [x] The owner has seen it. **The crew needs another round**, see "What comes first now"
- Speed, old hangar against new, far view at 1280 x 720: 289 draw calls against about 200, 468,000 triangles against about 900,000, a frame 2.9 ms against 3.3 on a fast graphics card. Not measured on a slow computer or a phone
- **The page grew from 34.6 to 48.1 MB.** `hangar.glb` is 14 MB: about half shapes, half pictures. GitHub warns above 50 MB for one file
- Keep: both mechs standing in it, the flight into the eye at the end, and its speed

## Build these: the abilities and cores

**The owner approved all four on 2026-12-23** ("all the ideas for the abilities are fine, put that in the handoff and tell them to build it"). **They come after the list at the top ("What comes first now").** Build them in this order, one at a time, each finished and shown before the next. Read `HOW_TO_MAKE_THINGS.md` first: all of these are seen from inside the cockpit. **Each one is planned beat by beat in `notes/6-the-open-jobs.md`, parts A to D.**

Same for all: abilities on Q and R, the core on its own key (C is free, tell the owner). The display has the places already: `abilities:[0..1,0..1]`, below 0 is dark and `core:0..1` in `hud.update`. The names are working names, the owner gives the real ones. The numbers are starting points: play it, change them, write down what you changed.

### [x] 1. First mech, Q: Ram Shot

Built 2026-12-23. The owner on it: **"a bit finicky", see "What comes first now".** `SHOT` has the numbers, `ramShot` starts it, `JOBS.shot` is the move, `snd.ramshot` the four sounds.

- Fist lands at .66 s, the piston fires at .72. .14 armour, 8 s wait, .18 heat, thrown back about 7.5 m, reels .9 s after the slide. Lands from up to 8 m away if you face him
- Through a block it does the same, throws his arms wide and wears both of them by .15
- Left arm broken: dark box, a spark and `Left arm disabled`. It can't start while he has hold of your arm
- Bot fights, 45 rounds each, using it whenever ready: against the first mech 44 won, 28 s, 78% armour left (without it 45, 25 s, 73%). Against the light mech 45, 19 s, 70% (without 45, 17 s, 71%). So it is not too strong: what it wins in damage it loses walking after him
- The display names it on the Q box (`slotBox` in `game_hud.js`)
- Left out: crashing into the containers. They stand outside the arena, he stops at its edge with a crash

### [x] 2. First mech, R: Brace

Built 2026-12-23. The owner on it: "it ain't bad", but **the arms look stuck together, see "What comes first now"**. `BRACE` has the numbers, `digIn` starts it, `JOBS.brace` is the move, `soak` is what a hit does to you in it, `snd.brace` the sounds and the third number of `snd.hum` the hum.

- Hold R, at most 3.25 s. He drops low with his forearms crossed and can turn but not walk. Let go: arms open, the right fist lands .44 s later
- A quarter of each hit gets through, the rest is stored. No worn limbs, hardly any push. The punch does .08 plus .9 of what is stored, .3 at most. Three normal punches make about .22. 10 s wait, .22 heat altogether
- With something stored it goes through a block, and from about a third full he reels after it. With nothing stored it is an ordinary punch that a block stops
- How to beat it: a grab on the arm ends it, and the enemy tries that more often while you stand braced (`SNATCH.brace`). It protects you only until you let go
- Right arm broken: dark box, a spark and `Right arm disabled`
- The bare steel of your arms heats up: dull red, orange, yellow (`seams`, in `detail`). Only your own arms can do it so far. Meltdown can use the same thing for the burning fists
- Bot fights, 45 rounds each, using Brace whenever a punch comes and Ram Shot never: against the first mech 45 won, 29 s, 80% armour left (without either 45, 25 s, 73%). Against the light mech 45, 19 s, 74% (without 45, 17 s, 71%). So it saves armour and costs time
- Left out: heat shimmer, and the glow fading from the fist up the arm. It fades everywhere at once

### [ ] 3. First mech, core: Meltdown

- No overheating and burning fists for a few seconds, then he shuts down for a moment
- The reactor is thrown wide open: vents blow, the fists glow orange-white and leave heat shimmer, the picture in the cockpit warms up at the edges. Every punch burns: sparks, scorch marks, a bit more damage after the hit
- Start with: 7 s, no heat at all, 1.35 times the damage, slightly quicker punches. Then 1.6 s where he sags, steam pours out, the display dies and comes back. That pause is the price: the owner wants it to be felt
- Charges from damage given and taken, about once a round

### [ ] 4. Light mech, core (no name yet)

The owner's own idea, by voice: "he throws the gut line, he flies in the air and he swings him and then he slams him on the ground ... and then also at the end make him jet down and then like knee him or something."

1. **Hook:** throws the Gutline into the chest
2. **Up:** jets fire, he shoots into the sky with the line paying out below him
3. **Swing:** the line goes tight, the enemy is torn off the ground and swung round under him in one big circle, limp, arms and legs streaming out behind
4. **Slam:** over the top and down, the enemy hits the ground on his back
5. **Knee:** he lets go of the line, turns over in the air, jets straight down and lands knee first on the enemy's chest

- It is an ultimate, not a finisher: the enemy can live through it. Start with .3 armour altogether, most of it in the slam and the knee
- Build from: the thrown Gutline and its rope (`JOBS.gut`, `line`), the jets and the jump (`SLAM`, `soar`), the limp body on a haul (`fly` in `JOBS.gut`), falling bodies (`ragdoll`, which a living enemy has to get up from again: that part is new)
- Watch out: while he swings, the enemy must stay in view, and the view must not chase him round, or the player spins (part 5 of `HOW_TO_MAKE_THINGS.md`)

After these: let the enemy use them too, each with a wind-up you can see coming. Ask the owner how strong they feel before changing anything else.

## The loading screen: redo the look

Full brief with the owner's four shots: `notes/6-the-open-jobs.md`, part G.

The owner on the one in test build 6: **"This is hideous."** They didn't say which part, so don't polish it, start the design over.

- [ ] A new look. What is there now, so you don't make it again: a flat outline drawing of a mech on a blue glow, a big title, a striped orange bar, a large percentage and a line of tips
- [ ] **Decided by the owner on 2026-12-23: "cool cinematic shots".** The four they named are in the brief, part G. This wins over the ideas below
- [ ] Worth trying: a real picture of the mechs from the game instead of a drawing (it has to show before the models have arrived, so a small image packed into the page), a dark hangar, very little text. Show the owner two or three clearly different ones as pictures before building one
- [ ] It appears twice: when the game opens, and between hangar and fight with who fights whom. Both need the new look
- Keep what works underneath: `LOAD` in `game.src.html` (`step`, `show`, `done`, `fail`), which follows the real download and the unpacking. Only the look is wrong: `#load` in the page and its styles

## Test build 6 (2026-12-23, owner's words, typed)

- **Losing to a one-armed enemy:** "make the enemy actually kick you". He does (`JOBS.boot` on you, `blackout`, `execute`). The dead screen flickers back as the foot comes, the glass cracks, and you go over with the machine and see it (`me.rag` in `camera()`), then the thump and dark
- **Jet slam** was "curling into a ball". It is a jump now (`SLAM` in `game_light.js`)
- **Gutline finish** was held so close it sat .5 m inside the cockpit. Everything is out at arm's length, and the throw is a full turn of the body
- **The enemy's leap** (`crouch`, `leaping`, `missed`, `SNATCH`): backs off to 8 m, jumps .52 s, and the hand is already on its way. A dash beats it 6 of 6, standing still or walking back loses 6 of 6
- **The first mech was navy and bone white: rejected, dark steel now, see above** (`tools/repaint.py`, on the pictures inside `mech.glb`; `mech_look.py` still has the old olive, so run the script again after a new export). **The enemy wears nearly the same paint** with a red eye: the owner doesn't want friend and enemy to look so different
- `mech_blend.py` could not build the first mech at all any more (a missing `SPEC` import). Fixed, not baked since
- **Loading screen** (`LOAD`, `#load`; the look was rejected, see above): follows the download on the web page, then the unpacking; also between hangar and fight, with who fights whom (`toArena`)
- `tools/watch.js`: picture sheets, clipping and jump checks for any move in the viewer
- The missing abilities are approved: see "Build these: the abilities and cores"

## Light mech finishers, close Gutline, your own death (2026-12-23, owner's words by voice)

These win over older lines. On `main` since 2026-12-23. The owner has not said how build 6 plays yet, only what they think of the paint, the hangar people and the loading screen (above).

- **The light mech rips the hatch and grabs the pilot by hand too** (F, then E). His finisher is not the crush: he throws the pilot into the sky and **punches them into oblivion** (`FINISH.light`, `JOBS.launch` with the heavy left punch, meeting point `LAUNCH.light`). Winning the hatch battle runs on into the same rip. R on a beaten enemy is still the Gutline.
- **The close Gutline is its own job now**, `stab()`, times in `STAB`. The owner found the normal stab too fast to see and the finisher "finicky". Causes: the wind-up was off screen, the arm covered the view, the hands were below the picture during the heaves, and the fist teleported 2.2 m twice.
  - The weapon is locked into the fist (`wield`) and the fist follows one unbroken path (`glide`). Never place weapon and hand apart again. `gutJerk()` lists the biggest jumps between two frames: about .65 m, in the slam, is right
  - Normal stab: **a punch, not a poke**. Build 4's looked "like stabbing him with a pencil": elbow tucked, only the hand moving. Now the fist is coiled back by the ribs with the whole body behind it, he lunges in from out of reach and shoves the enemy backwards, then twist and tear out. The arm stays under your eye line, or it fills the screen at the hit. 2.4 s, same damage. Look: `stabSheet('name',[.2,.4,...])`
  - Finisher: two heaves with a palm on the hull, he comes out on the point, is held up in front of you, then slung off to the right with a backhand (owner: not slammed, "throw him out of the way"). The strike is the same punch. Look: `gutSheet(true,'name',true,[...])`
  - During the finish the view follows height only. Following the pilot himself spins you round, because he turns with you
- **New weapon model** (`barb`, built in code next to `GUT`). No handle, the owner disliked the one in build 4: a cable eye and a few turns of cable at the tail. **Up close he holds it in his fist like a knife** (owner's words, close-up only): drawn from the hip, shaft through the closed hand where the cable is wound, blade out past the thumb (`inFist`, `CANT`, `HOLDZ`, `hold_`). The clamp on the wrist that build 6 had first is gone. The thrown one is unchanged. Plated body, forged head, two flukes that spring open (`flukes`). Look: `barbShot('name')`. The thrown Gutline uses the same model.
- **Hauled in from far**, the enemy is dragged by the chest with limp arms streaming out behind, like a skydiver, not curled up. When the pull stops the arms swing past in front and only then sink into the dazed pose (`WHIP`, `whipOver`), no snapping. Look: `haulSheet('name')`.
- **Let go:** E again drops an arm or a hatch you are fighting over, R again calls off a Gutline that has not left yet (`callOff`).
- **Jet slam is steered in the air** (`JET.drift`, `JET.push`, `soar`). From a stand 0 m, or 7 with W held; from a walk 7 or 12; from a sprint 16. S and sideways work too. Measure: `slamFar(['w'],['w'])`.
- **Your shadow was cut off** when the enemy was more than about 30 m away: the shadow area sat between the two of you and was too small. It now grows with the distance (`camera()`).
- **Animation viewer:** open `animations.html`, which needs `game.html` next to it. It is `game_watch.js` inside the game (`game.html#watch`), playing the real moves from outside: every move of both mechs, slow motion, frame by frame, any angle. **Add new moves to its `LIST`.**
- **Your own death:** no more "Pilot lost". The fist closes slowly while you scream and red creeps in, then thick blood hits the whole glass, runs down, and the light goes out behind it (`DEATH`, `blackEnd()`, `hud.gore()`, `bakePool`). Being kicked over by a one-armed enemy is still only the thump. Look: `goreSheet('name')`.
- Bot: all four pairings won, no errors. Every scene in the viewer runs to its end in all four pairings.

## What the owner changed after playing "better fighting" (2026-12-22)

These win over anything the finished steps below say.

- **No swinging the torn arm.** It rips off and is thrown out and away in one motion (`discard()`, timing in `TOSS`). The `club` job and the `carry` and `club` enemy modes are gone. The tear itself now does the damage: .18 armour off them, .12 off you.
- **The more an arm is damaged, the easier it tears**, now as a smooth slope (`pullOf()`) instead of three steps. Same odds as measured at 100%, 40% and 0.
- **An arm short, no ripping.** With one arm gone or dead, F kicks the wreck onto its back and that ends the round (`JOBS.boot`). It must not open the hatch: the owner said so twice.
- **One finisher per mech.** This mech crushes the pilot and throws them aside, always (`FINISH`). With no arms it headbutts. The owner likes the others and wants them **for the new classes**: `launch`, `thrash`, `hurl`, `stomp`. All still work and have test helpers.
- **All enemies fight the same for now** (`STYLES=false`). Fighting styles belong to classes, so `WAYS` waits there until a class uses it.
- (**All of these messages go**, owner on 2026-12-24, see "Clear the display".) **Screen messages are only about your own machine**: "Left arm disabled", "Left arm lost", "Left arm grappled", "Hull damage critical", "Overheated". Never what the enemy does, plans or has lost: the owner asked for those to go. You see that by looking at it.
- **The pilot grab is one-armed now** (`JOBS.grab`, beats in `SMASH`, view in `CLEAR`). The owner disliked both two-handed ones, the fast and the slow. The open right hand draws back low, swings in, shuts on the pilot, strains, and hauls them out and up in one curve. The left arm hangs back and never touches the wreck, which also leaves the view clear. Look with `eyeGrab(true,'name')`.
- **The torn arm goes the way it was being ripped**: out past the shoulder on that side, not forward. It leaves at the speed the hand has and the hand swings on after it (`discard()`, `TOSS`, `a.swing`). The owner calls the rip itself basically perfect: leave it. Check with `tearJump('L')`: the speed must not drop at the release.
- **Tearing an arm costs heat** (`TUG.heat`): something for each click and for each second. Overheat and your hand lets go. It is also a little harder than before.
- **Odds now**, 4 or 5 tries each, round 1. Tearing its arm: 4 clicks a second wins 0 on a whole or damaged arm, 3 of 4 on a broken one; 5 a second wins 0 of 4 whole, all damaged and broken. Keeping yours takes about 4 a second whole, 5 damaged, 6 to 7 broken. These replace every older odds table below.
- **The enemy's grapple is a real attack** (`WIND`, `LEAP`, `SNATCH`): it sinks down, draws one hand back, then throws itself at you. Two solid punches stop the wind-up, a dash makes it miss, nothing stops the leap. Once it has you it heaves by itself (`TUG.click.haul`) and can't be shaken off in the first second. Look with `leapSheet('name')`, measure with `snatchOdds(5)`.
- **The hatch of an armless enemy** is much easier (`TUG.pry`, counts their armour as well as their hull) and can be grabbed while you are overheated. The doors no longer fly open and snap shut when you take hold (`pryDoor()`).
- **The arm rip is violent, with the hand high on the arm**, just below the elbow and not by the wrist (`GRAB.at`). Each click wrenches both machines, the shoulder comes loose as you win, then goes in three harder wrenches. Look at it with `slingSheet('name')`.
- **Tearing an arm off takes two working arms**, for you and for the enemy (`gripOk`, `canGrip`, `canTake`). With one arm, E only says "Grapple offline".
- **An enemy with no arms can still be grappled:** E goes for its hatch, as a click battle (`JOBS.pry`). Win and it breaks the machine and runs on into the normal hatch rip; lose and it shoves you off and rams. The more worn it is, the quicker. Three clicks a second always wins, in 2 to 5 s. Helpers: `prySheet('name')`, `pryOdds(5)`. The enemy can't do this to you.
- **Screen messages are machine readouts**, never someone talking. No advice in them.
- **Torn shoulder** rebuilt (`buildStump()`): burst collar, snapped shaft, sheared pistons, hoses, wire looms.
- **Mech display** is a picture of the real model, made when the game loads (`portrait()` to `hud.setBody`), so it can't drift from the mech. `tools/outline.py` is gone.
- **Start-up:** when the reactor reaches 100 it catches with a bang, a burst of light and rings, and the shutters open straight after (`gauge()` in `game_hud.js`, `boot()` in `game_sound.js`).
- **Pilot scream** rewritten (`screamBuf()`): rough and breaking, no vibrato. The owner disliked the old one. Not yet heard by them.
- **Heat** is a row of blocks that grow toward the limit, bottom left. The two round gauges before it were both disliked.

## Done: better fighting

The owner picked this to come first. "Owner" lines are what they asked for. "Suggested" lines are starting points: change them if they play badly, and say so here.

### [x] Step 1. Timed block

- **Owner:** block a punch at just the right moment and the enemy staggers.
- **Suggested:** counts if the block went up within .2 s before the hit, and you had not been blocking for .35 s before that, so tapping Shift over and over does not work. The enemy reels, wide open, for about 1.1 s. Blocking on time costs no arm damage. Short hit stop, bright spark, its own sound, a small message.
- **Where:** `drive()` sets `me.block`; note the time it goes up. `onHit()` has the `blocked` branch. `game_mech.js` already exports a `STUN` pose that nothing uses. Add an `ai.mode` for it in `think()`, and make sure `hurtFoe()` does not cut it short on the first hit.
- **Done when:** you can feel the difference between a lucky block and a timed one, and holding Shift is still just a normal block.
- **Built:** `TIMED` holds the numbers, `onTime()` decides, `stagger(a,p,n)` does it, `ai.mode='stun'` is the opening. It works on the ram too. The opening is 1.5 s, not 1.1: at 1.1 only one punch landed before the enemy recovered, now two do.
- **Still to check by hand:** how the .2 s window feels with real keys, and the new sound (`snd.parry`). Only tested with the helpers and a bot so far.

### [x] Step 2. Grab their arm

- **Owner:** you can grab an arm at any time in the fight if you get a good grip. A stagger makes it easier. Whoever is grabbed clicks rapidly to get the other off.
- **Suggested:** E in a fight, up close, grabs the arm on the side you look at. E keeps meaning "grab the pilot" once their armour is broken. One tug-of-war value: the grabber pulls it one way over time, every click by the victim pushes it back. How fast it goes depends on:

  | Their arm | Not staggered | Staggered |
  |---|---|---|
  | Healthy | Nearly always gets free | Fair fight |
  | Damaged (under half) | Fair fight | Usually yours |
  | Broken | Usually yours | Yours |

  The enemy "clicks" at a speed that grows with the round. Grabbing costs heat, and a failed grab leaves you open for a moment, so it is a choice and not a habit.
- **Where:** a new entry in `JOBS`. Read "Adding a move that touches the other mech" first. `JOBS` only run after the fight today; pause `think()` and punches for both while it lasts. `hit(side)` returns early during a job, so count the victim's clicks before that line.
- **Done when:** the hand really closes round the arm, both machines strain and sway, nothing clips, and getting free throws the hands apart.
- **Built:** `JOBS.arm`, started by `beginArm(a, v, side)`. `TUG` holds the odds, `GRAB` where and how the hand closes, `struggle(v)` is one click, `letGo(a)` ends it, `v.gripBy` is set while an arm is held. Winning tears the arm off, whoever wins (steps 3 and 4).
- **Odds before the change** in round 1: healthy 0 of 16, damaged 15 of 24, broken 16 of 16; staggered: healthy 11 of 24, damaged 16 of 16, broken 16 of 16.
- **Changed after the first playtest:** the grab felt odd because you only watched when you were the one grabbing. Now it is a click battle whichever side grabbed: your clicks pull the arm off, the enemy's pull it free. No clicks means it always gets free. The bar over the click prompt shows who is winning. Clicks do nothing for half a second after an arm comes off, so mashing doesn't waste the swing.
- **Odds now**, measured with a bot in round 1, 8 tries each:

  | Their arm | No clicks | 3 a second | 5 a second |
  |---|---|---|---|
  | Healthy | 0 | 0 | 5 |
  | Damaged | 0 | 4 | 8 |
  | Broken | 0 | 8 | 8 |
  | Healthy, staggered | 0 | 1 | 8 |
  | Damaged or broken, staggered | 0 | 8 | 8 |
- **Rough:** the forearms are thicker than a hand, so the fingers clamp over the top near the wrist and do not meet underneath. Not played by hand yet, and the sounds are reused ones.

### [x] Step 3. Tear it off, swing it once

- **Owner:** win the grab and the arm comes off. The mech we have now swings the torn arm once.
- **Suggested:** the shoulder gives in two jerks, then goes. You hold the arm in your right hand. The next click is one huge swing with it, with a stagger, and the arm flies out of your hand. Dash, block or wait too long and you just drop it.
- **Where:** `blowOff()` and `slab()` already turn a hatch door into a loose piece of steel; they only measure one joint, and an arm is several. `parts.armX` becomes 0. The outline should show the arm gone, not just broken. `dropAll()` and `home` put the hatch doors back between rounds; arms need the same.
- **Done when:** the empty shoulder shows torn metal and cables, sparks and oil, not a clean hole, and the next round starts with both arms back.
- **Built:** `tearOff()` puts a copy of the arm in the hand that grabbed it (left or right, not always right) and hides the real one: `v.gone.L/R`. `stump()` builds the ripped shoulder, `clubs()` carries the arm, `JOBS.club` is the swing, `letFly()` lets go, `regrow()` puts everything back between rounds. Numbers are in `SW`. The swing takes .2 armour, wears the hull and the eye, and staggers. Dash, block or 8 s of waiting drops the arm.
- **Cheat to know about:** if you lose to an enemy with an arm missing, it gets the arm back while your screen is dead, because ripping your hatch and pulling you out need both hands.
- **Rough:** just after the hit the flying arm may pass through the enemy's hull. Not played by hand yet, and the sounds are reused ones.

### [x] Step 4. They can do it to you

- **Owner:** the enemy can tear your arm off too.
- **Suggested:** rare in the first rounds. Show it coming, like the eye before a punch. A clear prompt to click fast, with something on screen that shows if you are winning. After it: your arm is gone for the rest of the fight, seen from inside.
- **Done when:** losing an arm feels like your own fault, not bad luck.
- **Built:** `lunge()` is the warning: both hands open wide, the eye flickers, a message says what to do. Then `beginArm(foe,me,'L')`, a bar over the click prompt (`tug` in `game_hud.js`, your side fills from the left), and if you lose, the arm comes off and it swings it at you once. Enemy modes: `reach`, `hold`, `carry`, `club`. Numbers are in `SNATCH`.
- **Ways out:** dash or hit it during the warning, click free (that staggers it), hit it while it carries your arm and it drops it, dash or block the swing. A timed block works on the swing too.
- **Clicks a second needed**, measured: healthy arm about 3, damaged about 5, broken about 7 (was 9).
- **How often**, measured with a bot: none in round 1, about once a fight after that. A worn left arm or hiding behind your block makes it likelier.
- **Left arm first, always.** It only goes for your right arm once the left is off (`nextArm()`). It grabs with the hand facing that arm, so breaking its right arm saves your left, and breaking its left arm saves your right.
- **No arms left:** you ram with your shoulder. You can't rip a hatch, so you headbutt a beaten enemy instead (`JOBS.butt`, numbers in `BUTT`). One blow a click: two buckle the doors, the third smashes them off, the fourth kills the pilot in the seat. Only when both arms are gone, and only you can do it: an armless enemy still finishes you the old way.
- **Second finisher with no arms:** two blows take the doors off, the pilot falls out onto the sand and scrabbles away, and the next click stomps them (`JOBS.stomp`). Which of the two you get is decided at the first blow (`foe.fin`).
- **Second finisher with both arms:** toss the pilot up, and the left ram straight punches them out of the arena (`JOBS.launch`, numbers in `LAUNCH`).
- **Second finisher with one arm:** wind up and throw the pilot out of the arena (`JOBS.hurl`).
- **Third finisher with one or both arms:** drop the pilot, snatch them by one ankle, slam them into the ground six times and throw them across the arena, landing inside it (`JOBS.thrash`, beats in `SLAM`). Reworked because the body was stiff: now `whipped()` hangs the hips and chest from the fist as two weights, and the limbs flop. No mech uses it yet, see "One finisher per mech". To see it in a round, type `FINISH.hand='thrash'` in the console. It uses only the right hand, so it is in both lists.
- **Which finisher you get is random**, until there is a cosmetic system to choose them (much later). A click with the pilot in hand picks from `FINISH`: `both` for two working arms, `one` for one, `none` for no arms. To add a finisher, write its `JOBS` entry and add its name to the right list.
- **Rough:** in the hatch rip with one arm, the lower door opens with no hand on it. Not played by hand yet, and the sounds are reused ones.

### [x] Step 5. Enemies with a personality

- **Owner:** each enemy has its own personality, and backs off when it is hurt.
- **Suggested:** a small table of traits per name in `NAMES`: how often it attacks, how long its combos are, how much it blocks, circles, grabs, and how it behaves when hurt. For example: one that rushes, one that waits and punishes, one that fights dirty and goes for grabs. All of them give ground when their armour gets low, then come back in.
- **Where:** `think`, `choose`, `attack`, `strike`.
- **Done when:** you can tell who you are fighting with the names hidden.
- **Built:** `WAYS`, one line of traits per name; `BASE` is what they share, `way()` is the enemy you are fighting now. They still come in the order of `NAMES`.

  | Enemy | How it fights | Badly hurt |
  |---|---|---|
  | RUSTJAW | The plain all-rounder, as before | Backs off once, comes back keener |
  | GRAVEL SAINT | Circles slowly behind its guard and answers a blocked or missed punch with one of its own | Backs off twice, blocks even more |
  | OLD THUNDER | Runs at you, up to four punches in a row, hardly blocks, then stands there winded | Backs off once, late, then longer combos and shorter rests |
  | BLACK ANVIL | Goes for your legs and your arms | Backs off once, then grabs even more |
  | WIDOWMAKER | Keeps away, darts in, darts out, jumps clear of punches (`hop()`) instead of blocking | Backs off three times |

- **Backing off:** `giveGround()`, enemy mode `back`: guard up, walks away for about 2 s, then comes in again.
- **Measured** with `ways()` against the bot, all at the same level: guard up 45 to 51% of the fight for GRAVEL SAINT and 6 to 8% for OLD THUNDER; 2.3 to 3 punches a combo for OLD THUNDER and about 1 for GRAVEL SAINT; over half of BLACK ANVIL's punches at the legs, about a fifth for RUSTJAW.
- **For step 6:** OLD THUNDER is the hardest for the bot. GRAVEL SAINT and WIDOWMAKER are the easiest, though WIDOWMAKER comes last. Not played by hand yet.

### [x] Step 6. Tidy up

- New keys are on the title screen and in `README.md`. Balance by hand is still open, see "Known rough edges".

## Do this first: a one-armed enemy kicks you over

- [x] **Owner:** if you lose to a mech that is an arm short, it kicks you over too, instead of getting its arm back and ripping your hatch. The only way you can tell you have lost is a loud thump, or something like it.
- **Suggested:** your screen dies as it does now and stays dark. No hatch opening, no light, no view of the kick. You hear its steps, then one very loud, heavy thump, then the reboot prompt.
- **Where:** `blackout()` gives the enemy its arm back with `regrow(foe)`: skip that when it is short an arm. `execute()` runs the enemy's rip, grab and crush; branch there. Your own kick is `JOBS.boot`.
- **Done when:** losing to a one-armed or armless enemy ends in the dark with the thump and R still reboots, and losing to a whole enemy is the same as before.
- **Built:** `blackout()` sets `ai.boot` when either of its arms is gone or dead. `execute()` then walks it up to you, and `thump()` ends it: no picture, no text, one heavy landing sound, and the reboot prompt 2.4 s later. Tested with `loseTo(arms)`. Nobody has listened to it by ear yet.

## Roadmap, in this order

1. ~~"Do this first" above~~ done
2. ~~Make tearing an arm off harder~~ done
3. ~~Rework the whole cockpit display~~ done
4. ~~Rework the pilot grab animation~~ done by the owner's Claude, one-armed
5. Mech classes, all but the models

### [x] Make tearing an arm off harder

- **Owner:** ripping off someone's arm should be harder. How much was not said.
- **Before**, clicking 4 times a second, 8 tries each: whole arm 0, damaged (40%) 8, broken 8; staggered: whole 7, damaged 8, broken 8. So anything damaged or staggered is close to free.
- **Suggested:** a damaged arm should be a real fight at 4 to 5 clicks a second, a broken one likely but not certain, and a stagger should help without deciding it. Keep "the more damaged, the easier".
- **Where:** `TUG` (`mine` is you pulling, `its` is the enemy pulling yours) and `pullOf()`. Measure with `armOdds(4,8)` and `armOdds(6,8)`. Check `snatchOdds(5)` too, so the enemy doesn't tear yours more easily than you tear its.
- **Built:** only the `TUG` numbers changed. Wins out of 12, round 1, measured with a bot:

  | Their arm | 4 a second | 5 a second | 6 a second | 7 a second |
  |---|---|---|---|---|
  | Whole | 0 | 1 | 8 | 12 |
  | Damaged (40%) | 0 | 10 | 12 | 12 |
  | Broken | 10 | 12 | 12 | 12 |
  | Whole, staggered | 0 | 7 | 12 | 12 |
  | Damaged, staggered | 6 | 12 | 12 | 12 |
  | Broken, staggered | 12 | 12 | 12 | 12 |
- **Your own arm:** a broken one can now be saved at 5 clicks a second (it took about 7), so the enemy has no easier time than you.
- **Still open:** someone who clicks 7 times a second always wins. If that is too easy by hand, lower `TUG.click.pull` or raise `TUG.rate`.

### [x] Rework the whole cockpit display

- **Owner:** a complete rework of the HUD and UI. **The mech figure in the bottom right is the only part they really like: keep it.** Everything else can go. They also mentioned a filter that makes it look like you are looking through a mech's screen.
- **Known tastes:** two round heat gauges were rejected; messages are short machine readouts; the feel is Titanfall 1, industrial and military. The armour bar stays, its look can change.
- **Suggested:** show the owner two or three pictures of different directions before building one. Cover everything: armour, heat, mech figure, enemy bar, compass, aim mark, messages, key prompts, title and pause screens, boot-up. Keep the filter light enough to see the fight.
- **Where:** `game_hud.js`; title and pause screens are in `game.src.html`.
- **Owner, while choosing from pictures:** every class gets its own display. This one is for the mech we have, the scrapyard one. Flat graphics only: no metal plates, bolts or rust drawn on it. One mech outline on screen, yours. Nothing may look broken unless it is broken. Health beside the mech figure, abilities bottom left, the ultimate is called the core.
- **Built:** heat (`heatBlock`), two ability boxes and the core ring (`kitBlock`) bottom left; armour bar (`ownBlock`) beside the mech figure bottom right; enemy name, health and weakest part on top; an E that rides on the arm you can grapple (`drawGrab`, fed by `grabAt` in `game.src.html`) instead of the words. Plain messages and key prompts, no lens frame. Title and pause screens match. The start-up kept its animation and took the new colours.
- **The abilities and core are placeholders.** They stay empty until the game passes `abilities:[0..1, 0..1]` and `core:0..1` to `hud.update`. In the console, `hud.update(0,{abilities:[1,.5],core:.6})` shows them charged.
- **Checked:** four rounds with the bot without errors, the E stays on the arm while turning and switches sides, 1600x900 and 1024x640. Not yet played by hand.

### [x] Rework the pilot grab animation

- **Owner:** first asked for faster and more brutal, then found that too fast, then found the slower two-handed one still bad and asked for **one arm**. That is what is in now, see "The pilot grab is one-armed now" at the top.
- **Known:** live move, not a cutscene; nothing clips through the wreck. The hatch rip before it and the crush and throw after it are liked, leave those alone.

## Then: mech classes

The owner wants the first new class next. Tick these as you go.

**Owner:**
- Classes are not called light, medium and heavy. **The owner will name them.** Use plain placeholders such as `mech_2` until then.
- The mech we have now is **light-medium**.
- Every class has its own body, look, **cockpit display**, two abilities, one special (an ultimate), and its own finishers, animations and fighting style.
- Story so far: the mech we have came out of a scrapyard, the light one is fresh off the factory line.
- The first new one is **a skinny, fast one**. Lean, long-legged Titans are the inspiration for the feel. The design must be our own.

**What every class body will be like** (owner), so you can plan for it: about the same height as the mech we have, humanoid, two arms and two legs, and a main hull as tall as the current one, never short. Classes differ in build: the owner has reference pictures for the body types. The pilot sits in the hull behind a two-part hatch in all of them.

**What a new model will bring:** a `.glb` with the same joint names as `mech.glb` (`torso`, `shoulderL`, `elbowL`, `wristL`, fingers, `hipL`, `kneeL`, `ankleL`, `hatch_top`, `hatch_low`, `eye`, ...), feet on the ground, facing the same way. Arm and leg lengths, widths and the hull shape will differ, so nothing may count on the current numbers.

**Steps, none of which needs a new model:**

1. [ ] **One description per mech.** Move everything tied to the current body into one object per mech (list in `FOR_CONTRIBUTORS.md`, "a second body"): sizes, reach, hit boxes, grab and hatch points, eye height, guard, punches, speed, armour, heat, fighting style (`WAYS`), finishers (`FINISH`). Read lengths from the model where you can. Done when nothing looks or plays differently and no body number is left outside it.
2. [ ] **Room for several models.** `build_game.js` packs more than one mech file, `load()` builds you and the enemy from any two descriptions, and `portrait()` runs once per mech. Test with a second description that uses the current model, scaled a little and in another colour. Watch the file size: the page is about 10 MB to load.
3. [ ] **Abilities, the machinery only.** Two ability slots and one ultimate per mech, with cooldown, heat cost, keys, their charge on the display (the places are there, see the cockpit display), and the enemy able to use them. Try it with one plain test ability. The real ones come from the owner, see below.
4. [ ] **Choosing a mech before the fight.** A simple screen with the mech turning slowly, its name and its abilities. Placeholders such as `mech_2` until the owner names them.
5. [ ] **Fighting styles per class.** The five in `WAYS` are ready to hand out, once the owner says which fits which.
6. [ ] **Per new model, when the owner pushes it:** its description, walk, guard and punches of its own (not the old ones sped up), its finisher from the spare ones (`launch`, `thrash`, `hurl`, `stomp`), then check that hands and feet land where they should and nothing clips.

## Ask the owner before building these

They have not decided. Offer two or three ideas, don't guess.

- The two abilities and the special, for each mech
- The finisher for each new mech
- Class names
- Mechs after the skinny one
- How hard fights should be, and how that grows
- What the storm map needs most, and whether anything on it can hurt you
- Several enemies at once: when, if ever
- Whether the game keeps the name Hatchbreaker, (it has a web page now: https://guernica4u.github.io/Hatchbreaker/)

## Later

- Fights with an objective, not just one enemy after another (owner)
- Map: rain, storm and mud in an active war zone, ships overhead, gunfire in the distance, mountains around the edge. No sand dust there
- Several enemy mechs at once
- Different pilots

## Decided, don't reopen

- The armour bar stays. The mech outline stays next to it
- Timed block gives a stagger, not a caught fist
- The hatch rip is approved as it is
- Finishers are live moves, not cutscenes

## Working now

- Boot-up, drop-in, one enemy mech, rounds, desert map
- Seven full punches, a two-handed smash and guard punches, dents, blocking, dodging
- Hatch rip (F), pilot grab (E), then crush and throw (click), and the enemy does the same to you when you lose
- **Cockpit:** snug seat, screens and gear beside the shoulders, stick consoles, foot cradles, overhead rack
- **Your own shoulders:** your hull isn't drawn from inside, so high punches at full reach used to end in open air. `load()` now cuts the real shoulder mounts out of the hull (`MOUNT`, `flanks`) and closes them with a bearing cover. If the torso model changes near the shoulders, check it with `reachPair`
- **Pilot grab:** one arm, the right hand swings in and hauls the pilot out
- **Web page:** GitHub Pages serves `main` at https://guernica4u.github.io/Hatchbreaker/. Every push updates it after a minute or two
- **Heat:** punches and dashes share one gauge. Full means no dash and weak punches until it cools. Ripping a hatch clears it
- **Limb damage** on both mechs: a dead arm hangs and can't punch or block, a dead leg drags, a dead eye loses track, a wrecked hull lets go of its hatch sooner. Lose both arms and you can only ram. Punches land where you look. You get half back between rounds
- **Mech display** shows the real model, one picture per part

## Known rough edges

- Fights have mostly been tested by a bot. It wins nearly every time, so the enemy is probably too easy
- Sounds added with heat and limb damage have not been checked by ear
- The enemy has no heat, only you do
