# For contributors

Everything you need to work on Hatchbreaker, for people and for their Claude. Three files, in this order:

1. `HANDOFF.md`: what to build now, step by step. **"Continue the last task" means: open it and do the first unticked step.**
2. This file: how the game works inside, how to test it, and what has already been tried.
3. `CLAUDE.md`: the short version. Claude Code reads it by itself.

## Start here (first time)

You need:

| Tool | For | Needed? |
|---|---|---|
| Git, and write access to this repo | Getting and sharing changes | Yes |
| Node.js | Building `game.html` | Yes. Nothing to install with npm |
| Python 3 | The test server | Yes. |
| Blender 5.2 | Changing the shape of a mech or the pilot | Only for models |

```
git clone https://github.com/Guernica4u/Hatchbreaker
cd Hatchbreaker
node build_game.js
node tools/check.js
```

Then double-click `game.html`. If it plays, you are ready.

What to say to your Claude: **"Read FOR_CONTRIBUTORS.md and HANDOFF.md, then continue the last task."**

## The loop for every change

1. `git pull`
2. Write your name and the step under "Who is on what" in `HANDOFF.md`, commit and push that. Now nobody else starts the same thing.
3. Change the source files. Never edit `game.html` or `viewer.html`; the build overwrites them.
4. `node build_game.js`, then `node tools/check.js`. Silence from the check means the scripts parse.
5. Test it (see "Testing"). Look at pictures, do not trust numbers alone.
6. Tick the step in `HANDOFF.md`, say what is still rough, and add anything the next person must know.
7. Commit the sources **and** `game.html` together, then push to `main`.

`game.html` is about 19 MB and every version stays in the git history, so build as often as you like but commit it once per finished step, not once per experiment.

If a pull conflicts in `game.html`, `viewer.html`, `mech.glb` or `mech.blend`: these can't be merged. Merge the source files, then build again and commit the fresh one.

The repo is public. No keys, emails, real names or paths from your computer in files, commits or pictures.

## What the game is

You are the mech, seen from inside its cockpit. Walk up, punch, block, dash, wear their armour down, tear the hatch open, pull the pilot out, crush them and throw them aside. If you lose, the same thing is done to you, seen from your own seat.

A fight goes: boot-up, the enemy drops out of the sky, fight, "Armour broken", F to rip the hatch, E to grab the pilot, click to finish. With an arm gone, F kicks them down instead, R for the next enemy. Losing: the screen dies, you hear them come, they rip your hatch and pull you out, R to reboot.

## What the owner likes and does not like

Learned the hard way. Read it before you design anything.

**Likes**
- Titanfall 1 as a feeling: used, heavy, industrial, military. A tall, boxy machine with one eye and a pilot you can believe is inside.
- The arms, the punches, the visible dents, the way the hatch doors tear off. Leave these alone unless asked.
- Moves that stay under your control. Finishers are live actions, not cutscenes.
- Being able to follow what the hands do. If a hand does something, it should be seen doing it.
- The snug cockpit, "made for them to control it".

**Does not like**
- Anything round, cartoony, toy-like or too clean. This was the most repeated complaint. Flat hard-edged plates, many small panels, real machinery in the gaps.
- Body shapes that look like an egg, a carrot or a child's robot. The torso went wrong many times: it is tall, wide at the shoulders, narrow at the waist, and is also the head.
- An eye that looks human. It is a camera block with a bar of light.
- Clipping. Hands through armour gets noticed every time.
- Things that stop dead in the middle of a big moment, or go limp right after one.
- Doors or parts that fly off in a direction nobody pulled them.
- A display that lies: the outline must match the mech and show only parts that can really break.
- Black smoke filling the view.
- More Mad Max. The desert stays, but new maps and mechs are cleaner and military.

**How they give feedback**
- Often by voice, so a word may be misheard. Go by the meaning.
- When one thing is criticised, fix that thing only.
- Answer in short, plain words. Say what changed and what you could not check.

