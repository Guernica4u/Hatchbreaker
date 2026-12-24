# 2. Animation and poses, with every number

`HOW_TO_MAKE_THINGS.md` part 3 says what makes a move good. This file has the exact numbers to build one.

## Which way is which

Three frames of reference are in use. Mixing them up is the most common reason a hand goes the wrong way.

| Frame | x | y | z | Used by |
|---|---|---|---|---|
| **World** | - | up | - | `me.pos`, `mech.w('wristR')`, everything `reach` takes as a point |
| **Mech** (poses) | the mech's own **left** is + | up | ahead | `reach`'s `pole`, `palm` and `aim`; anything inside `torso.localToWorld(...)` |
| **Your own frame** in a job | **right** is + | up from the ground | ahead | the little `at(x,y,z)` helper in the example in part 3. Easiest to think in |

So "right" is minus x in the mech frame and plus x in `at()`. `V3(0,0,1)` in the mech frame is straight ahead. Blender is different again: z up, the mech faces -y.

## The two bodies, measured

Standing in guard, in metres: right, up, ahead of the mech's middle.

| | First mech (FM-07) | Light mech (LM-02) |
|---|---|---|
| Top of the hull | 7.5 | 7.4 |
| Your eye | 6.8 high, 0 ahead | 6.5 high, .25 ahead |
| Right shoulder | 1.2, 6.2, -.3 | 1.7, 5.7, -.4 |
| Right fist in guard | 1.7, 5.4, 2.1 | 1.35, 5.0, 2.2 |
| Upper arm, forearm | 1.35, 1.36 | 1.25, 1.26 |
| Shoulder to knuckles, stretched | about 3.4 | about 3.2 |
| A hand | 1.1 x 1.1 x 1.1 | 1.4 x 1.15 x 1.2 |
| Hips, from the ground | 4.0 | 4.0 |
| Hull, half width | .95 | 1.0 |
| Hull, front edge ahead of the torso | 1.05 | 1.4 |
| Middle of the hatch, standing | 6.25 high, 1.1 ahead | 5.5 high, 1.55 ahead |
| Hatch when beaten: kneeling, slumped | 4.1, 4.75 | 3.5, 4.4 |
| Closest the two may stand (`NEAR`) | 3.95 | 3.65 |

What follows from it:
- **A hand nearer than 1.6 m ahead of a light mech's middle is inside its own nose.** Hold things at 2.4 or more.
- A fist drawn back beside the hull must be 2 m out to the side.
- The enemy's hatch can be anywhere from 3.5 to 6.25 m high. Never write a fixed height: ask `hatchOf(v)`, `gutOf(v)` or `v.J.torso.localToWorld(...)` every frame.
- The light mech has one more leg joint (`hock`), wider hips and longer feet. Look at every new pose on both.

## A pose, channel by channel

```js
{pel:[0,-.36,0], prot:[0,0,-6], tor:[2,0,-6], L:[1.34,-.95,1.35,0], R:[1.36,-.85,1.15,0], Lp:[.75,-1,-.35], Rp:[.75,-1,-.35],
 Lw:[0,0,0], Rw:[0,0,0], fL:[.98,.72,0,10,0], fR:[-1.02,-.72,0,-30,0], ram:[0]}     // the first mech's guard
```

| Channel | What the numbers are | Useful range |
|---|---|---|
| `pel` | hips moved: to its left, up, ahead. Metres | up: 0 tall, -.4 guard, -1 deep, -1.5 loading a jump, -2.1 kneeling. Ahead: -.5 coiled to +1.5 in a lunge |
| `prot` | hips turned: lean forward, tip sideways, turn. Degrees | lean -5 to 15 (24 landing). **Turn: plus brings the right side forward** |
| `tor` | upper body on top of that, same three | lean -15 (arched) to 30. Turn -45 (coiled for a right) to +50 (thrown) |
| `L`, `R` | the fist: out to its own side, up, ahead, and what it is measured from | from the shoulder line. Out .2 to 2.3, up -2.4 (hanging) to 2.3 (overhead), ahead -1.75 (behind) to 3.9 (full stretch) |
| 4th number of `L`, `R` | 0 turns with the torso. 1 follows where you aim. 2 stays with the ground | guard 0, a landing punch 1, a slam 2 |
| `Lp`, `Rp` | which way the elbow points: out, up, ahead | elbow down and out `[.75,-1,-.35]`. Elbow high for a hook `[1,.1,-.3]` |
| `Lw`, `Rw` | wrist turn. Third number rolls the fist | -40 to 60 at the moment of a punch |
| `fL`, `fR` | foot: sideways (left +, right -), ahead, lift, toes outward, toe down. Metres, degrees | sideways about 1. Toe down: 0 flat, 35 pushing off, 60 trailing in the air, 105 kneeling |
| `ram` | the piston on the first mech's left arm | 0 in, 1 out |

- `L` is in the mech's own left, `R` in its own right: both use **plus for outward**. A mirrored pose swaps the letters and flips the turns (`mirror()`).
- A pose only needs the channels that change: `{...G, tor:[4,0,-30]}`.
- **Make a new object every frame.** Changing the numbers inside a shared pose adds up frame after frame. That was the "wobbling" bug.
- The hands of a pose are overruled by `reach()` while its weight is above 0.

### Poses that exist

