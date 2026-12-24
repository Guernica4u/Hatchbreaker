# Map of the code

Made by `node tools/map.js`. Run it again after a change, because the lines move. The sentences are in `tools/map_notes.txt`.

- `a > b` means: b is inside a. `(2)` means: the second one with the same name.
- **function**: does something. **runs once**: a function that runs a single time to make something. **settings**: fixed values at the top of a file. **class**: a kind of thing with its own functions.
- Many lines are very long. Go to the line, then search for the name.
- Not listed: settings inside a function, and the small programs for the graphics card, which stand in the code as text.

## game.src.html

The game: page, map, controls, hits, enemy, finishers, rounds. 389 entries. 228 small functions without a name are not listed; look at the entry above them.

| Line | Name | What | What it does |
|---:|---|---|---|
| 33 | `LOAD` | runs once | **no sentence yet** |
| 33 | `LOAD > $` | function | **no sentence yet** |
| 34 | `LOAD > put` | function | **no sentence yet** |
| 36 | `LOAD > arrived` | function | **no sentence yet** |
| 37 | `LOAD > tick` | function | **no sentence yet** |
| 38 | `LOAD > rest` | function | **no sentence yet** |
| 38 | `LOAD > rest > f` | function | **no sentence yet** |
| 40 | `LOAD > step` | function | **no sentence yet** |
| 41 | `LOAD > show` | function | **no sentence yet** |
| 42 | `LOAD > done` | function | **no sentence yet** |
| 42 | `LOAD > fail` | function | **no sentence yet** |
| 53 | `$` | function | Finds a part of the page by its name. |
| 53 | `UP` | settings | The direction straight up. |
| 53 | `rnd` | function | Random number. |
| 53 | `smooth` | function | Smooth step from 0 to 1 between two values. |
| 55 | `ASK` | settings | Choices given in the address of the page, for testing. |
| 55 | `HAS2` | settings | Whether the light mech's model is in the page. |
| 55 | `PICK` | settings | Which mech you and your opponent get. |
| 55 | `LIT` | settings | Whether you are the light mech. |
| 55 | `FLIT` | settings | Whether your opponent is the light mech. |
| 56 | `stub` | function | Stands in for a missing part, such as the sound, so the game still runs. |
| 56 | `stub > get` | function | Answers every request of the stand-in with something that does nothing. |
| 59 | `newHud` | function | Makes the cockpit display for your mech. |
| 64 | `SUN` | settings | Direction of the sun. |
| 66 | `sr` | function | Random numbers that are the same every time, so the map always looks alike. |
| 67 | `canvasTex` | function | Paints a picture and makes it usable on models. |
| 68 | `speck` | function | Scatters specks over a picture, without a seam. |
| 69 | `height` | function | Height of the ground at a place. |
| 70 | `draw` | function | Paints a ground picture in given colours. |
| 76 | `grime` | function | Paints a dirty, rusty metal picture. |
| 80 | `box` | function | Builds the shape of a shipping container. |
| 80 | `box > UVGenerator.generateTopUV` | function | Lays the picture on the container's flat sides. |
| 80 | `box > UVGenerator.generateSideWallUV` | function | Lays the picture on the container's ribbed sides. |
| 82 | `crate` | function | Puts one container on the map. |
| 83 | `ring` | function | Places things in a ring around the arena. |
| 88 | `im` | function | Places many copies of one shape cheaply. |
| 92 | `rock` | function | Builds one rock. |
| 99 | `view` | settings | Your view: direction, shaking, zoom. |
| 99 | `inp` | settings | Which way you are walking. |
| 100 | `myGuard` | settings | Your guard pose, seen from the cockpit. |
| 100 | `myBlock` | settings | Your block pose, seen from the cockpit. |
| 100 | `OFF` | settings | Pose of your mech while it is switched off. |
| 101 | `GUARD0` | settings | Copy of the first mech's guard, to go back to. |
| 101 | `OFF0` | settings | Copy of the first mech's switched-off pose, to go back to. |
| 101 | `HEAD` | settings | Height of your eye on the hull. |
| 101 | `NEAR` | settings | How close the two mechs can get, in metres. |
| 101 | `SEAT` | settings | Where the pilot sits. |
| 101 | `MOUNT` | settings | Where your shoulder mounts are. |
| 103 | `suitUp` | function | Sets everything that depends on which mech you sit in. |
| 105 | `st` | settings | Your state: health, heat, hits in a row. |
| 105 | `ai` | settings | The enemy's state: health, what it is doing, for how long. |
| 106 | `right` | function | Direction to your right. |
| 106 | `pan` | function | How far left or right a sound comes from. |
| 107 | `shake` | function | Shakes the view. |
| 109 | `kick` | function | Jolts the view in a direction. |
| 110 | `freeze` | function | Stops time for a moment on a hard hit. |
| 112 | `MAP` | settings | What the ground of this map is made of. |
| 113 | `NAMES` | settings | Names of the enemies, one per round. |
| 114 | `parse` | function | Unpacks a model that is stored in the page. |
| 116 | `detailMap` | runs once | Paints the fine scratches and chips of the armour. |
| 117 | `detailMap > poly` | function | Paints one chip. |
| 123 | `detail` | function | Adds that fine detail to a material. |
| 123 | `detail > m.onBeforeCompile` | function | Changes the material's program so it uses the detail. |
| 142 | `portrait` | function | Takes the pictures of a mech's parts for the cockpit display. |
| 150 | `SRC` | settings | The loaded models: both mechs and the pilot. |
| 151 | `load` | function | Loads all models and opens the hangar. |
| 155 | `build` | function | Puts the two chosen mechs into the arena. |
| 159 | `build > on` | function | Passes on what your mech does, for sound and effects. |
| 159 | `build > on (2)` | function | Passes on what the enemy does. |
| 166 | `build > mk` | function | Makes a metal material for the shoulder mounts. |
| 167 | `build > disc` | function | Adds one round piece to a shoulder mount. |
| 174 | `CARD` | settings | What the hangar says about each mech. |
| 177 | `hangarUI` | function | Gets the title page ready. |
| 178 | `show` | function | Shows one mech on the choice page. |
| 180 | `enter` | function | From the title page into the hangar. |
| 181 | `swap` | function | Switches to the other mech. |
| 182 | `takeIt` | function | Takes the mech shown, first yours, then the opponent's. |
| 183 | `back` | function | One step back in the choice. |
| 185 | `toArena` | function | **no sentence yet** |
| 186 | `toHangar` | function | Leaves the fight and goes back to the hangar. |
| 188 | `hangar` | function | One frame of the hangar, and the fade into the fight. |
| 190 | `inside` | function | Switches between seeing your mech from inside and from outside. |
| 191 | `place0` | function | Puts both mechs in their places before the start. |
| 194 | `happen` | function | Sound and effects for steps, swings and other moves. |
| 201 | `onHit` | function | Everything that follows when a punch lands. |
| 222 | `BREAK` | settings | How long a broken guard leaves you open, in seconds. |
| 223 | `TIMED` | settings | The well-timed block: how short before the hit, the rest needed, how long the enemy reels. |
| 223 | `onTime` | function | Whether your block was raised just in time. |
| 224 | `stagger` | function | Throws the blow back when a block was well timed. |
| 227 | `reel` | function | Makes the enemy reel, wide open. |
| 230 | `partOf` | function | Which body part a joint belongs to. |
| 230 | `LIMBS` | settings | The joints of an arm and of a leg. |
| 231 | `PART` | settings | Names of the body parts for messages. |
| 231 | `spotOf` | function | Where a body part is in the world. |
| 232 | `strength` | function | How hard a mech hits, by its arms, charge and heat. |
| 232 | `legs` | function | How fast a mech can walk with its damaged legs. |
| 234 | `armBy` | function | Which arm is on the side that was hit. |
| 235 | `harm` | function | Damages one body part. |
| 236 | `wreck` | function | What happens when a body part breaks. |
| 243 | `scorch` | function | Darkens a damaged part. |
| 244 | `repair` | function | Heals all body parts by an amount. |
| 246 | `armless` | function | Whether both your arms are gone. |
| 246 | `canButt` | function | Whether you can headbutt the beaten enemy now. |
| 248 | `ram` | function | Throws the whole hull at the other mech. |
| 249 | `ramming` | function | Moves such a ram on and checks whether it hits. |
| 253 | `wounds` | function | Sparks and smoke of broken parts, and the failing picture. |
| 256 | `warm` | function | Adds heat, and overheats you when it is full. |
| 257 | `cool` | function | Takes heat away. |
| 258 | `later` | function | Does something after a number of seconds. |
| 259 | `hurtFoe` | function | Takes health from the enemy and lets it react. |
| 266 | `hurtMe` | function | Takes health from you, and ends the fight at zero. |
| 271 | `hop` | function | The enemy jumps out of the way. |
| 272 | `think` | function | The enemy's mind, every frame: come closer, circle, punch, block, grab. |
| 299 | `strike` | function | The enemy throws a punch. |
| 301 | `missed` | function | **no sentence yet** |
| 304 | `mirror` | function | Turns a right-handed pose into a left-handed one. |
| 305 | `WIND` | runs once | Poses of the enemy winding up to grab your arm. |
| 306 | `LEAP` | runs once | Poses of the enemy leaping at your arm. |
| 308 | `crouch` | function | **no sentence yet** |
| 309 | `leaping` | function | **no sentence yet** |
| 310 | `SNATCH` | settings | How often and how fast the enemy goes for your arm. |
| 315 | `BASE` | settings | How an enemy fights: distances, speeds and chances. |
| 315 | `WAYS` | settings | What each named enemy does differently. |
| 322 | `STYLES` | settings | Whether those differences are switched on. |
| 322 | `way` | function | How this enemy fights right now, also when badly hurt. |
| 324 | `giveGround` | function | Lets a badly hurt enemy back off. |
| 326 | `nextArm` | function | Which of your arms the enemy goes for. |
| 327 | `canTake` | function | Whether it could grab an arm now. |
| 328 | `wantArm` | function | Rolls the dice whether it tries. |
| 329 | `lunge` | function | Starts the enemy's grab for your arm. |
| 330 | `choose` | function | Decides what the enemy does next. |
| 331 | `attack` | function | Starts a warning and then a row of punches. |
| 334 | `makePilot` | function | Builds a pilot with their body, poses and loose limbs. |
| 335 | `makePilot > j` | function | Adds one box to the simple pilot, used when the model is missing. |
| 338 | `makePilot > A.sit` | function | Pose: sitting in the seat. |
| 339 | `makePilot > A.fear` | function | Pose: panicking in the seat. |
| 340 | `makePilot > A.held` | function | Pose: struggling in the fist. |
| 342 | `makePilot > A.crawl` | function | Pose: crawling away on their back. |
| 343 | `makePilot > A.limp` | function | Pose: hanging lifeless. |
| 346 | `makePilot > flop` | function | Lets the limbs hang and swing like weights. |
| 353 | `makePilot > m.onBeforeCompile` | function | Makes the pilot's material less shiny. |
| 354 | `makePilot > shade` | function | Switches the pilot's shadow on or off. |
| 355 | `makePilot > aim` | function | Turns a limb so it points a given way. |
| 357 | `makePilot > hang` | function | Lays out the leg they hang by. |
| 360 | `makePilot > shove` | function | Puts their hands on the metal that holds them, pushing. |
| 364 | `makePilot > P.update` | function | One frame of the pilot. |
| 373 | `aimYaw` | function | Which way a mech looks. |
| 373 | `rightOf` | function | Direction to a mech's right. |
| 373 | `fwdOf` | function | Direction a mech looks in. |
| 373 | `LEFT` | settings | The direction to the left, in the mech's own frame. |
| 374 | `bearing` | function | How far the enemy is off the middle of your view. |
| 374 | `near` | function | Whether the enemy is close enough and in front of you. |
| 375 | `GRIP` | settings | How far the fingers close around the pilot. |
| 375 | `want` | settings | Which finisher key you pressed, and until when it counts. |
| 375 | `settled` | function | Whether the beaten enemy has come to rest. |
| 375 | `oneArm` | function | Whether you have a broken or missing arm. |
| 375 | `canEnd` | function | Whether you can start a finisher now. |
| 375 | `canRip` | function | Whether you can tear the hatch open now. |
| 375 | `canBoot` | function | Whether you can kick the wreck over now. |
| 375 | `canGrab` | function | Whether you can grab the pilot now. |
| 376 | `begin` | function | Starts a finisher or grab. |
| 379 | `reach` | function | Puts a hand on a point in the world. |
| 380 | `bump` | function | Shakes the view, less when it is not your own move. |
| 381 | `SMASH` | settings | Moments of the pilot grab. |
| 384 | `CLEAR` | settings | How the grab is held so you can see it. |
| 385 | `RIP` | settings | How long tearing the hatch open takes. |
| 385 | `POP` | settings | When the hatch doors come off. |
| 385 | `gap` | function | How far from the enemy you stand during each finisher. |
| 387 | `heaves` | function | How far the pulls have come, and how hard you strain. |
| 388 | `H1` | settings | Moments of the first row of pulls on the hatch. |
| 388 | `H2` | settings | Moments of the second row of pulls on the hatch. |
| 391 | `GIVE` | settings | Pulls that really open the doors a little, and by how much. |
| 391 | `creak` | function | How much the doors bend during a pull. |
| 394 | `RP` | settings | Where and how the hands hold the hatch doors. |
| 398 | `blowOff` | function | Throws one part of a mech off. |
| 399 | `toss` | function | Turns parts into a loose slab that flies. |
| 401 | `slab` | function | Moves such a loose slab on until it lies still. |
| 409 | `SLAM` | settings | Moments of the ground slams. |
| 410 | `LAUNCH` | settings | Moments of the toss and punch. |
| 413 | `FINISH` | settings | Which finisher ends the pilot, with and without arms. |
| 413 | `finisher` | function | Picks the finisher. |
| 415 | `BUTT` | settings | How you stand for the headbutt. |
| 417 | `HOLD` | settings | Where the left hand braces the wreck. |
| 423 | `TUG` | settings | How strong each side pulls in an arm fight. |
| 423 | `TUG.rate` | function | How often the enemy clicks per second. |
| 425 | `GRAB` | settings | How the hand closes on an arm. |
| 427 | `muscle` | function | How much a mech's weight adds to its pull. |
| 428 | `pullOf` | function | How strong the pull is for an arm this worn. |
| 429 | `lerp` | function | Slides from one number to another. |
| 432 | `brace` | function | Where the free hand pushes during an arm grab. |
| 434 | `palmOf` | function | Where a mech's palm is. |
| 434 | `facingArm` | function | The arm on the other side. |
| 436 | `armAt` | function | Which enemy arm you are looking at and can grab. |
| 438 | `gripOk` | function | Whether anything stands in the way of a grab. |
| 438 | `canGrip` | function | Whether you can grab an arm now. |
| 438 | `canPry` | function | Whether you can grab the hatch of an armless enemy now. |
| 439 | `tugging` | function | Whether you are pulling at something right now. |
| 439 | `onHatch` | function | Whether a finisher has its hands on the hatch. |
| 440 | `beginArm` | function | Starts an arm fight. |
| 442 | `struggle` | function | Counts one click in an arm fight. |
| 444 | `letGo` | function | Ends a grip. |
| 447 | `callOff` | function | **no sentence yet** |
| 450 | `quit` | function | Breaks off a finisher or grab. |
| 455 | `wreckMat` | settings | Materials of torn metal. |
| 456 | `stump` | function | Gives a torn-off shoulder, built only once per kind. |
| 457 | `buildStump` | function | Builds what is left where an arm came off. |
| 457 | `buildStump > tint` | function | Colours a shape point by point. |
| 457 | `buildStump > hex` | function | Makes a colour, lighter or darker. |
| 459 | `buildStump > add` | function | Adds one piece to the stump, sooty toward the bottom. |
| 461 | `buildStump > rag` | function | Makes a ragged edge. |
| 462 | `buildStump > wave` | function | Makes an uneven wave. |
| 464 | `buildStump > shell` | function | Builds a torn tube of plate. |
| 466 | `buildStump > shell > at` | function | Finds the number of one corner of that tube. |
| 468 | `buildStump > cyl` | function | Adds a round rod. |
| 470 | `buildStump > pipe` | function | Adds a bent pipe or hose. |
| 491 | `tearOff` | function | Tears an arm off. |
| 499 | `regrow` | function | Gives a mech its arms back. |
| 500 | `letFly` | function | Lets go of a torn-off arm so that it flies. |
| 504 | `TOSS` | settings | How long throwing the arm away takes. |
| 505 | `discard` | function | Moves the hand that throws a torn-off arm away. |
| 521 | `GUT` | settings | Distances and times of the harpoon. |
| 525 | `GRIPZ` | settings | **no sentence yet** |
| 525 | `HOLDZ` | settings | **no sentence yet** |
| 525 | `TIP` | settings | **no sentence yet** |
| 525 | `FLUKE` | settings | **no sentence yet** |
| 525 | `hex` | function | **no sentence yet** |
| 525 | `put` | function | **no sentence yet** |
| 527 | `loft` | function | **no sentence yet** |
| 527 | `loft > v` | function | **no sentence yet** |
| 528 | `OCT` | settings | **no sentence yet** |
| 528 | `EDGE` | settings | **no sentence yet** |
| 528 | `box (2)` | function | **no sentence yet** |
| 528 | `at` | function | **no sentence yet** |
| 534 | `c` | function | **no sentence yet** |
| 541 | `flukes` | function | **no sentence yet** |
| 542 | `cableEnd` | function | **no sentence yet** |
| 543 | `line` | runs once | The harpoon's cable. |
| 547 | `line > lay` | function | Lays the cable between two points, like a real rope. |
| 551 | `gutReady` | function | Whether you can use the harpoon now. |
| 552 | `gutline` | function | Starts the harpoon. |
| 554 | `WHIP` | settings | **no sentence yet** |
| 554 | `whipOver` | function | **no sentence yet** |
| 555 | `hatchOf` | function | Where a mech's hatch is. |
| 557 | `gutKill` | function | Marks the enemy as beaten when the harpoon goes through its hatch. |
| 561 | `STAB` | settings | **no sentence yet** |
| 564 | `CANT` | settings | **no sentence yet** |
| 564 | `PALM_` | settings | **no sentence yet** |
| 565 | `wield` | function | **no sentence yet** |
| 566 | `fistAt` | function | **no sentence yet** |
| 568 | `glide` | function | **no sentence yet** |
| 568 | `glide > m` | function | **no sentence yet** |
| 568 | `glide > f` | function | **no sentence yet** |
| 570 | `gutOf` | function | **no sentence yet** |
| 572 | `drape` | function | **no sentence yet** |
| 574 | `stab` | function | **no sentence yet** |
| 574 | `stab > W` | function | **no sentence yet** |
| 574 | `stab > dirW` | function | **no sentence yet** |
| 574 | `stab > own` | function | **no sentence yet** |
| 574 | `stab > loc` | function | **no sentence yet** |
| 574 | `stab > feet` | function | **no sentence yet** |
| 576 | `stab > hold_` | function | **no sentence yet** |
| 576 | `stab > stand` | function | **no sentence yet** |
| 594 | `stab > deep` | function | **no sentence yet** |
| 609 | `stab > pulse` | function | **no sentence yet** |
| 617 | `stab > at0` | function | **no sentence yet** |
| 642 | `JOBS` | settings | All finishers and grabs, one frame at a time. |
| 644 | `JOBS.shot` | function | **no sentence yet** |
| 644 | `JOBS.shot > at` | function | **no sentence yet** |
| 644 | `JOBS.shot > slot` | function | **no sentence yet** |
| 663 | `JOBS.shot > w` | function | **no sentence yet** |
| 670 | `JOBS.brace` | function | **no sentence yet** |
| 672 | `JOBS.brace > mix` | function | **no sentence yet** |
| 673 | `JOBS.brace > pose` | function | **no sentence yet** |
| 678 | `JOBS.brace > chest` | function | **no sentence yet** |
| 678 | `JOBS.brace > at` | function | **no sentence yet** |
| 689 | `JOBS.gut` | function | The harpoon: swing, throw, pull in, or bring the pilot out. |
| 689 | `JOBS.gut > at` | function | A point seen from where you stand. |
| 689 | `JOBS.gut > own` | function | Turns a direction into the mech's own frame. |
| 689 | `JOBS.gut > hand` | function | Where the right hand is. |
| 691 | `JOBS.gut > put` | function | Puts the right hand somewhere. |
| 691 | `JOBS.gut > point` | function | Places the harpoon's head and points it. |
| 705 | `JOBS.gut > wv` | function | **no sentence yet** |
| 710 | `JOBS.gut > pulse` | function | One short strong pull. |
| 725 | `JOBS.gut > land` | function | The pilot hits the ground. |
| 748 | `JOBS.pry` | function | Pulling at the hatch of an enemy without arms. |
| 762 | `JOBS.arm` | function | Pulling at an arm until it comes off or gets free. |
| 781 | `JOBS.arm > q` | function | One of the jerks in which the shoulder gives way. |
| 787 | `JOBS.arm > own` | function | Turns a direction into the mech's own frame. |
| 791 | `JOBS.arm > m` | function | Mirrors a hand position for the other side. |
| 796 | `JOBS.rip` | function | Tearing the hatch open with both hands. |
| 800 | `JOBS.rip > turn` | function | How a hand is turned while the door opens. |
| 800 | `JOBS.rip > turn > m` | function | Mixes the start and the end of that turn. |
| 831 | `JOBS.grab` | function | Pulling the pilot out with one hand. |
| 831 | `JOBS.grab > own` | function | Turns a direction into the mech's own frame. |
| 855 | `JOBS.grab > mx` | function | Mixes the pose back into the guard. |
| 862 | `JOBS.stomp` | function | Stepping on the pilot. |
| 873 | `JOBS.thrash` | function | Beating the ground with the pilot, then throwing them. |
| 873 | `JOBS.thrash > sd` | function | Which side a swing goes to. |
| 881 | `JOBS.thrash > at` | function | A point seen from the mech. |
| 892 | `JOBS.thrash > run` | function | How far a throw can go before the edge of the arena. |
| 898 | `JOBS.hurl` | function | Throwing the pilot with one arm. |
| 902 | `JOBS.hurl > follow` | function | Lets the view follow the pilot. |
| 906 | `JOBS.launch` | function | Tossing the pilot up and punching them away. |
| 907 | `JOBS.launch > meet` | function | Where the fist meets the pilot. |
| 913 | `JOBS.launch > follow` | function | Lets the view follow the pilot. |
| 926 | `JOBS.boot` | function | Kicking the wreck over when an arm is missing. |
| 939 | `JOBS.butt` | function | The headbutts, four blows until it is over. |
| 965 | `JOBS.crush` | function | Crushing the pilot in the fist and throwing them away. |
| 967 | `JOBS.crush > once` | function | **no sentence yet** |
| 977 | `LEG` | settings | Length of the leash between fist and hips when the pilot hangs by an ankle. |
| 977 | `TRUNK` | settings | Length between hips and chest of such a pilot. |
| 979 | `grasp` | function | Where a held pilot is carried. |
| 979 | `PALM` | settings | Place of the palm on the hand. |
| 979 | `palmAt` | function | Where the palm is in the world. |
| 981 | `whipped` | function | Lets a pilot held by the ankle swing like a whip. |
| 983 | `whipped > far` | function | Keeps two weights at the right distance. |
| 991 | `carry` | function | Keeps the held pilot in the palm. |
| 991 | `carry > R_` | function | Where a joint of the right arm is. |
| 999 | `hold` | function | Keeps the arm up while holding a pilot. |
| 1001 | `topple` | function | Lets a wreck without a pilot fall over. |
| 1002 | `topple > follow` | function | Lets the view follow the falling wreck. |
| 1003 | `falling` | function | Waits until the wreck lies down, then calls the win. |
| 1004 | `actions` | function | Starts the finisher you asked for, and shows the key hints. |
| 1005 | `dropAll` | function | Clears everything loose before a new fight. |
| 1009 | `blackout` | function | You are beaten: the view goes dark and changes to outside. |
| 1013 | `execute` | function | The enemy walks up and finishes you. |
| 1016 | `execute > follow` | function | Lets the view follow the enemy. |
| 1021 | `thump` | function | The end when the enemy kicks you over. |
| 1023 | `DEATH` | settings | **no sentence yet** |
| 1024 | `blackEnd` | function | The end when the enemy kills your pilot. |
| 1027 | `start` | function | Starts the first fight, with the mech's start-up. |
| 1029 | `flex` | function | Starts the test of one arm. |
| 1031 | `flexing` | function | Moves the arm during that test. |
| 1038 | `nextRound` | function | Gets the next enemy ready. |
| 1041 | `FULL` | settings | All body parts whole. |
| 1042 | `dropIn` | function | The enemy falls from the sky and lands. |
| 1047 | `revive` | function | Starts you again after you lost. |
| 1048 | `skip` | function | Skips the start-up. |
| 1051 | `lock` | function | Catches the mouse for looking around. |
| 1052 | `on pointerlockchange` | function | Pauses when the mouse gets free. |
| 1053 | `setPause` | function | Pauses the game or goes on. |
| 1055 | `HOLD_` | settings | How long you hold the button for a heavy punch. |
| 1056 | `canCharge` | function | Whether you can charge a punch now. |
| 1059 | `press` | function | You press a punch button. |
| 1060 | `release` | function | You let a punch button go: normal or heavy punch. |
| 1061 | `heavy` | function | Throws the heavy punch. |
| 1062 | `charging` | function | Winds up while you hold the button. |
| 1066 | `hit` | function | A normal punch, or a click when you are pulling at something. |
| 1067 | `on mousemove` | function | Looking around. |
| 1068 | `on mousedown` | function | Mouse button down: punch or skip. |
| 1068 | `on mouseup` | function | Mouse button up: let the punch go. |
| 1068 | `on contextmenu` | function | Keeps the browser's right-click menu away. |
| 1069 | `on keydown` | function | Every key and what it does. |
| 1072 | `on keyup` | function | Notes that a key was let go. |
| 1072 | `on blur` | function | Lets all keys go when you leave the window. |
| 1073 | `$('how').onclick` | function | Shows or hides the list of keys. |
| 1073 | `on pointermove` | function | Tells the hangar where the mouse is. |
| 1073 | `on click` | function | Choosing a mech by clicking on it. |
| 1073 | `$('resume').onclick` | function | The button to go on after a pause. |
| 1073 | `$('vol').oninput` | function | The volume slider. |
| 1073 | `$('sens').oninput` | function | The slider for mouse speed. |
| 1073 | `$('fov').oninput` | function | The slider for the width of the view. |
| 1074 | `dash` | function | A quick burst in the direction you walk, or backwards when you stand still. |
| 1079 | `SHOT` | settings | **no sentence yet** |
| 1081 | `ramShot` | function | **no sentence yet** |
| 1086 | `BRACE` | settings | **no sentence yet** |
| 1088 | `dug` | function | **no sentence yet** |
| 1088 | `stored` | function | **no sentence yet** |
| 1089 | `digIn` | function | **no sentence yet** |
| 1091 | `soak` | function | **no sentence yet** |
| 1095 | `JET` | settings | Wait, reach and daze time of the jet slam. |
| 1096 | `sprint` | function | Running with the light mech. |
| 1099 | `slam` | function | Starts your jet slam. |
| 1101 | `soar` | function | Your flight during the jet slam. |
| 1110 | `jetTakes` | function | A hit during the jet slam: takes some force out of it, or ends it if it was a heavy punch. True = it goes on. |
| 1113 | `quake` | function | Your landing from the jet slam. |
| 1117 | `foeSlam` | function | Starts the enemy's jet slam. |
| 1118 | `foeFlies` | function | The enemy's flight during its jet slam. |
| 1121 | `foeQuake` | function | The enemy's landing from its jet slam. |
| 1126 | `near_` | function | Whether a finisher holds you close to the wreck. |
| 1127 | `drive` | function | Your own mech every frame: walking, turning, blocking, aiming. |
| 1137 | `apart` | function | Keeps the mechs apart and inside the arena. |
| 1140 | `spring` | function | Lets a value swing back like a spring. |
| 1141 | `EYE` | settings | Height of your view in metres, used to look at the enemy. |
| 1142 | `camera` | function | Places the view every frame. |
| 1143 | `camera > n` | function | Slow shaking made from waves. |
| 1161 | `loop` | function | Runs for every picture the browser shows. |
| 1162 | `resize` | function | Fits the picture to the window. |
| 1163 | `tick` | function | One step of the whole game. |

