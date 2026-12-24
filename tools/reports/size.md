# Where do the 34 MB go?

Made by `node tools/size.js` (build the game first). Nothing in the game was changed: every way below was tried on a copy that really loads and plays.

**Two sizes matter.** The file is 34.0 MB. GitHub compresses pages while sending them, so somebody who plays the web version downloads about 17.5 MB.

## What everything weighs

| Part | MB in the page |
|---|---|
| First mech: positions | 4.88 |
| Light mech: positions | 4.46 |
| First mech: picture `mech_body_color` | 2.02 |
| First mech: picture `mech_body_orm` | 1.90 |
| Light mech: picture `mech_light_body_orm` | 1.79 |
| Light mech: picture `mech_light_body_color` | 1.77 |
| First mech: triangles | 1.66 |
| First mech: normals | 1.63 |
| First mech: picture coordinates | 1.63 |
| First mech: picture `mech_arms_color` | 1.56 |
| Light mech: normals | 1.49 |
| Light mech: picture coordinates | 1.49 |
| First mech: picture `mech_arms_orm` | 1.45 |
| Light mech: triangles | 1.39 |
| Light mech: picture `mech_light_arms_orm` | 1.33 |
| Light mech: picture `mech_light_arms_color` | 1.33 |
| Three.js | 0.69 |
| The game's own code, page and loader | 0.51 |
| Pilot: positions | 0.22 |
| Pilot: picture `pilot_color` | 0.21 |
| Pilot: triangles | 0.17 |
| Pilot: normals | 0.11 |
| Pilot: picture coordinates | 0.11 |
| Everything else | 0.12 |

The models are stored as text (base64), which makes them a third bigger than they are. That is 8.2 MB of the page.

## Ways to make it smaller, biggest saving first

| Way | File, MB | Saves in the file, MB | Saves in the download, MB | Visibly changed pixels, % | Worst scene, % | Changed at all, % | Picture |
|---|---|---|---|---|---|---|---|
| Together: better order, 7-bit text, all pictures half size | 12.6 | 21.4 | 7.1 | 1.26 | 2.52 (hatch open) | 38.26 | [close-up](size/small.jpg) |
| Separate files, better order | 16.3 | 17.8 | 2.1 | 0 | 0 | under 0.01 |  |
| Models as separate compressed files next to the page | 17.5 | 16.5 | 0.8 | 0 | 0 | 0 |  |
| Together: better order, 7-bit text, pictures at quality 80 | 17.8 | 16.3 | 2.6 | 0.11 | 0.24 (very close, first) | 34.38 | [close-up](size/safe80.jpg) |
| Together: better order, 7-bit text | 18.8 | 15.2 | 1.7 | 0 | 0 | 0 |  |
| Better order, positions rounded to 5 mm | 19.9 | 14.2 | 3.1 | 3.31 | 8.40 (very close, light) | 27.22 | [close-up](size/mm5.jpg) |
| Better order, positions rounded to 2 mm | 20.0 | 14.1 | 3.0 | 1.52 | 3.98 (very close, light) | 20.81 | [close-up](size/mm2.jpg) |
| Better order, positions rounded to 0.1 mm | 20.3 | 13.8 | 2.8 | 0.07 | 0.11 (very close, light) | 3.89 | [close-up](size/mm01.jpg) |
| Compress them, and store them as 7-bit text instead of base64 | 20.3 | 13.8 | 0.4 | 0 | 0 | 0 |  |
| Compress them, with their numbers put in a better order first | 21.3 | 12.8 | 2.0 | 0 | 0 | under 0.01 |  |
| Compress the models inside the page | 23.0 | 11.1 | 0.8 | 0 | 0 | 0 |  |
| All mech pictures quarter size | 23.1 | 10.9 | 8.2 | 6.01 | 10.69 (very close, first) | 39.37 | [close-up](size/quarter.jpg) |
| All mech pictures half size (colour 2048, the others 1024) | 27.0 | 7.1 | 5.3 | 1.26 | 2.52 (hatch open) | 38.26 | [close-up](size/half.jpg) |
| Pictures at quality 60, same size | 29.8 | 4.2 | 3.2 | 0.29 | 0.59 (hatch open) | 36.64 | [close-up](size/q60.jpg) |
| Only the roughness and metal pictures half size (1024) | 30.2 | 3.9 | 2.9 | 0.95 | 1.81 (hatch open) | 36.60 | [close-up](size/orm.jpg) |
| Pictures at quality 80, same size | 32.9 | 1.2 | 0.9 | 0.11 | 0.24 (very close, first) | 34.38 | [close-up](size/q80.jpg) |

- Compare the close-ups with [how it looks now](size/today.jpg).
- **Changed pixels**: 9 scenes at 1920 x 1080 (hangar, fight, close and very close to both mechs, open hatch), the same moment every time. "Visibly" means more than 12 of 255 steps in red, green or blue. Two pictures of today's page differ by 0% visibly and 0% at all, so what the table shows comes from the change.
- **7-bit text** uses the characters of the page better than base64, but the result is not readable text any more. It helps the file and not the download.
- **Separate files** no longer open by double-clicking `game.html`: a browser refuses to read files next to a page from the disk. It only suits the web version.
- The pictures were compressed a second time here. Made again from Blender they would look slightly better at the same size.
- All of these need a few more lines in `parse()` in `game.src.html`, except the ones that only change pictures. `tools/size.js` has working code for them.

## Why it opens slowly

Not because of its size, once it is downloaded. Time until the title page, opened from this computer, best of two:

| | Chrome | Firefox |
|---|---|---|
| As it is now | 2.4 s | 8.7 s |
| All mech pictures half size (colour 2048, the others 1024) | 2.0 s | 7.7 s |
| Together: better order, 7-bit text | 2.9 s | 9.2 s |

Where the time goes until the hangar is on the screen, today's page opened for the first time:

| Step | Chrome | Firefox |
|---|---|---|
| page received | 0.00 s | 0.00 s |
| code, map and effects | 0.72 s | 0.59 s |
| painting the scratch and chip texture | 0.16 s | 0.14 s |
| rest of the code | 0.00 s | 0.00 s |
| unpacking the models and their pictures | 0.60 s | 1.05 s |
| hangar | 0.04 s | 0.02 s |
| arena machines: the rest | 0.13 s | 0.10 s |
| small picture of the mech for the display | 0.07 s | 0.41 s |
| preparing effects and materials on the graphics card | 1.40 s | 2.03 s |
| first picture of the hangar | 2.94 s | 4.56 s |
| **Together** | 6.1 s | 8.9 s |

The last two steps are the slow part, and they happen on the graphics card: most likely the browser preparing every material and loading the mech pictures before it can draw. Packing the models does not help there; smaller pictures help a little. Firefox was measured hidden. Over the internet the download comes on top, and there a smaller page helps directly: at 50 Mbit a second 17.5 MB take about 3 s.