**Originality.** Titanfall is the inspiration, not a source. No logos, names, sounds or copied designs from it, in the game or in file names.

## Files

| File | What is in it |
|---|---|
| `game.src.html` | The game itself. See the map below |
| `game_mech.js` | `makeMechKit(THREE)`: the `Mech` class |
| `mech_1.js` | The description of the mech we have: every number, pose and guard punch that belongs to its body |
| `game_hud.js` | `makeHUD(root)`: everything drawn on the glass |
| `game_fx.js` | `makeFX(THREE, scene, opts)`: sparks, dust, oil, scars, smoke. Pooled, few draw calls |
| `game_sound.js` | All sound, made in code. No audio files |
| `viewer.src.html` | A model viewer, and the home of the full-strength punches (`MOVES`), `GUARD` and `BLOCK`. The build copies them into the game |
| `build_game.js` | Packs Three.js r170, the models and all scripts into `game.html`, and shrinks the mech file |
| `mech_blend.py` | Starts the mech model: helpers, joints, joining |
| `mech_parts.py` / `mech_cockpit.py` | The shapes: hull, arms, legs / the inside |
| `mech_look.py` / `mech_output.py` | Paint and wear / lighting, baking, export |
| `pilot_blend.py` | The pilot |
| `tools/` | Test server, syntax check, test helpers |

### Map of `game.src.html`

In order from the top:

| Part | Look for |
|---|---|
| Arena | `height`, `crate`, `rock`, `MAP={sand:true}`. Only a sand map throws up landing dust |
| Loading the two mechs | `load()`. One model, copied; the copy gets the enemy's paint |
| Noise and dust from moves | `happen()` |
| A punch landing | `onHit(a,v,move,side,contact)`. All damage numbers for punches are here |
| Limb damage | `partOf`, `harm`, `wreck`, `scorch`, `repair`, `ram` |
| Heat | `warm`, `cool` |
| Armour | `hurtFoe`, `hurtMe` |
| Enemy brain | `think`, `strike`, `choose`, `attack`; what each enemy is like: `style` in `mech_1.js`, `WAYS`, `way` |
| Pilot | `makePilot` |
| Hatch, grab, crush | `begin`, `reach`, `JOBS`, `carry`, `hold`, `topple`, `actions` |
| Being pulled out yourself | `blackout`, `execute`, `blackEnd` |
| Rounds | `start`, `nextRound`, `dropIn`, `revive` |
| Keys and mouse | `hit(side)`, `dash`, the `keydown` listener |
| You, per frame | `drive` |
| Camera | `camera` |
| Everything, per frame | `tick` |

The code is dense, with long lines. Search for names rather than reading top to bottom.

## How it works

**Space.** Metres. In the game y is up and a mech faces +z, with +x on its *own left*. In Blender z is up and it faces -y. A mech is about 7.7 m tall. The arena is a circle of about 41 m.

**Two mechs, one class.** `me` and `foe`. Anything one can do to the other goes through functions that take `(a, v)`, attacker and victim. Write new moves that way and the enemy gets them for free.

**Poses.** A pose is an object of channels:

| Channel | Meaning |
|---|---|
| `pel`, `prot`, `tor` | Hip position, hip rotation, torso rotation (degrees) |
| `L`, `R` | Fist target `[out, up, forward, frame]`. Frame 0 = torso, 1 = follows the punch aim, 2+ = body |
| `Lp`, `Rp` | Which way the elbow points |
| `Lw`, `Rw` | Wrist rotation |
| `fL`, `fR` | Foot `[x, z, lift, yaw, pitch]` |
| `ram` | Piston on the left arm, 0 to 1 |

A move is a list of keys over time with an easing (`io`, `in`, `out`, `lin`), plus events such as `[.53,'hit','L',.8]`: at .53 s the left arm hits with strength .8. `mech.idle` replaces the guard pose while set, and `mech.ease` is how fast it settles.

