# Hatchbreaker (working title)

A first-person mech brawler. You are the machine: punch, block, dash, break the other mech, tear its hatch open, pull the pilot out, crush them. Everything runs in one file, `game.html`, that works by double-clicking it.

- **"Continue the last task"** means: pull, open `HANDOFF.md`, and do the first open step under "What comes first now". Don't stop to ask what the task is.
- **First time in this repo:** read `FOR_CONTRIBUTORS.md`. It explains how the code fits together, how to test, and what has already been tried and rejected.
- **Making anything visible (a move, a model, a place):** read `HOW_TO_MAKE_THINGS.md` and `notes/1-what-the-owner-said.md` first, all of both, then the parts of `notes/` for your job. Go through the checklist with pictures before you show anyone.
- **New feedback from the owner:** add it to `notes/1-what-the-owner-said.md` in their words, with what to take from it.
- **Making or changing a mech:** read `MAKING_A_MECH.md` first. It has what the owner liked, rejected, and what every new mech needs.
- Update `HANDOFF.md` with every change, and `roadmap.html` (the public roadmap) when a step is finished.

## Build and run

```
node build_game.js        # packs everything into game.html (always do this after a change, and commit game.html too)
node tools/check.js       # syntax check of the packed file; silent = fine
python tools/serve.py     # test server on http://127.0.0.1:8137/game.html
```

`build_game.js` packs Three.js r170 from `lib/three/`. No npm install, nothing to download.

## Files

| File | What it is |
|---|---|
| `game.src.html` | The game: page, map, controls, camera, hits, limb damage, heat, enemy brain, hatch rip / pilot grab / crush (`JOBS`), rounds, frame loop (`tick`) |
| `game_mech.js` | `Mech` class: posing, legs that plant and step, punches, hit boxes, dents, limp limbs, falling body |
| `viewer.src.html` | The full-strength attack animations live here (`MOVES`, `GUARD`, `BLOCK`); the build copies them into the game. Guard punches are in `game_mech.js` |
| `game_hud.js` | Cockpit display: boot-up, armour, heat, mech outline, damage glitches |
| `game_hangar.js` | The hangar where you pick your mech and your opponent: people, lamps, crane, screens |
| `hangar_blend.py` | Builds, paints and lights the hall itself in Blender, writes `hangar.glb` |
| `game_watch.js`, `animations.html` | The animation viewer: every move seen from outside. Open `animations.html` next to `game.html` |
| `index.html`, `roadmap.html`, `site/` | The web page: front page, public roadmap, their style and pictures |
| `game_fx.js` / `game_sound.js` | Sparks, dust, oil, smoke / all sound, made in code, no audio files |
| `mech_blend.py`, `mech_parts.py`, `mech_look.py`, `mech_output.py` | The mech model, written as a Blender 5.2 script. Shapes are in `mech_parts.py`, the inside of the cockpit in `mech_cockpit.py` |
| `pilot_blend.py` | The enemy pilot model |
| `mech.glb`, `pilot.glb` | What Blender exports and the game uses |
| `models/lowpoly_m.glb` | The plain body the pilot is built on |

Never edit `game.html` or `viewer.html` by hand; they are built.

Rebuild the mech model (a graphics card helps; it took about a minute and a half on ours):

```
blender -b --factory-startup --python mech_blend.py -- final
node build_game.js
```

Use `-- preview` for quick pictures only, or `-- pit` for just the open cockpit; set `MECH_OUT` to a folder for them.

The damage display takes its picture from the model when the game loads, so it follows any change by itself.

## How things fit together

- One shared world: `me` and `foe` are both `Mech`s. Anything one can do, the other can: the enemy rips *your* hatch with the same `JOBS.rip`.
- Mech space: x is the mech's own left, y up, z forward. About 7.7 m tall. Joints are named (`shoulderL`, `elbowR`, `hatch_top`, ...). In Blender it is z up, facing -y.
- `reach(mech, side, point, weight, ...)` puts a hand on a point in the world. Use it for anything the hands touch.
- `state` runs: title, pick and enter (the hangar), ready, boot, drop, fight, down (their armour broke), won; or dead, blind, lost for you.
- Limb health is `mech.parts` = `armL armR legL legR torso head`, each 1 to 0. `harm()` wears them, `wreck()` is the moment one breaks.
- Heat is `st.heat`. Punches and dashes add to it, `warm()`; ripping a hatch clears it.

## Test helpers

With the test server running, load `/tools/dev.js` into the page with a script tag. Then in the console: `bot2(1,.6)` fights a round by itself and reports, `ripSheet(true,'name')` and `limbSheet('name')` and `pitShot('name')` save picture sheets into `shots/`, `grabSheet(true,'name')` does the pilot grab and also says how many metres each arm sinks into the wreck, `hits(me,8,-.2,0)` shows where punches land, `errs` lists errors. They step the game faster than real time, so also play it for feel.

## What the owner wants

- The feel of Titanfall 1: used, industrial, military. Original design only: no Titanfall logos, names or copied shapes.
- Not cartoony, not rounded, not toy-like. Flat, hard-edged plates and real-looking machinery.
- The desert map is fine as it is, but don't go further toward Mad Max. New maps lean military.
- Finishers are live moves, not cutscenes. The camera follows a little and always lets go the moment you move the mouse.
- Every hit should feel heavy. Nothing clips through anything, and nothing freezes in the middle of a big moment.
- When something is criticised, fix that thing and leave the rest alone. The arms, the punch animations and the dents are well liked.
- Punch with left and right click, block with Shift, dash with Space, rip with F (a kick when an arm is gone), grab with E.

## Working together

- Pull before you start. Build, check, commit and push after each finished change, `game.html` included.
- `game.html`, `mech.glb` and `mech.blend` can't be merged. If two people changed them, keep the sources from both and build again.
- Say in `HANDOFF.md` what you are working on, so two people don't rebuild the same thing.
