# How to make things for Hatchbreaker

For anyone who wants to help, and for their Claude. It is long on purpose: almost every line is something that was made wrong first, shown to the owner, and thrown out. Read it before you model, animate or build anything, and use the checklists.

**This page is the short course. The full notes are in the folder `notes/`, in six parts, each short enough to read in one go:**

| Read | When |
|---|---|
| [`notes/1-what-the-owner-said.md`](notes/1-what-the-owner-said.md) | **Always, first.** Every piece of feedback so far, in the owner's words, with what to take from it, what is liked and must not be touched, and how to read what they say |
| [`notes/2-animation-and-poses.md`](notes/2-animation-and-poses.md) | Any move. Both bodies measured, every pose number explained, the timing of every punch and big move |
| [`notes/3-code-recipes.md`](notes/3-code-recipes.md) | Any move, ability or person. A complete example that runs, every helper, poses for people, the traps |
| [`notes/4-models-paint-places.md`](notes/4-models-paint-places.md) | Props, weapons, paint, the hangar, new maps |
| [`notes/5-effects-sound-display.md`](notes/5-effects-sound-display.md) | Every effect and sound with its strength, the view, the display, words on screen, menus |
| [`notes/6-the-open-jobs.md`](notes/6-the-open-jobs.md) | A full brief for each open job: beat by beat, what the body does, what you see, what you hear, what will go wrong |

`FOR_CONTRIBUTORS.md` explains how the code works. `MAKING_A_MECH.md` has the technique for a whole new mech body. This file is about **making it land**.

Contents: 1 why things miss · 2 how to start a job · 3 animation · 4 the numbers · 5 the camera · 6 modelling · 7 colour and paint · 8 places (hangar, maps) · 9 sound, blood, effects · 10 checking your own work · 11 showing it · 12 worked examples · 13 what to tell your Claude

---

# 1. Why things miss the mark

Nearly every rejection so far was one of these eight. Check your idea against them first.

1. **It was only checked in numbers.** "No errors, the hand reaches the target" and it still looked wrong. Look at pictures from the side *and* from the cockpit, frame by frame. Every time.
2. **Only the arm moves.** The owner's words: "It looks like he has a pencil to his chest and pokes him with it." Power comes from the feet, hips and back. The arm is the last thing to go.
3. **It is too fast to see, or happens off screen.** A stab with a .1 s wind-up behind the camera is not fast, it is invisible.
4. **It is too close to the camera or inside the hull.** The hand sat half a metre inside our own cockpit for most of a finisher, and nobody measured it.
5. **Something jumps.** A hand that moves 2 m between two frames reads as "finicky", even when nobody can say what they saw. This is the most common word in the feedback.
6. **The pose is a ball.** Knees tucked, arms in, everything bent: it reads as curling up, not as jumping. Stretch.
7. **It is round, clean or bright.** Toy. See modelling and paint.
8. **It answers more than was asked.** One thing is criticised, five things get changed, and one of the other four was liked.

# 2. How to start a job

1. **Pull, and read what is already there.** `HANDOFF.md` has the owner's latest words at the top. Later words beat earlier ones.
2. **Write down what was said, in their words.** They usually talk, so a word may be misheard: "gut line" is the Gutline, "get slam" is the jet slam. Go by the meaning.
3. **Turn each complaint into something you can see or measure.** "Finicky" → what is the biggest jump between two frames? "Not aggressive" → how far do the hips turn, how far does he step? "Too close" → how many centimetres inside the hull?
4. **Look at the thing as it is now, before touching it.** Make a picture sheet (part 10). Half the time the cause is not what you guessed.
5. **Fix that thing and leave the rest alone.** Liked and not to be touched: the arms, the punches of the first mech, the dents, the arm rip, the mech figure on the display.
6. **Taste questions:** make your best choice and say which one you made. For a new *shape*, ask for a reference picture first.

# 3. Animation

## The five parts of every move

