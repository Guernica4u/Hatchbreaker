# Does it run everywhere?

Made by `node tools/browsers.js` (build the game first).

Computer: Intel(R) Core(TM) i7-14700F, 32 GB memory, Windows_NT 10.0.26300. Browsers: Chrome 159.0.8154.113, Firefox 162.0.2. **Not tested, not on this computer: Edge.**

| Browser | Window | Loads | Time to title page | Errors | Frames a second in a fight | Slowest 5% of frames | Text off screen or overlapping |
|---|---|---|---|---|---|---|---|
| Chrome | 1280 x 720 | yes | 3.8 s | none | 357 | 303 | none |
| Chrome | 1600 x 900 | yes | 1.6 s | none | 349 | 278 | none |
| Chrome | 1920 x 1080 | yes | 1.6 s | none | 323 | 263 | none |
| Chrome | 2560 x 1440 | yes | 1.5 s | none | 166 | 135 | none |
| Chrome | 3440 x 1440 | yes | 2.7 s | none | 200 | 143 | none |
| Firefox | 1280 x 720 | yes | 9.1 s | none | 112 | 77 | none |
| Firefox | 1600 x 900 | yes | 10.4 s | none | 96 | 71 | none |
| Firefox | 1920 x 1080 | yes | 10.2 s | none | 77 | 59 | none |
| Firefox | 2560 x 1440 | yes | 9.7 s | none | 72 | 42 | none |
| Firefox | 3440 x 1440 | yes | 5.4 s | none | 28 | 20 | none |

- **Time to title page** is from this computer's own disk. The first size of each browser starts with an empty profile, so it can be slower. Over the internet the download comes on top.
- **Frames a second** is what the computer could draw in 4 seconds of fighting, first mech against first, measured one browser at a time. A real screen never shows more than its own rate, often 60. "Slowest 5%" is the rate during the slowest frames, which is what stutter feels like. The numbers swing: two runs on the same computer, with other programs open, differed by up to 60%, so read them as rough. Every frame waits until the graphics card is done with it, so these are careful numbers. The browsers were hidden. Hidden Firefox draws the cockpit display without the graphics card unless told otherwise, so a setting switches that on; a normal Firefox window was not measured.
- **Text** was checked for both mechs on the title page, both choices, start-up, a fight, badly damaged, overheated, both arm grabs, the hatch prompt, won, pause and lost. Something counts when it lasts longer than a quarter of a second. Text drawn into small pictures first is not seen by this check.

## Looks different, but works

**The lettering is not equally wide in every browser.** Same words, same size:

| Browser | Cockpit display, "HULL DAMAGE" | Mech name in the hangar | Picture |
|---|---|---|---|
| Chrome | 550 | 238 | [display](browsers/chrome-1920x1080-first-badly-damaged.jpg) |
| Firefox | 437 | 278 | [display](browsers/firefox-1920x1080-first-badly-damaged.jpg) |

(Width in dots for letters 100 dots high.) Nothing runs over its edge because of it. Cause: the font Bahnschrift has a narrow form, and the browsers answer differently when a page asks for it.

**The text in the hangar does not grow with the window.** The cockpit display does. Smallest hangar text, as a share of the window height:

| Window | Letters | Share of the height |
|---|---|---|
| 1280 x 720 | 15 dots | 2.1% |
| 1600 x 900 | 17 dots | 1.9% |
| 1920 x 1080 | 17 dots | 1.6% |
| 2560 x 1440 | 17 dots | 1.2% |
| 3440 x 1440 | 17 dots | 1.2% |

At 3440 x 1440 it looks small: [picture](browsers/chrome-3440x1440-first-choose-your-mech.jpg).

## Errors

None.

## Text problems

None.