## game_mech.js

The mech: posing, legs, punches, dents, falling. 92 entries. 10 small functions without a name are not listed; look at the entry above them.

| Line | Name | What | What it does |
|---:|---|---|---|
| 3 | `makeMechKit` | function | Builds everything about mechs: poses, moves and the Mech class. |
| 4 | `V3` | function | Makes a point in space. |
| 4 | `UP` | settings | The direction straight up. |
| 4 | `clampN` | function | Keeps a number between two limits. |
| 4 | `clone` | function | Makes an independent copy of a pose or table. |
| 5 | `wrap` | function | Brings an angle back into one turn. |
| 10 | `GP` | settings | The six guard punches, collected here before they go to the list of moves. |
| 11 | `GP.gRam` | settings | Guard punch: straight with the left ram. |
| 12 | `GP.gHookL` | settings | Guard punch: left hook. |
| 13 | `GP.gUpL` | settings | Guard punch: left uppercut. |
| 14 | `GP.gCross` | settings | Guard punch: right cross. |
| 15 | `GP.gHookR` | settings | Guard punch: right hook. |
| 16 | `GP.gChop` | settings | Guard punch: right chop from above. |
| 17 | `SLOW` | settings | How much slower the guard punches run than they were written. |
| 17 | `MOVES[k]` | settings | Adds each guard punch to the list of moves. |
| 18 | `GSET` | settings | Which guard punches each arm goes through. |
| 20 | `KNEEL` | settings | Pose: beaten, down on one knee. |
| 21 | `chans` | function | Sorts the key poses of a move by body part, so they can be played. |
| 22 | `BUCKLE` | settings | Move: the knees give way and it goes down on one. |
| 23 | `SLUMP` | settings | Pose: beaten, still on its feet but hanging. |
| 24 | `REEL` | settings | Move: it staggers back into the slump. |
| 26 | `FALLING` | settings | Pose while it drops out of the sky. |
| 27 | `LAND` | settings | Move: slams down in a crouch, holds it and gets up. |
| 31 | `CHARGE` | function | Pose: fist drawn back while the punch button is held. |
| 32 | `MOVES['hv'+s]` | settings | The heavy punch of the first mech, for each arm. |
| 33 | `REST` | settings | A no-turn rotation, used as a starting point. |
| 37 | `STUN` | settings | Pose: wide open after its attack was thrown back. |
| 38 | `HULL` | settings | Size of the hull that arms are kept out of. |
| 40 | `BOX` | settings | The hit boxes of hull and hips, in metres. |
| 41 | `LIMB` | settings | The hit boxes along arms and legs, with their thickness. |
| 42 | `PROBE` | settings | Where on each fist contact is measured. |
| 45 | `LKNEEL` | settings | The kneeling pose of the light mech. |
| 45 | `LSLUMP` | settings | The slumped pose of the light mech. |
| 46 | `swap` | function | Copies a move but replaces one pose in it with another. |
| 47 | `LBUCKLE` | settings | The light mech's way of going down on a knee. |
| 47 | `LREEL` | settings | The light mech's stagger. |
| 48 | `BODY` | settings | Everything that can differ between bodies, set for the first mech. |
| 48 | `LIGHT_BODY` | settings | What is different about the light mech's body. |
| 51 | `Mech` | class | One fighting machine, yours or the enemy's. |
| 52 | `Mech.constructor` | function | Sets up a mech from its model, with joints, hands and health. |
| 58 | `Mech.set` | function | Turns one joint to an angle. |
| 59 | `Mech.w` | function | Tells where a joint is in the world. |
| 60 | `Mech.rig` | function | Measures the model once: limb lengths, feet, chest and hit boxes. |
| 66 | `Mech.rig > flat` | function | Unpacks packed numbers so armour can be dented. |
| 67 | `Mech.grips` | function | Opens and closes the fingers. |
| 68 | `Mech.local` | function | Turns a point in the world into one seen from the mech. |
| 69 | `Mech.facing` | function | The direction the mech faces. |
| 71 | `Mech.plant` | function | Puts both feet on the ground right where it stands. |
| 72 | `Mech.walk` | function | Decides when each foot lifts, where it goes, and when it comes down. |
| 80 | `Mech.footLocal` | function | Tells where a planted foot is, seen from the hips. |
| 82 | `Mech.dead` | function | Says whether an arm is broken. |
| 83 | `Mech.sag` | function | Lets broken limbs go limp and swing. |
| 87 | `Mech.hang` | function | Mixes the wanted hand position with a dead arm hanging down. |
| 89 | `Mech.goal` | function | Which pose it returns to: idle, block or guard. |
| 90 | `Mech.punch` | function | Asks for a punch, and remembers it when one is still running. |
| 91 | `Mech.begin` | function | Starts the next punch of an arm. |
| 92 | `Mech.stop` | function | Breaks off the current move and goes back to the guard. |
| 94 | `Mech.kneelDown` | function | Puts it in the beaten pose, on a knee or slumped. |
| 95 | `Mech.touchDown` | function | Plays the landing after a drop. |
| 96 | `Mech.stand` | function | Clears the beaten state so it can fight again. |
| 98 | `Mech.recoil` | function | Throws the arm back after a fist hits something solid. |
| 103 | `Mech.hitBy` | function | Shoves the body when a punch lands, by direction and strength. |
| 105 | `Mech.springs` | function | Lets hull and hips swing back after a shove. |
| 107 | `Mech.spot` | function | Turns a hand position from a pose into a place on the body. |
| 108 | `Mech.unspot` | function | The reverse of spot. |
| 109 | `Mech.clear` | function | Pushes a hand position out of the hull so the arm does not go through it. |
| 110 | `Mech.span` | function | Finds the two key poses a moment lies between, and how far. |
| 111 | `Mech.foot` | function | Where a foot should be during a move. |
| 111 | `Mech.foot > g` | function | Mixes one number of the two foot positions. |
| 112 | `Mech.turn` | function | Turns a bone so it points the wanted way. |
| 113 | `Mech.limb` | function | Bends an arm or leg so that its end reaches a point. |
| 117 | `Mech.leg4` | function | The same for the light mech's legs, which have one part more. |
| 119 | `Mech.body` | function | Places hips and hull: pose, breathing, sway and shaking. |
| 119 | `Mech.body > r` | function | Small random shake. |
| 122 | `Mech.limbs` | function | Places both legs and both arms. |
| 130 | `Mech.ragdoll` | function | Turns the mech into loose weights so it falls like a wreck. |
| 130 | `Mech.ragdoll > W` | function | Adds one weight. |
| 130 | `Mech.ragdoll > tl` | function | Takes a point on the hull and gives its place in the world. |
| 133 | `Mech.ragdoll > ln` | function | Ties two weights together at a fixed distance. |
| 136 | `Mech.ragdoll > m` | function | The middle between the hips. |
| 137 | `Mech.ragBasis` | function | Works out how the hull lies from the weights. |
| 138 | `Mech.ragStep` | function | Moves the falling wreck on by a moment: gravity, ground and joints. |
| 157 | `Mech.place` | function | Puts the whole model where the mech stands. |
| 159 | `Mech.arm` | function | Pulls a hand from its pose to the point a finisher wants. |
| 160 | `Mech.toBase` | function | Turns a point in the world into one the pose code understands. |
| 161 | `Mech.update` | function | One frame of a mech: moves, steps, punches and contact. |
| 172 | `Mech.track` | function | Works out the pose for one small slice of time. |
| 176 | `Mech.touch` | function | Checks whether a fist touches the other mech, and where. |
| 178 | `Mech.settle` | function | Puts the knuckles exactly on the armour that was hit. |
| 182 | `Mech.dent` | function | Presses a dent into the armour at a point. |
| 186 | `Mech.mend` | function | Takes all dents out again. |
| 188 | `basis` | function | Builds a rotation from two directions. |

