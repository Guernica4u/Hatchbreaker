# Handoff

Last updated: 2026-12-23

**Told to "continue the last task"?** Pull, then do the first unticked step, going down the "Roadmap". Finish a step, test it, tick it, push, go on to the next. New here? Read `FOR_CONTRIBUTORS.md` first.

## Who is on what

Write your name and step here and push it before you start. Clear it when you stop.

- **Owner:** modelling the first new class, the light one (`mech_light.py`)
- Nobody on the rest. The new cockpit display is on `main`, not yet played by hand. The new pilot grab and the reworked ground slams are on the branch `smash-grab`, waiting for the owner to play them. Mech class steps 1 and 2 are done on the branch `mech-description` (it contains `smash-grab`), not yet played by hand. Next: step 3

- **Mech models: the owner makes them, with their own Claude.** Don't start, change or bake any mech model (`mech_*.py`, `mech.blend`, `mech.glb`). Everything else on the roadmap is yours. If a step needs a new model, use the current mech as a stand-in and go on.

## What the owner changed after playing "better fighting" (2026-12-22)

These win over anything the finished steps below say.

- **No swinging the torn arm.** It rips off and is slung away in one motion: back past the hip, then the body whips round (`discard()`, timing in `SLING`). The `club` job and the `carry` and `club` enemy modes are gone. The tear itself now does the damage: .18 armour off them, .12 off you.
- **The more an arm is damaged, the easier it tears**, now as a smooth slope (`pullOf()`) instead of three steps. Same odds as measured at 100%, 40% and 0.
- **An arm short, no ripping.** With one arm gone or dead, F kicks the wreck onto its back and that ends the round (`JOBS.boot`). It must not open the hatch: the owner said so twice.
- **One finisher per mech.** This mech crushes the pilot and throws them aside, always (`FINISH`). With no arms it headbutts. The owner likes the others and wants them **for the new classes**: `launch`, `thrash`, `hurl`, `stomp`. All still work and have test helpers.
- **All enemies fight the same for now** (`STYLES=false`). Fighting styles belong to classes, so `WAYS` waits there until a class uses it.
- **The arm rip is violent, with the hand high on the arm**, just below the elbow and not by the wrist (`GRAB.at`). Each click wrenches both machines, the shoulder comes loose as you win, then goes in three harder wrenches. Look at it with `slingSheet('name')`. The odds did not change.
- **Tearing an arm off takes two working arms**, for you and for the enemy (`gripOk`, `canGrip`, `canTake`). With one arm, E only says "Grapple offline".
- **An enemy with no arms can still be grappled:** E goes for its hatch, as a click battle (`JOBS.pry`). Win and it breaks the machine and runs on into the normal hatch rip; lose and it shoves you off and rams. The more worn its hull, the easier. Won out of 6 at 4 clicks a second: whole hull 0, 40% hull 0, broken hull 3; at 6 clicks a second: 5, 6, 6. Helpers: `prySheet('name')`, `pryOdds(5)`. The enemy can't do this to you.
- **Screen messages are machine readouts**, never someone talking: "Arm grappled", not "It wants your arm". No advice in them.
- **Torn shoulder** rebuilt (`buildStump()`): burst collar, snapped shaft, sheared pistons, hoses, wire looms.
- **Mech display** is a picture of the real model, made when the game loads (`portrait()` to `hud.setBody`), so it can't drift from the mech. `tools/outline.py` is gone.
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
- **Built:** `WAYS`, one line of traits per name; `style` in `mech_1.js` is what they share, `way()` is the enemy you are fighting now. They still come in the order of `NAMES`.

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
3. Rework the whole cockpit display (keep the mech figure, bottom right)
4. Rework the pilot grab animation (built, on the branch `smash-grab`)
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

### [ ] Rework the pilot grab animation

- **Owner:** the animation where you grab the pilot gets reworked. Asked what they want: it felt finicky, make it **faster and more brutal**.
- **Known from before:** live move, not a cutscene; nothing clips through the wreck; the left hand holds the wreck while the right goes in. The hatch rip before it and the crush and throw after it are liked, leave those alone.
- **Built:** a smash and grab, 1.06 s instead of 1.62. The left hand slams onto the wreck's shoulder while the right fist winds up, punches into the cabin, shuts on the pilot and tears them out in one pull, with sparks, debris and a short hit stop. The beats are in `SMASH`. The enemy's grab on you is the same move at .8 speed.
- **Less finicky:** E works from 7.5 m instead of 6.2 and from a wider angle. Pressing E during the hatch rip is remembered and starts the grab about .4 s sooner. A click during the grab is remembered and goes straight into the crush.
- **Measured:** the right hand never touches the wreck (16 tries). The left brushes the shoulder it holds by up to 11 cm on a kneeling wreck and 22 cm on a standing one.
- **Still to check by hand:** the feel and the sound. Only tested with the helpers and a bot.
- **Where:** `JOBS.grab`, `SMASH`, `HOLD`, `gap()`. Look at it with `grabSheet(true,'name')` and `grabLook`; `grabTry` measures how far the arms sink in.

