# Jobs you can take

Big, repetitive jobs where a computer can tell if the result is right. None of them change how the game looks, feels or sounds, so nobody has to play it and judge.

You can give this whole file to your own Claude and say: **"Read TASKS_FOR_FRIEND.md and do job 1."**

## Rules for all of them

- Read `CLAUDE.md` and `FOR_CONTRIBUTORS.md` first. They explain how to build and test.
- Work on your own branch, one per job, and open a pull request. Don't push to `main`.
- **Only add new files, inside `tools/`** (plus your line in `HANDOFF.md`). Don't change `game.src.html`, `game_mech.js`, `game_hud.js`, `game_light.js`, any `mech_*` file, or any `.html` file at the top level. Those change every day, and two people editing them would clash.
- Found a bug? Don't fix it. Write down how to make it happen, and put it in the report.
- Don't change any number that decides how the game plays (damage, speed, odds, stun lengths). Only measure.
- A job is done when its "Done when" line is true. No opinions needed.

**Before you start:** pull, so you have the version with the light mech, heavy punches and the new finishers. Write your name and the job in `HANDOFF.md` under "Who is on what", so nobody does it twice.

## 1. A test that checks the whole game by itself

Today every check is typed by hand into the browser console, using the helpers in `tools/dev.js`. Turn that into one command.

- `node tools/test.js` opens the built game in a hidden browser, runs every check, and prints a pass or fail line for each.
- Checks to start with: no errors while loading; no errors in 5 rounds with the bot; every punch in `MOVES` hits an enemy standing in reach; no foot ends up below the ground; a new round puts back both arms and the hatch; winning and losing both end where they should.
- A small helper package for the hidden browser is fine if it stays inside `tools/` and the game itself still needs nothing installed.

**Done when:** it passes on the current game, and fails when you break something on purpose. Show both runs in the pull request.

## 2. Hundreds of bot fights, written down as a table

- Run 100 rounds of each pairing: first against first, first against light, light against first, light against light. The pairing is set in the address: `game.html#me=light&foe=first`.
- For each: how many rounds were won, the average length, armour left, and how often an arm was torn off.
- Also run `armOdds` and `snatchOdds` at 3, 5, 7 and 9 clicks a second, 50 tries each.

**Done when:** `tools/reports/balance.md` has the tables and the one command that makes them again.

## 3. Find every place where metal goes through metal

- Step through every punch, both abilities, every finisher and both kinds of fall, frame by frame.
- Measure how deep the arms, hands and feet go into the other mech or the ground. `inHull` and `grabTry` in `tools/dev.js` already do this for one move.

**Done when:** `tools/reports/clipping.md` lists every case deeper than 10 cm, worst first, with the move, the moment, the body part and the depth.

## 4. Does it run everywhere?

- Browsers: Chrome, Edge, Firefox. Window sizes: 1280x720, 1600x900, 1920x1080, 2560x1440 and one very wide one.
- For each: does it load, how long does that take, are there errors, how many frames a second during a fight, and does any text run off the screen or over other text.

**Done when:** `tools/reports/browsers.md` has the full table, with a screenshot of anything broken.

## 5. Where do the 34 MB go?

The page is large and slow to open. Find out why, but don't shrink anything yet.

- List what every part weighs: each model's shapes, each picture, code, pilot.
- For each way to make it smaller, try it on a copy and measure two things: how much it saves, and how different a screenshot looks, in percent of changed pixels.

**Done when:** `tools/reports/size.md` lists the options, biggest saving first, with both numbers.

## 6. A map of the code

The main file is about 1,000 very long lines, so finding anything takes ages.

- Write a script that lists every function and every block of settings in `game.src.html`, `game_mech.js`, `game_hud.js`, `game_fx.js` and `game_sound.js`: the name, the line, and one plain sentence on what it does.

**Done when:** `node tools/map.js` writes `tools/reports/code-map.md`, and nothing in it is missing or points to the wrong line.

## Best order

1, 2, 3, then the rest in any order. Job 1 helps the most, because everyone can use it after every change.