**Order of things.** `mech.act` is the punch being played. `mech.job` is a finisher (`rip`, `grab`, `crush`, `launch`, `hurl` or `thrash`, or `butt` and `stomp` with no arms) or a move in a fight: the arm grab (`arm`). `boot` is the one-armed kick. `mech.hands.L.w` above 0 means something else is steering that hand.

**Hands on things.** `reach(mech, side, point, weight, length, elbow, palm, fingers)`. Work out the point in the world every frame, from the thing being held, or it will drift. `length` is wrist to palm.

**Punch contact.** The fist is stepped in small slices, tested against boxes (`boxes` and `limbs` in `mech_1.js`), then placed exactly on the real surface by a ray (`settle`). That is why hits look solid. `dent()` pushes the real vertices in; only the enemy is dentable.

**Damage.** Armour is `st.hp` (you) and `ai.hp` (enemy), 1 to 0. Limbs are `mech.parts`, 1 to 0. Under .5 is "damaged": weaker and slower. 0 is "broken": `wreck()` runs once. A torn-off arm is 0 and also `mech.gone.L` or `.R`.

**Heat.** `st.heat`, 0 to 1. Punch .11, two-handed smash .2, guard punch .045, dash .27, ram .16. At 1 you overheat until it falls under .25: no dash, weak punches. Cools after .85 s without use. Only you have heat today; the enemy does not.

**Enemy brain.** `ai.mode` is one of `walk, circle, tele, swing, rest, block, back, reach, hold, hurt, stun, held, wait`. How often it does what comes from `way()`: to change or add an enemy, edit its line in `WAYS` and put its name in `NAMES`. `tele` is the glowing eye before a punch: always keep a warning like that.

**Slow motion and hit stops.** `freeze(seconds)` stops the action, `slowTo` / `slowT` slow it. Use small amounts. The owner notices when they get in the way.

**The display.** `hud.update(dt, state)` once a frame. Also `hud.message(big, seconds, small)`, `hud.prompt(key, text)`, `hud.hurt`, `hud.land`, `hud.glitch`. The mech display is a set of pictures `portrait()` takes of the real model at load. Messages are short machine readouts, never advice.

## Adding a move that touches the other mech

The pilot grab in `JOBS.grab` is the best example. What made it work, after several bad tries:

1. **Stand at the right distance.** `gap(j)` sets it. Too close and the forearm lies sideways across their hull, and no elbow setting fixes that. This was the real cause of the clipping.
2. **Go in along the opening**, not in a straight line from the shoulder.
3. **Give the other hand a job.** It braces, pushes or holds. An idle arm looks dead.
4. **Correct the last few centimetres** from where the palm really is (`j.fix`), because the arm solver lands slightly off. In a fast move, start correcting during the wind-up: once the hand is on its way in there is no time left, and it goes through a wall on some tries and not on others. Measure at least eight tries.
5. **Move the victim too.** A grabbed machine should give, sway and be pulled.
6. **Check it with `grabTry` and `grabLook`**, for a kneeling and a standing wreck, and from the enemy's side.

`rip`, `grab` and `crush` run only once the fight is over (`canRip`, `canGrab` check `state=='down'`). `arm` runs in the middle of a fight (`canGrip`): `think()` waits while `foe.gripBy` or `foe.job` is set, and a punch that lands before the hand has closed knocks the grab away.

## Adding a second mech body

Everything about one body is in its description, `mech_1.js`, which a mech carries as `mech.spec`. Anything new that depends on the body goes there, not into the game code: write `a.spec...` for the one who acts and `v.spec...` for the one it is done to. `v.at('hatch')` gives a named place on the hull, out in the world.

A second mech needs a file like it, `mech_N.js`, that sets `MECHS.mech_N`. The build picks it up by its name and packs the file in `model:'...'` once, however many mechs share it. `paint` colours it for you and for the enemy, `scale` resizes the model (only the model: the lengths in the description must fit the result).

