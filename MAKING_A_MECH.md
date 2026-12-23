# Making a new mech

What we learned building the light mech on 2026-12-22 and 23. Part 1 is the modelling, part 2 is what a new mech keeps and what it must have for itself, part 3 is the order to do it in. Names in `code` are in the files named next to them.

# Part 1: modelling

## Working with the owner

- **Ask for a picture first.** Hours went into shapes they didn't want. The moment there was a reference picture it went right in three rounds.
- **Compare side by side, from the same angle.** Render ours from the picture's camera angles and put the two next to each other. Differences you can't name in words are obvious there.
- **If a shape is rejected twice, stop refining it.** Go back to the last version they liked, or show a few clearly different ones. Four rough heads were all rejected, but they told us the answer: go back.
- **"Too round" and "too basic" are different complaints.** Few big flat planes look basic. Many small curved plates look like an egg. What worked: a smooth curved nose, broken up by straight-edged things (vent frame, eye block, seams, a colour slash).
- Save every version they have seen before changing it. They do go back.

## What they rejected

| Rejected | Why |
|---|---|
| Egg-shaped hull, black lower half | Round and ugly |
| Face as wide as the shoulders | "Fat" |
| Flat brow over a square eye, turtle-shell roof | Not the head they wanted |
| Four block-out heads: wedge, bunker, split, small head | "All bad" |
| Camera on a stalk, canisters, loose tubes on the roof | Messy |
| Wings / fins on the back | Removed on sight |
| Zigzag lines, plates with four dots like dice, big stripes, big numbers | Cartoony |
| Skinny arms | Fine in a picture, too thin in first person. Arms fill the screen in the game, so build them thicker than looks right |

## What they liked

- The hatch: the whole face swings up like a visor, the chin folds down as a step, a lit cockpit behind with the pilot in it. "Amazing."
- One clean eye, square to the front, set into an armoured block
- Dense small bolted panels at slightly different heights, like the first mech. That mech is the bar for detail
- Big round drums at the joints, dark frame showing between slim plates
- Pale armour, dark metal, one accent colour used sparingly

## Technique

- A mech is a Python script that Blender runs. Never edit the `.blend` or `.glb` by hand. The light one is `mech_light.py`; shared shapes are in `mech_shared.py`, the hand in `mech_hand.py`, paint in `mech_look.py`.
- **Quick look:** `MECH=light`, `MECH_OUT=<folder>`, optional `VIEW=a`, then `blender -b --factory-startup --python mech_blend.py -- preview`. About 45 s to build, 5 s a picture. Render two sets at once in two Blenders, not more. **Export:** `-- final`, about a minute.
- Useful tools in `mech_light.py`: `Skin.lay` (curved plate between two lines, panels that follow the curve), `pan` (flat plate through any points), `fine` (breaks a face into small worked panels), `strip`, `drum`, `bones` (limbs), `fatten` (thicker limb, same length), `grow` (scale about a point).
- **A plate on a plate:** four corners in space are rarely flat, so a thin panel laid on top pokes through in slivers. Lift it a centimetre more, or use `Skin`.
- **Plan the hatch and cockpit from the start.** The first head was solid and had to be hollowed out. Every plate needs a dark lining behind it, and every seam a lip behind it, or you see the lit cockpit through the gaps.
- `mech_cockpit.py` fits any hull about 1.1 m wide inside, 2 m high, with 1.4 m in front of the seat. Move it into place, don't rebuild it.
- All parts run in one shared namespace. A short name such as `tb` or `loop` overwrites the helper of that name, and something far away breaks. Use long names.
- Lettering goes on after mirroring, or it reads backwards on one side.
- Look at it from the front too. Nearly every head that failed looked fine at an angle.
- Things that look like a face get noticed. Two slots and a line on a fin made a cartoon face.

## What the game needs from a model

- About 7.5 m tall, feet on the ground, facing -y in Blender. Joints by name: `root pelvis torso eye hatch_top hatch_low`, and for `.L` and `.R` `shoulder elbow wrist finger0a..3b thumba thumbb hip knee ankle`. A leg with one more part has `hock` between knee and ankle; the game bends it by itself (`leg4`).
- Doors: `hatch_top` turns up around the roof, `hatch_low` folds down, the eye hangs on `hatch_top`.
- Pivots in the middle of the joint, or arms and legs come apart when they bend.

# Part 2: what to keep, what not to

## Every mech keeps (never rebuild these)

