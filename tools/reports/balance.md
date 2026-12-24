# Balance: what the numbers say

Made by `node tools/balance.js` (build the game first). Running it again gives slightly other numbers: with 100 rounds a share can be off by about 10 points either way, with 50 tries by about 14.

"First" is the first mech, "light" the light one. The one named first is you.

## Fights

100 rounds for each pairing, as 20 series of rounds 1 to 5. After a win you are partly repaired, as in the game. After a loss you start the next round whole.

| You against enemy | Rounds won | Average length | Your armour left, when you won | Your grabs that tore an arm off | Enemy grabs that tore your arm off |
| --- | --- | --- | --- | --- | --- |
| first against first | 100 of 100 | 26 s | 73% | 40 of 130 | 0 of 19 |
| first against light | 100 of 100 | 16 s | 70% | 1 of 2 | 0 of 3 |
| light against first | 52 of 100 | 36 s | 28% | 20 of 184 | 0 of 46 |
| light against light | 60 of 100 | 21 s | 21% | 1 of 6 | 0 of 13 |

Rounds won, by round number:

| You against enemy | Round 1 | Round 2 | Round 3 | Round 4 | Round 5 |
| --- | --- | --- | --- | --- | --- |
| first against first | 20 of 20 | 20 of 20 | 20 of 20 | 20 of 20 | 20 of 20 |
| first against light | 20 of 20 | 20 of 20 | 20 of 20 | 20 of 20 | 20 of 20 |
| light against first | 20 of 20 | 15 of 20 | 7 of 20 | 6 of 20 | 4 of 20 |
| light against light | 20 of 20 | 16 of 20 | 8 of 20 | 9 of 20 | 7 of 20 |

**How the bot plays.** It walks up, throws a normal left or right punch every .25 to .75 s, and presses Shift for 60% of the enemy's punches. For the first mech that is a block; the light mech cannot block, there it is a sprint. It grabs an arm when the game shows the E, and clicks 6 times a second in every grab. It never dashes, aims low, or uses heavy punches, the jet slam or the Gutline. So these numbers compare the pairings with each other. They do not say how hard the game is for a person.

## Tearing off the enemy's arm

How often you win, 50 tries each (`armOdds`). The arm's state is in the second column; "stunned" is when the enemy is dazed.

| You against enemy | The enemy's arm | 3 clicks/s | 5 clicks/s | 7 clicks/s | 9 clicks/s |
| --- | --- | --- | --- | --- | --- |
| first against first | whole | 0% | 0% | 0% | 86% |
| first against first | at 40% | 0% | 0% | 84% | 100% |
| first against first | broken | 0% | 70% | 100% | 100% |
| first against first | stunned, whole | 0% | 0% | 10% | 100% |
| first against first | stunned, at 40% | 0% | 4% | 98% | 100% |
| first against first | stunned, broken | 0% | 92% | 100% | 100% |
| first against light | whole | 0% | 0% | 0% | 86% |
| first against light | at 40% | 0% | 0% | 94% | 100% |
| first against light | broken | 0% | 58% | 100% | 100% |
| first against light | stunned, whole | 0% | 0% | 6% | 100% |
| first against light | stunned, at 40% | 0% | 0% | 100% | 100% |
| first against light | stunned, broken | 0% | 94% | 100% | 100% |
| light against first | whole | 0% | 0% | 0% | 10% |
| light against first | at 40% | 0% | 0% | 2% | 100% |
| light against first | broken | 0% | 2% | 92% | 100% |
| light against first | stunned, whole | 0% | 0% | 0% | 30% |
| light against first | stunned, at 40% | 0% | 0% | 30% | 100% |
| light against first | stunned, broken | 0% | 4% | 100% | 100% |
| light against light | whole | 0% | 0% | 0% | 14% |
| light against light | at 40% | 0% | 0% | 4% | 98% |
| light against light | broken | 0% | 0% | 84% | 100% |
| light against light | stunned, whole | 0% | 0% | 0% | 38% |
| light against light | stunned, at 40% | 0% | 0% | 16% | 98% |
| light against light | stunned, broken | 0% | 6% | 98% | 100% |

## Keeping your own arm

How often the enemy's leap ends with your arm still on, 50 tries each (`snatchOdds`), leaps that miss included.

| You against enemy | Your arm | 3 clicks/s | 5 clicks/s | 7 clicks/s | 9 clicks/s |
| --- | --- | --- | --- | --- | --- |
| first against first | whole | 100% | 100% | 100% | 100% |
| first against first | at 40% | 0% | 100% | 100% | 100% |
| first against first | broken | 0% | 28% | 100% | 100% |
| first against light | whole | 100% | 100% | 100% | 100% |
| first against light | at 40% | 100% | 100% | 100% | 100% |
| first against light | broken | 0% | 100% | 100% | 100% |
| light against first | whole | 100% | 100% | 100% | 100% |
| light against first | at 40% | 0% | 100% | 100% | 100% |
| light against first | broken | 0% | 20% | 100% | 100% |
| light against light | whole | 100% | 100% | 100% | 100% |
| light against light | at 40% | 100% | 100% | 100% | 100% |
| light against light | broken | 0% | 100% | 100% | 100% |