| Part | What it does | How long | If it is missing |
|---|---|---|---|
| **1. Ready** | You see what is coming: the weapon slides out, the eye flares | .1 to .3 s | "It came out of nowhere" |
| **2. Wind-up** | The whole body coils *away* from the target, weight on the back foot | .3 to .7 s | "Weak", "a poke" |
| **3. Strike** | The fastest part. It speeds up all the way to the hit, never slows before it | .1 to .2 s | "Floaty" |
| **4. Hit** | Everything stops for a moment (`freeze`), then both bodies react | .05 to .13 s frozen | "No impact" |
| **5. Follow-through** | It carries on past the target, then settles back slowly | .4 to .9 s | "Snaps", "goes limp" |

Finishers add **tension** between 3 and 5: heave, stuck, heave, a held moment, then it gives. The first Gutline finish went straight from stab to flying pilot and "felt empty".

## Whole body

- **Order: feet, hips, back, shoulder, arm.** Each starts a few hundredths of a second after the one before. In the pose: `fL`/`fR` and `pel` first, `prot`, then `tor`, then `reach()` for the hand.
- **The step is the power.** For a big strike the front foot lands as the hit lands: `fL` from about 1.0 to 2.0 ahead, `pel` forward by 1 to 1.5 m, on top of moving the whole mech in.
- **Coil, then uncoil past centre.** Turning from -40 to +40 degrees looks like a punch. From -10 to +10 looks like a shrug.
- **The other arm works too.** Guard, brace, shove, counterweight. A free hand floating in front of a face was noticed at once.
- **Move the victim.** Shoved back with feet scraping, folded round the hit, dragged, thrown off balance. If only the attacker moves, there is no contact.

## Smooth

- **One path.** Put the hand on a single smooth curve from start to end (`glide` in `game.src.html`). Never write "in phase 2 the hand is here, in phase 3 it is there": that is where jumps come from.
- **Lock a weapon to the fist** and move only the fist (`wield`). Placing hand and weapon apart is how the spear got left behind.
- **Start from where things are.** When one move hands over to the next, save the position at that moment and begin there. The enemy's leap became smooth when the hand was already flying toward your arm *during* the leap, and the grab took over from that exact spot.
- **Fade in, fade out.** `reach` weight from 0 to 1 over .1 to .25 s, and back. Never set it to 0 while the arm is stretched out.
- **Never snap into a pose.** After being pulled, the arms swing past, *then* sink into the dazed pose (`whipOver`).

## Bodies with no control

"Like when you're skydiving: your arms are flailed back because you're going fast and have no control."

- Whatever is pulled leads. Everything else trails behind it and flaps, each limb in its own rhythm. Two arms moving the same look like a puppet.
- When the pull stops, the limbs keep going. That overshoot is what sells the weight.
- Never curled up. Curled up means in control.

## Jumping

1. **Load:** feet planted flat, hips down, arms swung *back*. The feet do not leave the ground yet. (Ours floated while still crouching.)
2. **Push:** legs go nearly straight, arms swing up, toes last off the ground.
3. **Air:** stretched, legs trailing behind and below. In numbers: how far the feet lift should be about .6 m less than how far the hips rise. Lift them the same and the legs stay folded: a ball.
4. **Top:** a short hang, one knee drives forward for the landing.
5. **Land:** hips drop fast and low, dust, shake, a held moment, then up slowly.

## Aggressive or not

| Looks timid | Looks aggressive |
|---|---|
| Hand starts at the chest | Fist starts behind the ribs, torso turned away |
| He stands still | He lunges in from out of reach |
| Weapon goes in, stops | Weapon goes in and the other one is shoved back three steps |
| Lowered, put down, dropped | Slung, torn, flung with a full turn of the body |
| Even speed | Slow, slow, slow, *gone* |

# 4. The numbers

A mech is 7.5 m tall. The eye is at about 6.5 m, the shoulder at 5.7 m and 1.7 m to the side. **An arm reaches 2.5 m to the wrist, about 3.2 m to the knuckles.** Ask for more and the arm goes straight and the hand misses.