- The enemy brain, rounds, hits, heat, limb damage, dents, sparks, sounds, arena, pilot model
- Arm tearing and its click battle. Only the strength differs, by weight: `TUG.body`
- The heavy punch: hold, let go, breaks a block (`HOLD_`, `hv` moves). Every mech has it
- Dash on Space, punches on the mouse, finisher on F, grapple on E, abilities on Q and R
- The hand clench at the end of the boot-up. The owner likes it on every mech
- The ragdoll, torn shoulder, cockpit interior

## Every mech needs its own (never reuse)

- **Boot-up.** A recolour was rejected. Another idea, not another colour
- **Any text or drawing that names a part.** The light mech's boot-up said "Ram loaded" and "Guard locked", parts it doesn't have. Search the display for every word the first mech uses
- **Display:** its own colours and shapes, same places, so you find things. The owner wants it "slightly different", not a new layout
- **Punches:** eight or nine of its own, with its own weight. Never another mech's sped up
- **Walk and sprint**, because the legs differ
- **Finisher.** Its own ending, even when the hatch rip and the grab are shared: the first crushes, the light one throws the pilot up and punches
- **A hand weapon** is locked to the fist and the fist follows one smooth path. Its point stays in view from wind-up to end. The first version did neither and felt finicky and too fast to see
- Two abilities, guard pose, beaten poses, hit boxes, where hands take hold

## Feel

- **Light:** many small quick hits, little shake, little damage, thin armour, no block, sprints instead. Weak at tearing arms off
- **Heavy (to come):** the opposite. Few, slow, huge hits, strong at tearing arms off. `heavy:true` in its body already gives it that
- Quick is not the same as sped up. The light mech was first made too fast to read. Each punch must still show a wind-up, a hit and a return
- Stuns short: .6 to 1.3 s. Longer felt overpowered
- Show the danger first: an enemy's big move always has a wind-up you can see

## Finishers and moves

- **Tension before release.** Heave, stuck, heave, a held moment, then it gives. The first Gutline finish went straight from stab to flying pilot and felt empty
- **Nothing stiff.** A body on a line or in a fist is dead weight: it lags, swings, flops. Pilot mode `limp` plus a weight on the feet does it
- **A rope is a rope.** It hangs, loops when slack, snaps straight when pulled. Drawn as a line that shrinks, it looked like a rod
- **Let the victim fight back**: grab at the line, stagger, claw
- Keep the player's own hands out of the middle of the screen, and end the move where the camera can see it. One slam landed inside the wreck
- Both hands need a job. A free hand floating in front of their face was noticed at once. Find the real surface (`brace`) instead of guessing a point
- Different range, different version: thrown from far, walk up and stab when close, just stab when closer

# Part 3: how to do it

1. Reference picture, and the owner's words for how it should feel. Agree on weight, two abilities, finisher.
2. Model to preview quality. Side by side with the picture. Owner says yes.
3. Hatch, lining, cockpit. Preview open and shut. Then export.
4. Test room: copy `light_room.src.html`'s idea. Walk, sprint, all punches, hits from four sides. Owner looks here first; it is much quicker than changing the game.
5. Poses and punches as plain data in one file, like `game_light.js`. Body differences in one object, like `LIGHT_BODY` in `game_mech.js`.
6. Into the game as yours, then as the enemy. Check with a picture sheet: every punch lands, arm torn off, hatch rip, pilot grab, fall, and losing from inside its cockpit.
7. Its display, boot-up and page in the hangar (`CARD`, `POSE`, `bays`; see the hangar note in `HANDOFF.md`).
8. Bot fights in every pairing. Aim for 25 to 40 seconds a round and the winner badly hurt. The bot is better than a person at some things, so the owner still has to play it.
9. `HANDOFF.md`, and anything new you learned goes in here.

## Traps that cost time

- A pose that is changed in place every frame adds up. That was the "wobbling" bug: copy it first.
- A new action must work from every state: mid-punch, one arm gone, enemy out of reach, armour already broken.
- Test on your own port. Another session may already be using 8137, and you'd be testing its game.
- All game code shares one set of names. A second function with the same name silently replaces the first: search for a name before using it (`choose` was already the enemy's).
- A hidden browser pane stops drawing, so anything timed there looks broken. Drive the frames with a timer in tests.
- Several sessions edit the same very long lines. Merge word by word, not line by line, and nearly all clashes disappear.