Until there is a select screen, the address chooses: `game.html?me=mech_2&foe=mech_1`. `mech_2.js` is a stand-in made from `mech_1.js` by scaling every length; replace the whole file with the real one. Then run `pair()` from `tools/dev.js` in every pairing.

Between two different bodies the standing distances are corrected by `deeper(a,v)`, how much further out the other one's hatch sits. What to watch:

- `load()` builds both mechs once. Changing mech without reloading the page is not possible yet
- `inHull()` and `wallTry()` in `tools/dev.js` measure against the hull of the current mech, scaled. A body of another shape needs its own outline there
- `portrait()` runs for the mech you wear only; the enemy has no outline on the display
- **The finishers and the arm grab (`JOBS`) are choreography.** They take the distances, grab points and hand sizes from the description, but how far the body crouches and leans, and the paths in `SMASH`, `SLAM` and `LAUNCH`, are written for a mech of this height. All classes are meant to be about this tall. Look at each move again with a new body
- The enemy always finishes you with `crush`, whatever its `finish` says: only that one ends in the lost screen

To prove that a change moves nothing, run `same()` before and after it, see Testing.

Keep the joint names the same in every mech (`shoulder.L`, `elbow.L`, `wrist.L`, `ram.L`, `hatch_top`, `hatch_low`, `eye`, ...). Every finisher finds its parts by those names. Do this move first with the current mech only, and check that nothing changed, before adding a new one.

A new mech file adds 10 to 15 MB. Consider smaller textures (2048) for the second one.

## The models

**The owner makes the mech models.** Read this to know how they work, but leave the mech files alone.

```
blender -b --factory-startup --python mech_blend.py -- pit       # quick pictures of the open cockpit
blender -b --factory-startup --python mech_blend.py -- preview   # quick pictures of the whole mech
blender -b --factory-startup --python mech_blend.py -- final     # bakes textures, writes mech.glb and mech.blend
```

- Set `MECH_OUT` to a folder for the pictures. With a graphics card `final` took about 90 seconds.
- The model is written in code. `mech.blend` is written by the script, so changes made by hand in Blender are lost.
- Pictures lie less than descriptions. Render, look, fix, repeat, before showing anything.
- `mech_rng.json` fixes the random panel pattern, so changing the torso does not reshuffle the arms and legs the owner likes.

## Testing

```
python tools/serve.py
```

Open `http://127.0.0.1:8137/game.html`, then in the browser console:

```js
await new Promise(r=>{const s=document.createElement('script');s.src='/tools/dev.js';s.onload=r;document.head.append(s)})
```

This stops the normal clock. The helpers run the game themselves, faster than real time. Reload the page to play normally again.