| Thing | Good value |
|---|---|
| Distance for a punch | 4.3 m between the middles |
| Distance to hold something out in front | hand 2.5 to 3 m ahead of your middle |
| Fist at the ribs, wound up | 2 m to the side, or it is inside the hull |
| Normal punch, start to hit | .2 to .5 s |
| Heavy move, start to hit | .6 to .8 s |
| A stun | .6 to 1.3 s. Longer felt unfair |
| `freeze` on a hit | .05 small, .09 heavy, .13 the biggest |
| `shake` | .1 step, .4 hit, .75 huge, 1 only for a finisher |
| Hips dip for a wind-up | .3 to .6 m; 1.0 to 1.5 for a jump |
| Biggest move of a hand between two frames | about .7 m, in the strike itself |

**Pose channels** are in `FOR_CONTRIBUTORS.md`. In short: `pel` `[side, up, forward]` metres; `prot`, `tor` `[lean, tip, turn]` degrees, where a positive turn brings the right shoulder forward; `L`, `R` the fist `[out, up, forward, frame]`; `Lp`, `Rp` which way the elbow points; `fL`, `fR` `[x, z, lift, yaw, toe down]`. `mech.ease` is how fast a pose is reached: 6 lazy, 12 normal, 20 quick, 30 a strike.

# 5. The camera (you are inside it)

This is a first-person game. A move that looks great from the side can be useless from the cockpit.

- You see about 40 degrees up and down and 50 to the sides. **The best place for a hand is ahead, a bit low, a bit to the right:** `x` 1, `y` 5.2, `z` 2 to 3.
- **Keep the arm under your line of sight.** At eye height the forearm covers the whole screen at the exact moment of the hit.
- The point of a weapon stays in view from wind-up to end.
- End a move where the camera can see it. One slam landed inside the wreck, another behind the player's feet.
- Finishers are not cutscenes. `follow` may guide the view; moving the mouse always wins.
- **Never let the view chase something you are holding.** It turns with you, so you spin. Follow only its height (see `stab`).
- Your own hull is invisible to you but still there. Hands go through it unless you measure (`clips`).

# 6. Modelling

## What fits

Used, heavy, industrial, military. Flat, hard-edged plates over real machinery. Titanfall 1 as a *feeling*, never copied.

- **Proportions before details.** Tall boxy hull, wide shoulders, narrow waist, all four limbs. If the plain outline is wrong, no amount of bolts saves it.
- **Three sizes of detail:** a few big plates, many medium panels at slightly different heights, small bolts, vents and hoses in the gaps. Only big ones: "too basic". Only small ones: noise.
- **Break every edge.** A thin bevel catches light. A razor edge says "computer cube", a wide round one says "toy".
- **It has to look like it works.** Pistons end at something. Hoses start and stop somewhere. A blade has a socket, a hinge has a pin, a hatch has a hinge side.
- **Nothing should look like a face**, a skull, an egg, a gecko or a child's robot. All of these happened.
- **Thicker arms than looks right.** They fill the screen in the game.

## A prop or weapon

1. Say what it does in one sentence, and let the shape follow. The harpoon: goes in like a spear, stays in with hooks, comes back on a cable. So: head, flukes that spring open, an eye for the line.
2. Ask how it is held or carried *before* modelling. The first harpoon had a handle, "I just don't like how it has the handle", and it made no sense for something you throw.
   Second try: clamped on top of the wrist. "Make it so he's actually holding it, like it's a knife." **If a hand uses it, the hand is closed around it.**
3. Size it against the hand: a fist is .65 m across. The harpoon is 2 m, so it reads at arm's length.
4. Build it from sections (`loft` in `game.src.html`): a list of cross-sections along its length. Flat sides, quick to change.
5. Colours: dark core, one pale plated part, bright metal *only* on edges that cut, one thin band of accent.
6. Use the worn-metal materials that are there (`wreckMat`, `detail`) so it matches the mechs.
7. Look at it alone from four sides, then in the hand, then in the cockpit.

