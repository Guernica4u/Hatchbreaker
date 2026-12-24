# 4. Models, paint and places

`MAKING_A_MECH.md` is the workshop manual for a whole mech body. This file is what makes any model look right in this game.

## The bar

The first mech and the light mech are the level of detail everything stands next to: about 250,000 triangles each, hundreds of separate plates, 4096-pixel paint. A prop doesn't need that many, but it must not look like it comes from another game.

**Test:** put it next to a mech in the arena and look from 3 m. If your eye goes to it because it is *simpler*, it isn't done.

## Five steps, in this order

1. **Outline.** Paint it all black in your head. Is it clear what it is? Is it right in height, width, weight? Compare with a real photo of the real thing. Fix this before anything else
2. **Big shapes.** Three to six main masses, flat-sided, angles that mean something
3. **Middle detail.** The step everyone skips, and why things look "basic": panels at slightly different heights (1 to 3 cm), recesses, frames round openings, ribs, a second layer behind the first
4. **Small detail.** Bolts at corners, vents, handles, hinges, hoses, cable clips, warning labels. In groups with quiet areas between them, not sprinkled evenly
5. **Wear.** Scratches where it is touched, dirt in corners, streaks running down, one repaired spot

## Shape rules

- **Flat and hard-edged.** Round only where a machine is really round: joints, pistons, barrels, pipes
- **Break the edges.** 1 to 3 cm on a mech plate, 1 cm on a prop. Nothing real is razor-sharp
- **Nothing floats.** Every part touches what holds it, and you can see how it is fixed
- **Everything that moves has a hinge, a rail or a piston**
- **Different on the two sides** in small things: a patch, a hose, a number. Perfectly mirrored looks fake
- **No:** spikes, fins sticking up, speakers, stripes everywhere, giant numbers, dice-dot bolts, glowing lines without a reason, anything like a face
- A limb is one solid piece from joint to joint with plates on it, never two blocks with a gap
- Mass sits over the hips. A chest that sticks far out in front reads as an egg

## Sizes to build to

| Thing | Metres |
|---|---|
| Person | 1.8 |
| Mech | 7.5 |
| Mech hand | 1.1 to 1.4 across. A shaft it holds: .15 to .2 thick |
| Railing | 1.05 |
| Door for people, for mechs | 2.1, 9 |
| Barrel | 1.1 high, .72 across |
| Tool cart | 1.5 x 1.3 x .75 |
| Shipping container | 6 x 2.6 x 2.4 |
| Harpoon | 2.0 |
| Walkway width | 1.8 |

## Building a prop in code

Three ways, all in use:

**A run of cross-sections** (`loft`, next to `GUT` in `game.src.html`). Best for weapons, tools, anything long:

```js
// each row: [position along it, half width, half height]. The outline is a list of corners from -1 to 1
const OCT=[[1,.42],[.42,1],[-.42,1],[-1,.42],[-1,-.42],[-.42,-1],[.42,-1],[1,-.42]];
put(loft([[-.53,.1,.1],[-.5,.15,.15],[-.17,.15,.15],[-.13,.11,.11]],OCT),'plate','#c9c9c1');   // a sleeve with bevelled ends
```

**Places in Blender by script** (`hangar_blend.py`). The first hangar was plain-coloured boxes made in the browser and was rejected: "way more realistic, like how the mechs are". What made the difference: the mechs' own paint recipe (`mech_look.py`), plates broken into small bolted pieces, and baked light with real soft shadows.

**Blender by script** (`mech_*.py`). For mechs only.

Materials: `wreckMat.steel`, `.plate` and `.rubber` take a colour per corner and have the scratched metal surface built in (`detail()`). Use them, and it matches the mechs by itself. Metal about .4 to .8, roughness .45 to .7. Nothing in this game is shiny chrome, nothing is matt plastic.

**Moving parts** go in their own group with the pivot at the hinge (see `FLUKE`: the hooks that spring open).

## How the harpoon got right, as an example

| Try | What it was | What they said |
|---|---|---|
| 1 | Cone, cylinder, three small cones in grey and red | "The model is pretty bad" |
| 2 | Forged head with a ridge down the middle and bright edges, pale plated body, pistons, hooks that open, a push handle | "I just don't like the handle" |
| 3 | Same, handle gone, cable eye and wound cable at the tail, clamped on top of the wrist | "Make it so he's actually holding it" |
| 4 | Same, shaft through the closed fist | what is in the game |

What made the head look forged: a cross-section with a ridge and a groove instead of a plain diamond, sections that get narrower unevenly, and a different brightness on the ground edge only.

## Colour and paint

**The rules, from the owner:** no vibrant colours. No mech gets a loud colour of its own. No orange on grey. Friend and enemy nearly the same.

- Tell mechs apart by **shape**, by the eye, and by small markings
- Good ground: grey-green, gunmetal, dark olive-brown, dusty stone, near-black. Saturation low: in a colour picker under about 25 %
- Two tones close together, the lighter one no more than twice as bright
- Markings: under 3 % of the surface, faded, scratched. One stencil number, one small warning label
- Under the desert sun everything gets lighter and more colourful than in the picker. **Choose it darker and greyer than you want it.** The rejected navy was `#22354a` in the file and looked bright blue in the hangar light
- Paint chips to *dark* primer first and to bright metal only at corners and edges
- Dirt gathers low: feet and shins dustiest, top of the hull rain-streaked

**To repaint without baking:** `tools/repaint.py`. It finds the old paints in the picture by hue and shade, keeps all light, dark, scratches and rust, and leaves bare metal alone. Half a minute.

```
git checkout 7bb38f5 -- mech.glb        # the bare one. The script refuses to paint twice
python tools/repaint.py                  # after changing PAINT
node build_game.js
```

Then look at it in **three** lights: arena sun, arena shadow side, hangar.

## Places

What turns a room into a place, using the hangar:

1. **What happens here?** List the jobs done in it. Each job brings its own things: repair → crane, carts, parts, welding. Fuel → tank, hose, spill tray. Command → window, desks, screens
2. **Layers from front to back:** something close and dark at the edge of the picture, the subject in the middle, work going on behind, structure behind that, a lit window or door far back
3. **Up as well as along:** roof beams, a crane, cables, high windows. Eyes go up in a big room
4. **The floor counts for a third of the picture:** slabs, oil, tyre marks, painted lanes, hoses, drains
5. **Traces of people:** a jacket on a rail, a mug, a half-open drawer, chalk marks, a ladder left standing
6. **Five things that move,** at different speeds, none of them loud
7. **Light:** brightest on the subject, never white-hot on the floor. A cool edge light from behind, warm lamps far away, nothing plain black. Three brightness steps: subject 1, work .4, background .15

People: see the poses in part 3. **Each one needs a job, a tool or a thing under the hands, and a reason to be in that spot.**

Not wanted: random crates in the dark, neon, empty floor, everything lit the same, people standing around.

**Speed.** Now: about 225 to 290 draw calls in the hangar, 224 and 620,000 triangles in the arena with two first mechs. Keep a new place under 300 calls. One mesh per material, repeated things as `InstancedMesh`, at most two lamps that throw shadows, pictures no bigger than 2048.

**Maps to come** (owner's wish, not started): a stormy war zone. Rain, mud, ships overhead, distant guns, mountains as the border where the containers are now. No sand dust there: `MAP.sand` must be false.

## Size of the page

It is 35 MB, about 17.5 MB to download. Two mechs are nearly all of it: about 5 MB of shape and 7 MB of pictures each. A third mech adds 14 MB, so ask before adding one. `tools/reports/size.md` lists what shrinking costs in looks.