| Call | What it does |
|---|---|
| `ways(2)` | How each enemy fights against the bot: distance, guard, combos, grabs, backing off. Takes about a minute; raise the number for steadier figures |
| `bot2(1,.6)` | Plays one fight and reports who won, how long it took and which limbs broke. `.6` is how often it dodges |
| `fight(-1.5)` | Sets up a standing fight, enemy at that distance mark |
| `run(2)` | Runs two seconds |
| `beat(true)` | Beats the enemy: `true` kneeling, `false` standing |
| `await grabSheet(true,'name')` | Pictures of the pilot grab, and how deep each arm cuts into the hull |
| `grabTry(true)` | The same check without pictures, fast. Good for trying many settings |
| `await grabLook(true,[.4,.8],'name')` | Close-ups at those moments |
| `await ripSheet(true,'name')` | Hatch rip |
| `await crushSheet(true,'name')` | Grab and crush |
| `await limbSheet('name')` | Broken limbs, messages, ram |
| `await pitShot('name')` | The open cockpit |
| `await youRipped('name')` | The enemy ripping your hatch |
| `hits(me,8,-.2,0)` | Which part each punch lands on |
| `blockTry(.1)` | One punch at you, Shift pressed that many seconds before it lands. `blockTry(.1,'tap')` taps Shift first, `blockTry(.1,'ram')` uses the ram |
| `await blockSheet('name')` | Pictures of the timed block |
| `armOdds(5,20)` | How often you win the arm grab at 5 clicks a second, 20 tries for every row of the odds table |
| `await battleSheet('name',5,.4,me)` | Pictures of the click battle: clicks a second, how whole the arm is, who grabs |
| `gripStat('L',me)` | How well the hands sit in the arm grab, and how deep they cut into the hull. `foe` instead of `me` turns it round |
| `await armSheet('name',.4,true,'L',me)` | Pictures of the arm grab: how whole the arm is, staggered or not, which arm, who grabs |
| `await shoulderSheet('name')`, `await reachPair('name',.2)` | Your own shoulders during punches. The second one shows guard punches aimed high at full reach, with and without the shoulder mount |
| `await tearSheet('name','L')` | Pictures of tearing the arm off, throwing it away and the empty shoulder |
| `await lossSheet('name')`, `snatchOdds(5)`, `snatchRate(4)` | The enemy taking your arm (`lossSheet('name',.4,true)` for the right one, with the left already gone): pictures, how often you keep it at that many clicks a second, and how often it tries in whole fights |
| `await launchSheet(true,'name')` | Toss the pilot up and punch them away. Says where the fist and the pilot are just before the hit |
| `await hurlSheet(true,'name')` | The one-armed throw. Says how close the pilot comes to your eyes and to the wreck |
| `await thrashSheet(true,'name')` | The ground slams and the throw. For the slams among the pictured moments: height of the fist, the pilot's head and hips, then how far the pilot and you are from the wreck. A list of times as the fourth argument picks the moments |
| `await stompSheet(true,'name')` | The armless stomp. `foot` = how far the ankle is from the pilot when it lands |
| `loseTo(1)` | You lose to an enemy with that many arms: the sounds in order, how dark the screen stays, and whether R still works |
| `await stumpSheet('name')`, `await bootSheet(true,'name')` | The torn shoulder close up; the one-armed kick, on a kneeling (`true`) or slumped wreck |
| `await buttSheet(true,'name')` | The armless headbutt finisher, on a kneeling (`true`) or slumped (`false`) wreck. Lists for each blow: time, how far your hood is from the middle of their torso (the hatch is at about 1), its height, your eyes' distance, and the gap |
| `errs` | Script errors. Should be `[]` |

Pictures land in `shots/`, which git ignores.

- Long runs freeze the page. Split them with `setTimeout`.
- A hidden browser tab runs slowly or not at all.
- The bot does not get bored, miss or panic. Its results are not proof that something is fun. Play it.
- Sound can't be tested this way. Someone has to listen.

Before you call a step finished:

- [ ] `node tools/check.js` prints nothing and `errs` is empty
- [ ] Looked at from your own eyes and from the side
- [ ] Works on a kneeling and a standing enemy
- [ ] Works when the enemy does it to you
- [ ] Works with a broken arm, and with both broken
- [ ] The round after it starts clean: doors, arms and paint are back
- [ ] Played by hand with real keys and mouse

**Nothing should have changed?** `same()` in `tools/dev.js` plays 14 fixed scenes (every punch, bot rounds, all finishers, both sides of the grapple, losing) with fixed randomness and gives one number for each, made from every joint in every frame. Run it once on a freshly loaded page before your change, and once on a freshly loaded page after: equal numbers mean nothing moved differently. Dents and a few other things carry over from scene to scene, so one changed scene can change all the later ones. To see which scenes really changed, run them one by one, `same('moving')`, in the same order on both versions, the ones you expect to change last. It does not cover colours, effects or sound. It takes about 20 seconds.