## A mech

Read `MAKING_A_MECH.md`. **The owner decides the bodies.** Don't start one without a reference picture from them.

# 7. Colour and paint

- **No vibrant colours.** The owner: "Stop giving them their own super vibrant color." A mech is told apart by its shape, not by its paint. Greys, dark metal, drab tones, worn and dirty.
- One main tone, one second tone close to it, markings barely there.
- Rejected: orange on grey, navy with bone white. Taken: the light mech's pale armour with small red marks.
- Show two or three paints as pictures before settling on one.
- **You and the enemy wear nearly the same paint.** The owner said so. The enemy differs by its red eye and a slight warm tint, nothing more.
- Wear goes where hands and edges are: bright scratches on corners, dirt in seams, rust running *down* from bolts.
- Changing colours without a new bake: `tools/repaint.py`, half a minute.
- Check it in the sun of the arena and under the hangar lamps. They look very different.

# 8. Places

The hangar (`game_hangar.js`) is the example.

- **Ask what happens here, then build that.** A repair hall has a crane, racks, tool carts, hoses on the floor, someone welding. Random crates in the dark are not a place.
- **People have a job.** Nobody just stands there, and nobody is ever in the pose the model came in. They work on something with their hands, or they are lined up ready to go to war.
- **Things that move:** a crane that crawls, people walking, sparks, screens that change, steam. Five small ones are enough.
- **Light in layers:** the thing you look at is brightest, a cool rim behind it, warm lamps far back, and enough soft light that nothing is plain black.
- **Real things have a size.** Put a person in it. Doors 9 m, rails 1 m, a barrel 1.1 m.
- **Speed:** the owner's computer is not fast. Pour everything that stands still into one mesh per material (`pour`). At most two lamps with shadows.
- The desert map stays as it is. New maps lean clean and military, not Mad Max.

# 9. Sound, blood, words

- A heavy hit is several sounds: a low thump, a metal crack, small debris after. Something has to move *before* it too: a servo, a swing.
- Nobody's Claude can hear. Say which sounds you changed, so the owner knows to listen.
- Blood is dark and thick, with drops and runs. A red tint is not blood.
- Words on screen are short machine readouts about **your own** mech: "Left arm disabled". No advice, nothing about the enemy, nobody talking to you.

# 10. Checking your own work

Do all of this before anyone else sees it.

**The tool:** start `python tools/serve.py`, open `http://127.0.0.1:8137/game.html#watch`, and add the helpers:

```js
await new Promise(r=>{const s=document.createElement('script');s.src='/tools/watch.js';s.onload=r;document.head.append(s)})
await sheet('mine',[['Gutline, up close',[.1,.3,.45,.6,.7,.8,1,1.3]]])          // from the side, into shots/mine.jpg
await sheet('eyes',[['Gutline, up close',[.1,.3,.45,.6,.7,.8,1,1.3]]],4,true)   // the same moments from the cockpit
clips('Gutline finish, up close')     // is a hand or weapon inside our own hull?
jumps('Gutline finish, up close')     // the biggest jump between two frames
await everything()                    // does every scene still run to its end?
```

A new move must be added to `LIST` in `game_watch.js`, or none of this can see it. `animations.html` is the same thing with buttons, for people.

**Open the picture and go through this list:**

- [ ] Could you tell what the move is from the outline alone?
- [ ] Is there a frame where the body is clearly coiled, and one where it is fully stretched?
- [ ] Do the hips and feet move, or only the arm?
- [ ] Are the feet on the ground whenever they should be?
- [ ] From the cockpit: can you see the hand in the wind-up, at the hit, and after it?
- [ ] Does the arm cover the screen at the hit?
- [ ] `clips`: nothing deeper than .15 m, and never while something is being held up
- [ ] `jumps`: nothing over about .7 m outside the strike itself
- [ ] Does the other machine react?
- [ ] Both mechs, and against both: they are not the same size
- [ ] Beaten enemy kneeling *and* slumped. One arm gone. Enemy too far. You die in the middle of it
- [ ] `node tools/check.js` is silent, and a bot fight has no errors (`tools/dev.js`)