## game_hud.js

The cockpit display. 182 entries. 48 small functions without a name are not listed; look at the entry above them.

| Line | Name | What | What it does |
|---:|---|---|---|
| 4 | `makeHUD` | function | Builds the cockpit display and hands back what the game can tell it. |
| 6 | `LT` | settings | Whether this is the light mech's display. |
| 7 | `FONT` | settings | The fonts of the display, best one first. |
| 8 | `RM` | settings | Whether the player's computer asks for less motion. |
| 8 | `FL` | settings | How strong flashes are; weaker when less motion is asked for. |
| 8 | `SH` | settings | How strong shaking is; weaker when less motion is asked for. |
| 10 | `PI` | settings | Half a turn in radians. |
| 10 | `rnd` | function | Random number between two values. |
| 11 | `clamp` | function | Keeps a number between two limits. |
| 11 | `lerp` | function | Slides from one number to another. |
| 11 | `P` | function | How far along a moment is between two times, from 0 to 1. |
| 12 | `out` | function | Easing: fast at first, then slowing down. |
| 12 | `io` | function | Easing: slow, fast, slow. |
| 12 | `back` | function | Easing that shoots past the end and comes back. |
| 13 | `seeded` | function | Random numbers that are the same every time for the same start number. |
| 14 | `canvas` | function | Makes an empty picture to draw on. |
| 20 | `layer` | function | Adds one drawing layer to the screen. |
| 25 | `grain` | runs once | Picture of fine film grain. |
| 28 | `[steel,rustT]` | runs once | Pictures of worn steel and of rust, used on the shutters. |
| 30 | `[steel,rustT] > mk` | function | Turns the noise into one of the two pictures. |
| 32 | `scan` | runs once | Picture of the thin screen lines. |
| 33 | `radial` | function | Makes a round colour gradient. |
| 34 | `linear` | function | Makes a straight colour gradient. |
| 35 | `GLOW` | settings | The glow used for light spots. |
| 36 | `BLOOM` | settings | The bright flood of light during start-up. |
| 37 | `FOCUS` | settings | Darkness around the edge while the picture comes on. |
| 38 | `FOCUS_` | settings | Darkness in the middle, behind text. |
| 39 | `EDGE` | settings | Red glow at the left and right edge when you are hit. |
| 40 | `EDGEV` | settings | Red glow at the top edge when you are hit from the front. |
| 43 | `poly` | function | Traces a shape from a list of points. |
| 44 | `fillP` | function | Fills a shape with a colour. |
| 45 | `line` | function | Draws a line. |
| 46 | `rect` | function | Draws a filled box. |
| 48 | `text` | function | Writes text in the display's own style. |
| 51 | `slant` | function | Gives the corners of a slanted box. |
| 52 | `noise` | function | Draws moving static over an area. |
| 53 | `scans` | function | Draws the screen lines over everything. |
| 57 | `tear` | function | Picks strips of the picture that jump sideways. |
| 58 | `beginTear` | function | Starts drawing off screen, so the picture can be cut up. |
| 59 | `endTear` | function | Puts the picture on screen with the torn strips moved. |
| 64 | `drawGlass` | function | Paints the glass layer once: dark corners, dirt and shine. |
| 75 | `SEAM` | settings | The line where the two shutters meet. |
| 76 | `NAME` | settings | Model name written on the shutter. |
| 77 | `seamPts` | function | The seam in screen positions. |
| 78 | `plateTex` | function | Paints one worn armour plate of the shutters. |
| 81 | `plateTex > tile` | function | Lays a repeating picture over the plate. |
| 87 | `plateTex > bev` | function | Draws a raised panel. |
| 91 | `plateTex > bolt` | function | Draws a bolt. |
| 93 | `plateTex > hex` | function | Traces a six-sided shape. |
| 94 | `plateTex > groove` | function | Draws a groove. |
| 98 | `plateTex > off` | function | Moves the edge of the plate up or down. |
| 99 | `plateTex > band` | function | Draws a strip along the edge of the plate. |
| 112 | `yAt` | function | Height of an edge at a given place. |
| 113 | `lipTex` | function | Paints the thick rim of the shutters. |
| 117 | `bake` | function | Lists everything that has to be painted for the shutters. |
| 119 | `bake > sh` | function | Moves an edge up. |
| 120 | `bake > row` | function | Makes a row of bolts. |
| 128 | `settle` | function | Makes the browser finish painting now, so it does not stutter later. |
| 129 | `bakeStep` | function | Paints the next piece of the shutters. |
| 130 | `bakeAll` | function | Paints all remaining pieces at once. |
| 131 | `bakeSoon` | function | Paints the pieces one by one in the background. |
| 131 | `bakeSoon > f` | function | Paints one piece and plans the next. |
| 132 | `plate` | function | Draws one finished shutter plate, dark or lit. |
| 133 | `drawBlades` | function | Draws the shutters at a given opening. |
| 134 | `drawBlades > lip` | function | Draws the thick rim along the seam. |
| 140 | `drawBlades > sh` | function | Draws the shadow of an outer plate on the inner one. |
| 146 | `drawCrack` | function | Draws one crack in the glass. |
| 147 | `drawCrack > seg` | function | Draws one short piece of a crack. |
| 148 | `drawCrack > run` | function | Lets a crack wander on and branch. |
| 154 | `paintCracks` | function | Draws all cracks again. |
| 155 | `addCrack` | function | Adds a crack on the side the hit came from. |
| 160 | `DEF` | settings | Starting values of everything the display shows. |
| 163 | `zero` | function | Clears everything that is moving or fading. |
| 166 | `cells` | function | Draws a health bar made of cells. |
| 172 | `chip` | function | Throws off a piece for every cell that was just lost. |
| 176 | `corner` | function | Draws a block in a lower corner, tilted and swaying. |
| 177 | `deg` | function | Turns an angle into degrees from 0 to 360. |
| 178 | `tape` | function | Draws the compass strip. |
| 185 | `PART_NAME` | settings | Short names of the body parts. |
| 185 | `weakest` | function | Finds the most damaged part that is not broken yet. |
| 186 | `enemyBar` | function | Draws the enemy's name, distance and health. |
| 191 | `AR` | settings | Place and size of your armour bar. |
| 193 | `ownLight` | function | Draws the armour bar of the light mech. |
| 195 | `ownBlock` | function | Draws your armour bar. |
| 195 | `ownBlock > cl` | function | Limits drawing to the filled part of the bar. |
| 202 | `wear` | function | Colour of a body part by how damaged it is. |
| 202 | `ORDER` | settings | Order in which the body parts are drawn. |
| 203 | `tinted` | function | Colours the picture of one body part, and remembers it. |
| 204 | `figure` | function | Draws the small picture of a mech with its damage. |
| 208 | `bodyBlock` | function | Draws the small picture of your own mech. |
| 212 | `heatLight` | function | Draws the heat and sprint bar of the light mech. |
| 212 | `heatLight > B` | function | Draws one slanted part of that bar. |
| 214 | `heatBlock` | function | Draws the heat bar. |
| 219 | `slotLight` | function | Draws one ability of the light mech, with its name. |
| 221 | `slotBox` | function | Draws one ability box and how far it has charged. |
| 223 | `coreRing` | function | Draws the ring next to the abilities. The game does not send it a value yet, so it stays empty. |
| 223 | `coreRing > arc` | function | Draws one arc of the ring. |
| 225 | `coreRing > cell` | function | Gives the shape of the sign inside the ring. |
| 228 | `kitBlock` | function | Draws both ability boxes and the ring. |
| 229 | `aim` | function | Draws the crosshair. |
| 236 | `arrow` | function | Draws the arrow to an enemy you cannot see. |
| 239 | `combo` | function | Draws the hit counter. |
| 245 | `drawMark` | function | Draws the mark where your punch landed. |
| 258 | `SPW` | settings | Width of an oil splash picture. |
| 258 | `SPH` | settings | Height of an oil splash picture. |
| 259 | `spray` | function | Paints one splash for the glass. |
| 260 | `spray > sliver` | function | Draws one streak of the splash. |
| 264 | `spray > N` | function | Reads the steel noise, to make the splash uneven. |
| 268 | `sprays` | function | Paints the four different splashes. |
| 269 | `drawDrops` | function | Draws splashes and running drops on the glass. |
| 277 | `drawMsg` | function | Draws the big message in the middle. |
| 283 | `drawTug` | function | Draws the bar that shows who is winning an arm fight. |
| 286 | `drawPrompt` | function | Draws the key hint at the bottom. |
| 290 | `drawGrab` | function | Draws the brackets around the arm you can grab. |
| 295 | `overlay` | function | Draws the whole display during a fight. |
| 297 | `overlay > wrap` | function | Brings an angle back into one turn. |
| 306 | `overlay > R` | function | Lets one part of the display appear at its own time. |
| 315 | `effects` | function | Draws hit flash, torn picture, static and the black bars. |
| 324 | `INST` | settings | The six instruments of the start-up test: name, reading and picture. |
| 331 | `needle` | function | Draws a dial with a needle. |
| 332 | `selfTest` | function | Draws the start-up test with the instruments. |
| 343 | `BA` | settings | Moments of the start-up as they were first written. |
| 343 | `BB` | settings | The same moments as they really play. |
| 343 | `warp` | function | Turns real time into the time the start-up was written in. |
| 344 | `power` | function | How far the power has come up. |
| 345 | `polyAt` | function | Finds a point part of the way along a line. |
| 346 | `gauge` | function | Draws the big power gauge of the start-up. |
| 350 | `gauge > path` | function | Gives the outline of the gauge at a size. |
| 357 | `gauge > box` | function | Gives a box with cut corners. |
| 368 | `LIMB` | settings | Drawing of an arm for the arm test, piece by piece. |
| 372 | `RAM` | settings | Drawing of the ram on the arm. |
| 372 | `BLADE` | settings | Drawing of the blade on the arm. |
| 373 | `armCheck` | function | Draws the test of one arm during start-up. |
| 381 | `shutter` | function | How far the shutters are open at a moment. |
| 383 | `seamLight` | function | Draws the light that shines through the seam. |
| 384 | `motes` | runs once | Places of the dust specks in the light. |
| 385 | `drawBoot` | function | Draws the whole start-up of the first mech. |
| 405 | `LB` | settings | Moments of the light mech's start-up. |
| 406 | `irisR` | function | How wide the light mech's round shutter is open. |
| 407 | `ringL` | function | Draws one of the three turning rings of its lock. |
| 415 | `irisDraw` | function | Draws the round shutter with its nine leaves. |
| 417 | `irisDraw > pt` | function | A point on the edge of a leaf. |
| 417 | `irisDraw > dir` | function | Direction in which a leaf lies. |
| 422 | `kitCheck` | function | Draws the test of one ability of the light mech. |
| 429 | `setBlur` | function | Blurs the view while the picture finds its focus. |
| 430 | `drawLight` | function | Draws the whole start-up of the light mech. |
| 448 | `drawOff` | function | Draws the display dying when the machine loses power. |
| 455 | `EV` | settings | What the start-up tells the game, and when. |
| 457 | `FEED` | settings | When the outside view comes on. |
| 457 | `ON` | settings | When the display comes on. |
| 457 | `END` | settings | When the start-up is over. |
| 458 | `setFeed` | function | Shows or hides the glass layer. |
| 459 | `fit` | function | Fits the display to the size of the window. |
| 460 | `endBoot` | function | Finishes the start-up and tells the game. |
| 461 | `frame` | function | Draws one frame, torn or whole. |
| 463 | `bakePool` | function | **no sentence yet** |
| 464 | `bakePool > dab` | function | **no sentence yet** |
| 473 | `drawGore` | function | **no sentence yet** |
| 476 | `draw` | function | Decides what is drawn now: start-up, shutdown or fight. |
| 484 | `loop` | function | Keeps drawing by itself while the game does not. |
| 485 | `kick` | function | Starts that loop. |
| 487 | `api` | settings | What the game can tell the display. |
| 488 | `api.boot` | function | Plays the start-up. |
| 489 | `api.skipBoot` | function | Jumps to the end of the start-up. |
| 490 | `api.update` | function | Takes the newest values and draws a frame. |
| 491 | `api.hurt` | function | You were hit: jolt, flash, static and a crack. |
| 492 | `api.land` | function | Your punch landed: marks at that place. |
| 494 | `api.splat` | function | Throws splashes on the glass. |
| 499 | `api.gore` | function | **no sentence yet** |
| 501 | `api.message` | function | Shows a message in the middle. |
| 502 | `api.prompt` | function | Shows or hides a key hint. |
| 503 | `api.glitch` | function | Disturbs the picture for a moment. |
| 504 | `api.warn` | function | Turns the low-health warning on or off. |
| 504 | `api.cinematic` | function | Hides the display for a finisher, or brings it back. |
| 505 | `api.repair` | function | Removes all cracks. |
| 506 | `api.offline` | function | Plays the display dying. |
| 507 | `api.show` | function | Shows or hides the display. |
| 509 | `api.dark` | function | Darkens the whole picture, with a line of text if wanted. |
| 510 | `api.reset` | function | Puts the display back to the start. |
| 512 | `api.setSource` | function | Tells it where the game picture is, for the torn strips. |
| 514 | `api.setBody` | function | Gives it the small picture of your mech. |
| 515 | `api.destroy` | function | Removes the display from the page. |

