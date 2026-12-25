# 5. Effects, sound, screen and words

## The recipe for a hit

In this order, all in the same frame unless a time is given:

1. **.1 to .2 s before:** a swing (`snd.swing`), a step, dust at the back foot
2. **Contact:** `fx.impact` at the exact point, facing out of the armour
3. `v.dent`, `v.hitBy`, `v.push`: the body gives
4. `fx.chunks`, `fx.sparks`: bits fly the way the force went
5. `snd.hit` with the right kind and strength
6. `freeze`: the world stops for a blink
7. `shake`, `kick`, `view.fovv`: you feel it too
8. **.1 to .5 s after:** debris on the ground, oil dripping, smoke, a groan of metal

A small hit uses 2, 3, 5 and a little of 7. A finisher uses all of it, two or three times. **Everything big all the time means nothing is big.**

## Effects (`game_fx.js`)

`p` is a point, `dir` a direction, `k` the strength (.3 small, 1 normal, 2 huge).

| Call | What you see |
|---|---|
| `fx.impact(p,normal,k,kind,dir)` | the whole package for a blow: flash, ring, sparks, dust. `kind`: `'body'`, `'head'`, `'arm'`, `'block'` |
| `fx.sparks(p,dir,k,spread)` | a spray of glowing sparks. Spread .6 narrow, 1.2 wide |
| `fx.chunks(p,dir,k,colour)` | torn plates, bolts, flakes. Without a colour they have the mech's paint |
| `fx.burst(p,k)` | an explosion of light and sparks. Once per finisher |
| `fx.flash(p,k)`, `fx.ring(p,normal,k)` | only the flash, only the shock ring |
| `fx.dust(p,k)` | dust ring on the ground: a step .4, a landing 2 |
| `fx.slam(p,k)`, `fx.downwash(p)`, `fx.boom(p)`, `fx.haze(p)` | big landing, blown sand, blast wave, hanging dust |
| `fx.puff(p,dir,k,colour)` | a puff: steam `'#c9c6bd'`, jet `'#cfd8dd'`, sand `'#a8977c'` |
| `fx.smoke(name,()=>point,rate)` | keeps smoking until `fx.smoke(name,null)` |
| `fx.oil(p,dir,k)`, `fx.blood(p,dir,k)` | spray that stains the ground |
| `fx.scar(mesh,p,normal,k)`, `fx.clearScars()` | scratches that stay |

- Sparks follow the metal: along the blade, away from the tear. Never a plain ball of sparks
- Smoke must not fill the view. Two smoke trails at most
- Landing dust only where the ground is sand (`MAP.sand`)
- Things that shine: `emissive` up for a moment and fading. No light that is on for no reason

## Sound (`game_sound.js`, all made in code)

`k` strength, `pan` -1 left to 1 right (`pan(foe.pos)` works it out).

| Call | When |
|---|---|
| `snd.swing(k,pan)` | anything heavy moving through air. .6 small, 2 a huge strike. Always before the hit |
| `snd.hit(k,kind,pan)` | contact. 1 normal, 1.6 heavy, 2.4 the biggest |
| `snd.step(k,pan)`, `snd.touchdown(pan)` | a foot, a whole mech landing |
| `snd.servo(k,pan)` | motors: every wind-up starts with one |
| `snd.grab(k)` | a metal hand closing |
| `snd.tear(seconds)` then `snd.rip()` | metal giving, then letting go. Always as a pair |
| `snd.debris(k)`, `snd.snap(pan)`, `snd.spark(k)` | bits, a part breaking, electrics |
| `snd.vent(k)` | steam: overheating, a big release |
| `snd.telegraph(pan)` | the warning before an enemy's attack. Never leave it out |
| `snd.stagger(pan)`, `snd.fall()`, `snd.down()` | reeling, toppling, losing power |
| `snd.gasp()`, `snd.struggle()`, `snd.scream(s)`, `snd.squish()`, `snd.drop()` | the pilot. In that order in a finisher |
| `snd.parry(pan)`, `snd.warn()`, `snd.incoming(s,pan)`, `snd.win()`, `snd.click()` | timed block, alarm, something falling at you, won, button |

- A build-up needs an end: a sound that rises must stop with a bang, at the very moment the thing happens
- Silence works. Half a second of almost nothing before the biggest hit
- Voices are rough, no vibrato (that sounds like singing)
- **You can't hear it, and neither can your Claude.** Check loudness and length in numbers, then write "please listen to ..." for the owner

## The view

| Tool | Use |
|---|---|
| `shake(k)` | trembling, dies away by itself. Adds up to 1.25 at most |
| `kick([pitch,yaw,roll],[side,up,ahead])` | one jolt that springs back. Minus pitch throws the view up. 5 a tap, 15 a hit, 30 a finisher |
| `view.fovv+=60` | widens for a moment: speed, release. Minus: squeezed |
| `view.trauma=Math.max(view.trauma,.2)` | keeps trembling while something strains |
| `freeze(s)` | see the numbers in the main file |
| `hud.hurt(k,side)`, `hud.glitch(k)` | cracks and static. Only when **you** are hit |
| `hud.splat(k)`, `hud.gore(k,burst)` | blood on the glass |

## The display (`game_hud.js`)

- Each mech has its own colours and shapes, but **things stay in the same places**: enemy on top, heat and abilities bottom left, armour and your mech's figure bottom right
- The figure bottom right is the owner's favourite. It is a real picture of the model, so it is always right
- Flat graphics. No drawn bolts, no metal frames, no rust
- Nothing looks broken unless it is
- Heat is a row of blocks. Two round gauges were rejected

**No messages in a fight any more** (owner, 2026-12-24: "remove that entirely"). Show it, sound it, or let it go. The rules below are for the few words that stay, such as key hints.

**Words.** Short machine readouts about your own mech. The style: `Left arm disabled` · `Left arm grappled` · `Hull damage critical` · `Overheated` · `Guard broken` · `Grapple offline` · `Both arms lost`. At most three words, no full stop, no "you", no advice, no names of moves shouted at the player, nothing about what the enemy wants. Key hints are a key and a verb: `E  Grab the pilot`.

## Menus and other screens

- One big thing to look at, one line of text, one button in colour. Everything else quiet
- Real pictures from the game beat drawings. A line drawing of a mech was part of the rejected loading screen
- Letters: Bahnschrift, condensed and bold for big ones. Normal capitals
- No striped progress bars, no glowing blue backgrounds, no giant percentages: all of that was "hideous"