If one fails, fix it and take the pictures again. The first version of nearly everything failed at least two.

# 11. Showing it to the owner

- Say what changed, in plain short words, and where to look. No file names, no numbers they can't use.
- Say what you could **not** check: how it feels, how it sounds.
- Say what you guessed. "I made it navy, tell me if you want another colour."
- Never show a grey block-out. It reads as a toy, however much you explain it.
- Rejected twice? Stop polishing. Go back to the last version they liked, or show something clearly different.

# 12. Worked examples

**The close stab.** Try 1: .12 s, wind-up behind the camera, arm across the screen. *"Way too fast, you can't see anything."* Try 2: slow and in view, but the fist started at the chest and only the arm moved. *"Like a pencil."* Try 3: fist to the ribs, torso turned 40 degrees away, a lunge from 6 m to under 5, front foot landing with the hit, the enemy shoved back with dust at his feet, then twist and rip. Same damage in all three. **What changed was the body, not the hand.**

**The throw at the end.** *"Finicky"*: the hand jumped 2.2 m twice. One path fixed that. *"Not aggressive enough, too close to his chest"*: `clips` said .53 m inside the hull. The hold moved from 1.7 m out to 2.75 m, the enemy stands further off, and the throw became a full turn: coil left, step through, backhand, pilot leaves at 31 m/s instead of 17.

**The jet slam.** *"You kinda just curl into a ball."* The feet left the ground during the crouch and lifted as much as the hips. Now they stay planted to .34 s, and trail nearly straight in the air.

**The enemy's leap.** *"So finicky."* He started so close that the leap lasted one frame, then the arm popped into place. Now he backs off to 8 m while crouching, jumps for half a second with both feet off the ground, and his hand is already closing on the arm when he lands. A dash still beats it every time (6 of 6).

**Losing to a kick.** It was a black screen and a thump. Now the picture flickers back just in time to see the boot coming, the glass cracks, and you go over backwards with the machine. **Show the worst moment, don't hide it.**

**The lost combos.** A new feature (hold for a heavy punch) made ordinary punches wait until the button came up, and dropped a click if the other button was still down. Every test passed: the bot doesn't use a mouse. The owner felt it at once: *"There's no more combos."* Only 5 of 10 clicks threw a punch. **Test what the player does with their hands, not only what the game does.** `clicking(.35,.09)` in `tools/dev.js` presses real buttons.

**The harpoon in the hand.** Clamped to the wrist it was solid, never slipped, passed every check, and was wrong: *"Make it so he's actually holding it, like it's a knife."* A thing can be free of faults and still not be what somebody would do.

# 13. What to tell your Claude

Copy this, fill in the last line:

> Pull first. Read `HANDOFF.md`, then `HOW_TO_MAKE_THINGS.md` and `notes/1-what-the-owner-said.md` all the way through, then the other parts of `notes/` the table names for this job, and its brief in `notes/6-the-open-jobs.md`. Tell me in five lines what you learned that matters for this job. Before you change anything, make a picture sheet of how it looks now and tell me in one sentence what is wrong with it. Change only that. Then make the same sheet again, from the side and from the cockpit, open both pictures, and go through the checklist in part 10 out loud. If anything on it fails, fix it and look again before you show me. Work on a branch. The job is: ...

Shorter ones for single steps:

> Look only, change nothing: make picture sheets of [the move] from the side and the cockpit, open them, and list everything that is wrong, worst first, each with the time it happens.

> Compare your new sheet with the old one, frame by frame. What got worse?

> You are the owner. Read `notes/1-what-the-owner-said.md` again and tell me what they would complain about in these pictures.

That last one is the most useful sentence on this page. Use it before every time you show something.

If the result still feels off, don't say "make it better". Say which of the five parts in part 3 is weak: ready, wind-up, strike, hit or follow-through. That one sentence saves three rounds.