## Then: mech classes

The owner wants the first new class next. Tick these as you go.

**Owner:**
- Classes are not called light, medium and heavy. **The owner will name them.** Use plain placeholders such as `mech_2` until then.
- The mech we have now is **light-medium**.
- Every class has its own body, look, two abilities, one special (an ultimate), and its own finishers and fighting style.
- The first new one is **a skinny, fast one**. Lean, long-legged Titans are the inspiration for the feel. The design must be our own.

**What every class body will be like** (owner), so you can plan for it: about the same height as the mech we have, humanoid, two arms and two legs, and a main hull as tall as the current one, never short. Classes differ in build: the owner has reference pictures for the body types. The pilot sits in the hull behind a two-part hatch in all of them.

**What a new model will bring:** a `.glb` with the same joint names as `mech.glb` (`torso`, `shoulderL`, `elbowL`, `wristL`, fingers, `hipL`, `kneeL`, `ankleL`, `hatch_top`, `hatch_low`, `eye`, ...), feet on the ground, facing the same way. Arm and leg lengths, widths and the hull shape will differ, so nothing may count on the current numbers.

**Steps, none of which needs a new model:**

1. [x] **One description per mech.** Move everything tied to the current body into one object per mech (list in `FOR_CONTRIBUTORS.md`, "a second body"): sizes, reach, hit boxes, grab and hatch points, eye height, guard, punches, speed, armour, heat, fighting style (`WAYS`), finishers (`FINISH`). Read lengths from the model where you can. Done when nothing looks or plays differently and no body number is left outside it.
   - **Built:** `mech_1.js`, carried by each mech as `mech.spec`. `same()` gives the same numbers before and after in all 14 scenes. New dials that are all 1 today: `armour`, `limb` (how much damage it takes) and `power` (how hard it hits).
   - **Left in the game code on purpose:** the crouches, leans and hand paths inside the finishers (`JOBS`). They fit a mech of this height, see "Adding a second mech body" in `FOR_CONTRIBUTORS.md`.
   - On the branch `mech-description`, which is built on `smash-grab`: merge that one first, or both together.
2. [x] **Room for several models.** `build_game.js` packs more than one mech file, `load()` builds you and the enemy from any two descriptions, and `portrait()` runs once per mech. Test with a second description that uses the current model, scaled a little and in another colour. Watch the file size: the page is about 10 MB to load.
   - **Built:** every `mech_N.js` goes into the game, and each model file they name is packed once. `mech_2.js` is only a stand-in, the current mech at 94% in another colour: `game.html?foe=mech_2`, `?me=mech_2`, or both. The normal game still has `mech_1` on both sides, and the page is no bigger. The real light mech replaces `mech_2.js`.
   - **Tested:** all four pairings with `pair()`: rounds, punches, grapple, pilot grab, crush, kick, losing. `same()` gave equal numbers in all 14 scenes before the grab fix below.
   - **Not done:** `portrait()` runs only for the mech you wear, because the enemy's outline is no longer drawn. The game builds two mechs when it loads and cannot swap them later; the select screen (step 4) needs that.
   - **Fixed on the way, in the normal game too:** pulling the pilot out of a wreck that stood turned away from you put the fingers up to .4 m into the cabin wall. The left hand now wrenches the wreck round to face you first; `wallTry()` measures 0 at every angle tried, up to .5 radians either way.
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
- **Pilot grab:** the left hand slams onto the wreck's shoulder, the right punches in and tears the pilot out
- **Web page:** GitHub Pages serves `main` at https://guernica4u.github.io/Hatchbreaker/. Every push updates it after a minute or two
- **Heat:** punches and dashes share one gauge. Full means no dash and weak punches until it cools. Ripping a hatch clears it
- **Limb damage** on both mechs: a dead arm hangs and can't punch or block, a dead leg drags, a dead eye loses track, a wrecked hull lets go of its hatch sooner. Lose both arms and you can only ram. Punches land where you look. You get half back between rounds
- **Mech display** shows the real model, one picture per part

## Known rough edges

- Fights have mostly been tested by a bot. It wins nearly every time, so the enemy is probably too easy
- During the pilot grab the left hand can brush the shoulder it holds, by up to 22 cm on a standing wreck
- Sounds added with heat and limb damage have not been checked by ear
- The enemy has no heat, only you do