## game_fx.js

Sparks, dust, smoke, marks. 122 entries. 25 small functions without a name are not listed; look at the entry above them.

| Line | Name | What | What it does |
|---:|---|---|---|
| 4 | `makeFX` | function | Builds all effects and hands back the ones the game can ask for. |
| 5 | `V` | function | Makes a point in space. |
| 5 | `rr` | function | Random number between two values. |
| 5 | `PI2` | settings | A full circle in radians. |
| 6 | `cl` | function | Keeps a number between two limits. |
| 6 | `len` | function | Length of a flat distance. |
| 6 | `ss` | function | Smooth step from 0 to 1 between two values. |
| 6 | `mix` | function | Slides from one number to another. |
| 7 | `G` | settings | Gravity. |
| 9 | `rgb` | function | Turns a colour into three numbers. |
| 10 | `PAINT` | settings | Paint colours of torn-off armour bits. |
| 10 | `DUST` | settings | Colour of the dust. |
| 10 | `DIRT` | settings | Colour of darker dirt. |
| 10 | `SOOT` | settings | Colour of soot. |
| 10 | `GREY` | settings | Colour of grey smoke. |
| 13 | `basis` | function | Finds two directions across a surface. |
| 14 | `cone` | function | Random direction spread around a given one. |
| 17 | `NS` | settings | Size of the noise pictures. |
| 17 | `field` | function | Makes a noise picture that repeats without a seam. |
| 18 | `field > rnd` | function | Random numbers that are the same every time. |
| 23 | `F` | settings | The three ready noise pictures. |
| 24 | `nz` | function | Reads the noise at a point. |
| 25 | `tex` | function | Turns numbers into a picture for the graphics card. |
| 27 | `tile` | function | Paints one puff or shape into a shared picture, with its slope for light. |
| 30 | `RING` | settings | Place of the shock ring in the soft picture. |
| 30 | `FLASH` | settings | Place of the flash in the soft picture. |
| 30 | `GRIT` | settings | Places of the flying grit in the soft picture. |
| 30 | `PUFF` | settings | How many different puffs there are. |
| 31 | `softTex` | runs once | Paints the picture with all puffs, jets, flash, grit and ring. |
| 47 | `[scarMap,scarAux]` | runs once | Paints the scratch marks a hit leaves, with their depth and heat. |
| 59 | `stainTex` | runs once | Paints the splashes for oil and blood on the ground. |
| 65 | `mat` | function | Makes a see-through effect material from two small programs. |
| 67 | `OUT` | settings | The last lines every effect program needs: brightness, colour and haze. |
| 68 | `quads` | function | Sets up a pool of flat particles that is drawn in one go. |
| 70 | `quads > m.send` | function | Tells the graphics card how many particles to draw. |
| 73 | `SPN` | settings | Most sparks and drops at once. |
| 73 | `HOT` | settings | Kind of streak: glowing spark. |
| 73 | `SAND` | settings | Kind of streak: sand. |
| 73 | `OIL` | settings | Kind of streak: oil. |
| 73 | `BLOOD` | settings | Kind of streak: blood. |
| 73 | `ZS` | settings | How many numbers one streak takes. |
| 74 | `spM` | settings | Draws the streaks. |
| 85 | `RAMP` | settings | Colours of a spark from cold to white hot. |
| 86 | `COL` | settings | Colours of sand, oil and blood streaks. |
| 87 | `streak` | function | Starts one spark or drop. |
| 88 | `stepStreaks` | function | Moves all sparks and drops on, and bounces or splashes them. |
| 101 | `SFN` | settings | Most soft puffs at once. |
| 101 | `ZF` | settings | How many numbers one puff takes. |
| 102 | `sfM` | settings | Draws the soft puffs. |
| 114 | `BILL` | settings | Puff that always faces you. |
| 114 | `FLY` | settings | Puff stretched along its flight. |
| 114 | `FLAT` | settings | Puff that lies flat on a surface. |
| 115 | `soft` | function | Starts one soft puff. |
| 117 | `puffT` | function | Picks a random puff picture. |
| 117 | `jetT` | function | Picks a random jet picture. |
| 118 | `stepSoft` | function | Moves, grows and fades all soft puffs. |
| 136 | `CHN` | settings | Most pieces of debris at once. |
| 136 | `PLATE` | settings | How many different plate pieces there are. |
| 136 | `BOLT` | settings | Number of the bolt shape. |
| 136 | `ROD` | settings | Number of the rod shape. |
| 136 | `FLAKE` | settings | Number of the paint flake shape. |
| 136 | `GLASS` | settings | Number of the glass shape. |
| 137 | `chG` | runs once | Builds the shapes of all debris pieces. |
| 137 | `chG > v` | function | Adds one corner. |
| 137 | `chG > tri` | function | Adds one triangle. |
| 138 | `chG > plate` | function | Builds one bent, jagged piece of plate. |
| 138 | `chG > plate > h` | function | How far the plate is bent at a point. |
| 140 | `chG > plate > at` | function | Places a corner on the bent plate. |
| 141 | `chG > plate > f` | function | Adds a triangle the right way round. |
| 145 | `chG > add` | function | Adds a ready-made shape to the set. |
| 150 | `pick` | function | Makes the graphics card draw only the wanted shape of the set. |
| 151 | `chMat.onBeforeCompile` | function | Gives debris its paint, bare edges and glow. |
| 157 | `piece` | function | Throws one piece of debris. |
| 160 | `stepDebris` | function | Moves debris on: falling, bouncing, coming to rest, cooling. |
| 176 | `PULL` | settings | Program lines that lift marks off the surface so they do not flicker. |
| 177 | `plane` | function | Makes a flat square. |
| 177 | `SCN` | settings | Most scratch marks on the mechs. |
| 179 | `scMat.onBeforeCompile` | function | Gives scratch marks bare metal, slope and heat. |
| 186 | `scar` | function | Leaves a scratch mark on a mech. |
| 188 | `placeScars` | function | Moves the scratch marks along with the parts they are on. |
| 191 | `S.onBeforeRender` | function | Puts the marks in place just before each picture is drawn. |
| 193 | `STN` | settings | Most stains on the ground. |
| 195 | `stMat.onBeforeCompile` | function | Gives the stains their shape and wet look. |
| 199 | `stain` | function | Leaves an oil or blood stain on the ground. |
| 201 | `stepMarks` | function | Ages the scratch marks and stains. |
| 205 | `MB` | settings | How far around you the floating dust reaches. |
| 205 | `moN` | settings | How many specks of floating dust there are. |
| 215 | `stepLights` | function | Fades the light of flashes. |
| 218 | `flash` | function | The white flash of a hit, with its light. |
| 221 | `sparks` | function | A spray of sparks in a direction. |
| 222 | `chunks` | function | Throws bits of armour in a direction. |
| 222 | `chunks > col` | function | Picks the colour of a bit. |
| 225 | `glass` | function | Throws bits of glass. |
| 226 | `ring` | function | The shock ring of a hit. |
| 227 | `puff` | function | A small cloud of dust or a given colour. |
| 229 | `VAP` | settings | Colour of vapour. |
| 230 | `EV` | settings | Scratch value for the entry effect. |
| 231 | `entry` | function | Glowing air and vapour around a mech dropping from the sky. |
| 236 | `boom` | function | The ring of air when it breaks the sound barrier. |
| 238 | `downwash` | function | Loose sand blown flat before it lands. |
| 240 | `PALE` | settings | Colour of light, thrown-up sand. |
| 241 | `wall` | function | The wall of dust a landing sends outward. |
| 242 | `haze` | function | The dust that stays in the air afterwards. |
| 244 | `slam` | function | All dust of a heavy machine hitting the ground. |
| 248 | `shake` | function | Dust shaken off the armour by a hit. |
| 255 | `impact` | function | Everything you see when a punch lands, by kind of hit. |
| 263 | `IN` | settings | Scratch value for a direction. |
| 263 | `IP` | settings | Scratch value for a place. |
| 264 | `dust` | function | Dust around a foot or a fall. |
| 270 | `burst` | function | A big explosion of sparks, armour and smoke. |
| 278 | `jet` | function | Starts a pumping jet of fluid. |
| 279 | `oil` | function | A jet of oil. |
| 280 | `blood` | function | A jet of blood with a fine mist. |
| 284 | `stepJets` | function | Keeps the jets pumping until they run dry. |
| 288 | `smoke` | function | Starts or stops smoke that follows a point. |
| 289 | `stepSmoke` | function | Lets the smoking points give off puffs. |
| 292 | `ambient` | function | Shows or hides the floating dust around the camera. |
| 294 | `update` | function | One frame of all effects. |
| 296 | `clearScars` | function | Removes all scratch marks. |
| 297 | `reset` | function | Removes every effect. |
| 299 | `warm` | function | Draws every effect once, hidden, so the first real one does not stutter. |
| 300 | `stats` | function | Counts what is in use, for testing. |