`GUARD`, `BLOCK`, `K.STUN` (dazed), `KNEEL`, `SLUMP` (beaten), `FALLING`, `K.CHARGE(side, guard)` (fist drawn back), `crouch(side,u)` and `leaping(side,u)` (the enemy's jump, u from 0 to 1), `WHIP` (arms swinging past), and in `game_light.js` `REST`, `FIGHT`. The feet of a good strong stance: left 1.05 out and 1.25 ahead, right 1.15 out and 1.05 behind, turned out 28.

### `ease`: how fast a pose is reached

| `ease` | Time to get most of the way | For |
|---|---|---|
| 3 to 4 | .6 s | sinking into a daze, a wreck sagging |
| 6 to 8 | .3 s | back to guard |
| 11 to 14 | .18 s | wind-ups, normal moves |
| 18 to 24 | .1 s | quick answers to a hit |
| 28 to 34 | .06 s | the strike itself |

It moves fast first and slow at the end. For a strike that must speed up all the way, let the *numbers* speed up (`u**2`) and set `ease` high so the body keeps up.

## The punches we have

From the start of the punch, in seconds. "Next" is when the following punch may begin, "over" when the guard is back.

| First mech | Arm | Hits | Next | Over | Power |
|---|---|---|---|---|---|
| Ram straight | L | .53 | .80 | 1.50 | .8 |
| Ram hook | L | .57 | .86 | 1.55 | .9 |
| Ram uppercut | L | .61 | .92 | 1.65 | 1.0 |
| Right cross | R | .50 | .80 | 1.50 | .8 |
| Right hook | R | .57 | .88 | 1.60 | .9 |
| Bladed backhand | R | .59 | .92 | 1.65 | .95 |
| Overhead hammer | R | .67 | 1.00 | 1.80 | 1.1 |
| Two-handed smash | both | .97 | 1.75 | 2.50 | 2.2 |

| Light mech | Arm | Hits | Next | Over | Power |
|---|---|---|---|---|---|
| Jab | L | .21 | .31 | .75 | .32 |
| Cross | R | .31 | .46 | 1.02 | .41 |
| Body shot | L | .32 | .48 | 1.04 | .40 |
| Liver hook | R | .36 | .52 | 1.09 | .42 |
| Backfist | R | .38 | .55 | 1.16 | .45 |
| Uppercut | L | .39 | .57 | 1.20 | .50 |
| Overhand | R | .39 | .57 | 1.16 | .50 |
| Rising hook | L | .40 | .55 | 1.16 | .47 |
| Twin ram | both | .50 | 1.00 | 1.55 | 1.0 |
| Heavy | either | .25 after a .55 hold | 1.05 | 1.35 | 1.0 |

A heavy mech to come: hits at .7 to 1.0, power 1.2 to 2, three or four punches per arm.

**Readable speed.** Nothing should go from start to hit in under .2 s. Under .3 s only for small jabs. The first close Gutline took .12 s and nobody could see it. A big move is .5 to .8 s, of which only the last .12 to .16 is the strike.

## The beats of the big moves

Times in seconds, as a model for new ones.

| Move | Load | Go | Hit | After |
|---|---|---|---|---|
| Close Gutline | 0 draws it from the hip, .42 coiled by the ribs | .52, in .14 s from 5.9 m to 4.75 m | .66, frozen .12, shoves him for .32 | twist .24 to .46, torn out .56, over 1.12 after the hit |
| Gutline finish | as above | as above | heaves .26 and .8, sticks 1.12, pops 1.42 | lifted by .42, held to .86, coils to 1.12, throws 1.2 to 1.42, over 2.15 after the pop |
| Jet slam | 0 to .26 down 1.55 m, arms swung back | leaves the ground .34 | top 4.25 m at .76, lands 1.15 | held to 1.45, up by 2.2 |
| Enemy's leap | .72 crouching and backing off to 8.2 m | .52 s in the air | lands 4.35 m away, hand already there | arm battle |
| Hatch rip | hands on by .3 | eleven heaves between .42 and 2.6 | goes at 2.72 | hands carry on .3 s, over 3.5 |
| Kick | foot up .12 to .5 | .54 | .66, frozen .14 | foot down again 1.1 to 1.6 |
| Toss and punch | dips .22 | lets go .42, up for 1.12 s, fist drawn back at .72 | 1.55 | over 2.9 |

## Curves

- `smooth(a,b,t)`: 0 before `a`, 1 after `b`, soft at both ends. For coils, fades, coming back
- `clampN((t-a)/(b-a),0,1)**2`: speeds up all the way. For strikes. `**1.5` milder, `**2.4` harder
- `1-(1-x)**2.4`: fast at first, slowing down. For something thrown up, or pulled free
- `Math.sin(Math.PI*x)`: up and down again. For arcs, foot lifts, jumps
- `Math.sin(t*41)*.03`: trembling under strain. Fast (30 to 45) and tiny (.02 to .05 m)
- `glide([[time,x,y,z],...],t)`: one smooth path through points, never stopping at one. **Use this for a hand with more than two stations**

## Small things that make it alive

- Breathing and a slight sway are there already. Don't freeze a pose completely, not even in a hold
- Effort trembles. Rest does not
- Two limbs never move in step. Give each its own speed (13, 17, 21) and its own offset
- The head or eye looks at what matters a moment before the body moves
- Something loose answers late: the torn arm, a cable, the pilot's legs
- After a heavy landing: dust, a step to catch the balance, then up