## game_sound.js

All sound. 106 entries. 28 small functions without a name are not listed; look at the entry above them.

| Line | Name | What | What it does |
|---:|---|---|---|
| 8 | `makeSound` | function | Builds the whole sound machine and hands back the list of sounds the game can play. |
| 9 | `TAU` | settings | A full circle in radians. |
| 9 | `R` | function | Random number between two values. |
| 9 | `clamp` | function | Keeps a number between two limits. |
| 10 | `num` | function | Same as clamp, but swaps in a default when it is given nonsense. |
| 11 | `MAX_VOICES` | settings | How many sounds may play at once; more are dropped. |
| 17 | `ring` | function | Adds ringing metal tones that die away to a piece of raw sound. |
| 23 | `grain` | function | Adds one short burst of noise with a pitch. |
| 25 | `norm` | function | Makes a piece of sound as loud as it may be. |
| 26 | `fadeEnd` | function | Fades out the end so it does not click. |
| 27 | `loopify` | function | Blends end into start so a piece can loop without a seam. |
| 28 | `buf` | function | Turns raw numbers into a sound the browser can play. |
| 29 | `arr` | function | Makes an empty piece of sound of so many seconds. |
| 29 | `dirty` | function | Overdrives a piece so it sounds rough. |
| 29 | `many` | function | Makes several versions of the same raw sound. |
| 32 | `plate` | function | Raw sound: a big steel plate being struck. |
| 38 | `debris` | function | Raw sound: loose parts bouncing on the ground. |
| 43 | `crunch` | function | Raw sound: metal crumpling. |
| 46 | `glass` | function | Raw sound: glass breaking. |
| 48 | `crackle` | function | Raw sound: electric crackle. |
| 50 | `slip` | function | Raw sound: metal sticking and slipping, used for tearing and groaning. |
| 56 | `wet` | function | Raw sound: something wet. |
| 62 | `impulse` | function | Makes the echo of the place, used for reverb. |
| 65 | `LF` | settings | The shape of one beat of the vocal cords. |
| 66 | `VOW` | settings | Pitches that make a voice sound like a, e, u or h. |
| 67 | `speak` | function | Makes a voice from nothing: length, pitch, vowel, breath and roughness. |
| 76 | `mix` | function | Slides one list of vowel pitches toward another. |
| 77 | `gaspBuf` | function | Makes the pilot's gasp. |
| 80 | `screamBuf` | function | Makes a pilot's scream of a given length. |
| 93 | `bake` | function | Makes all the raw sounds once, at the start. |
| 99 | `kr` | function | Tells the browser to update a control less often, to save work. |
| 100 | `gain` | function | Makes a volume knob. |
| 101 | `curve` | function | Turns a formula into a distortion curve. |
| 102 | `shaper` | function | Makes a distortion box from a formula. |
| 104 | `any` | function | Picks a random version of a raw sound, never the same twice in a row. |
| 106 | `voice` | function | Opens a channel for one sound, with volume, left/right and echo. |
| 108 | `free` | function | Closes a channel that has finished. |
| 109 | `kill` | function | Fades a playing sound out quickly and stops it. |
| 111 | `sweep` | function | Slides a pitch or filter through a list of values. |
| 113 | `run` | function | Sends a source through its filters and its volume shape, and starts it. |
| 117 | `run > src.onended` | function | Closes the channel when its last source has ended. |
| 118 | `play` | function | Plays one of the raw sounds. |
| 119 | `noise` | function | Plays a hiss. |
| 119 | `rumble` | function | Plays a low rumble. |
| 120 | `tone` | function | Plays a plain tone. |
| 122 | `duck` | function | Pushes the background sound down for a moment, so a hit stands out. |
| 126 | `sub` | function | The deep thump under a hit. |
| 127 | `crack` | function | The sharp crack at the start of a hit. |
| 129 | `clunk` | function | A short metal clunk. |
| 130 | `click` | function | A tiny click. |
| 132 | `arm` | function | The sound of an arm motor. |
| 135 | `HIT` | settings | How the four kinds of hit sound: body, head, arm and block. |
| 136 | `impact` | function | Builds the sound of a punch landing, from strength, kind and side. |
| 137 | `impact > j` | function | Small random change, so no two hits are the same. |
| 155 | `lightBoot` | function | The start-up sound of the light mech. |
| 167 | `S` | settings | All sounds the game can ask for by name. |
| 168 | `S.boot` | function | Start-up sound of the mech you sit in. |
| 186 | `S.stopBoot` | function | Cuts the start-up sound short when you skip it. |
| 187 | `S.step` | function | A footstep. |
| 191 | `S.swing` | function | A punch or limb moving through the air. |
| 194 | `S.hit` | function | A punch landing. |
| 196 | `S.parry` | function | A perfectly timed block. |
| 198 | `S.hurt` | function | You being hit, heard from inside. |
| 204 | `S.spark` | function | Sparks and electric crackle. |
| 207 | `S.debris` | function | Parts falling to the ground. |
| 208 | `S.vent` | function | Steam being let out. |
| 210 | `S.ramshot` | function | **no sentence yet** |
| 216 | `S.brace` | function | **no sentence yet** |
| 221 | `S.snap` | function | A part breaking. |
| 222 | `S.warn` | function | The alarm. |
| 223 | `S.telegraph` | function | The warning sound before an enemy attack. |
| 225 | `S.stagger` | function | A machine reeling after its attack was thrown back. |
| 229 | `S.grab` | function | A metal hand closing. |
| 231 | `S.tear` | function | Metal being torn for a number of seconds. |
| 234 | `S.rip` | function | The moment something tears off. |
| 236 | `S.gasp` | function | The pilot gasping over the radio. |
| 237 | `S.scream` | function | The pilot screaming over the radio. |
| 238 | `S.struggle` | function | The pilot struggling in the fist. |
| 239 | `S.squish` | function | The pilot being crushed. |
| 243 | `S.drop` | function | The pilot's body hitting the ground. |
| 244 | `S.fall` | function | A whole mech toppling over. |
| 250 | `S.incoming` | function | Something heavy falling toward you. |
| 254 | `S.touchdown` | function | A mech landing. |
| 258 | `S.down` | function | Your machine losing power. |
| 261 | `S.win` | function | The brass sound for a won round. |
| 261 | `S.win > brass` | function | One brass note. |
| 263 | `S.click` | function | A button or switch. |
| 266 | `radio` | function | Plays a voice as if it came over a radio. |
| 269 | `makeBed` | function | Builds the constant background sound of the cockpit. |
| 269 | `makeBed > lp` | function | Makes a filter. |
| 270 | `makeBed > osc` | function | Makes a tone that never stops. |
| 271 | `makeBed > loop` | function | Plays a raw sound round and round. |
| 271 | `makeBed > chain` | function | Connects several boxes in a row. |
| 276 | `to` | function | Slides a control smoothly to a new value. |
| 278 | `hum` | function | Sets the engine hum from speed and load, every frame. |
| 282 | `servo` | function | Sets the whine of the turning motors. |
| 286 | `start` | function | Switches sound on: opens the audio, makes the raw sounds, builds the path to the speakers. |
| 295 | `safe` | function | Wraps a sound so that an error in it can never stop the game. |
| 296 | `setVol` | function | Applies the volume or mute setting. |
| 298 | `api` | settings | What the game gets: start, mute, volume, pause and all sounds. |
| 298 | `api.ready` | function | Says whether sound is running. |
| 298 | `api.nodes` | function | Counts the sound parts in use, for testing. |
| 299 | `api.start` | function | Starts sound, or wakes it up again. |
| 300 | `api.mute` | function | Turns sound off or on. |
| 300 | `api.volume` | function | Sets the volume from 0 to 1. |
| 301 | `api.pause` | function | Holds all sound while the game is paused. |
