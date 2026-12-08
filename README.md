[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/imart2/neon-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/imart2/neon-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Neon Cup — CYAN vs MAGENTA

A complete, original 2D soccer game for the make.fun bounty
[“Make the best soccer game”](https://make.fun/bounty/best-soccer-game-20261207-1600) (best-soccer-game-20261207-1600).
It runs offline in a desktop browser from static files, with no network
request, no library and no build step.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any
static server). Click **Kick off** or press Enter.

- **Move:** WASD or arrow keys — you control the cyan outfield player
  nearest the ball (yellow ring). Control switches automatically.
- **Sprint:** hold Shift — drains stamina (green ring around your player),
  walk to recharge.
- **Pass:** Space — passes to the best-placed teammate in your move direction;
  a gold ring marks the receiver.
- **Shoot:** click the mouse — shoots toward the click point. A dashed aim
  guide shows where the shot is going while you line it up, and lingers
  briefly after the shot. Long shots rise.
- **Mute:** M.

## The match

- 5-a-side, 2-minute match. CYAN attacks right, MAGENTA attacks left.
- Goalkeepers track the ball and dive at close, fast shots.
- Magenta AI presses the ball carrier, holds defensive shape, supports
  its ball carrier, slips a pass to an open teammate when pressed, and
  shoots inside range.
- After a goal the crowd jumps, confetti rains, the scorers celebrate,
  a GOAL banner shows, and the conceding team kicks off again.
- At 0:00 the whistle blows, the FULL TIME overlay shows the result,
  and Play again restarts.
- The scoreboard shows the score and the clock; the bar below it shows
  possession, sprint stamina, and the shots count for both teams.

## What is in the game

- `game/index.html` — page, scoreboard, clock, stamina, event log.
- `game/style.css` — the neon look.
- `game/src/config.js` — every tunable number (pitch, speeds, stamina).
- `game/src/world.js` — match state: teams, formations, ball, score, clock.
- `game/src/input.js` — keyboard + mouse, one intent per frame.
- `game/src/ai.js` — pressing, support runs, goalkeeping, AI shooting,
  and `aiPassDecision`: a pressed carrier passes to an open teammate.
- `game/src/physics.js` — ball and player movement, kicks, goal detection.
- `game/src/render.js` — pitch, stands and crowd, corner flags, goal nets,
  player kits, the ball, the aim guide, pass marker and goal confetti.
- `game/src/audio.js` — sounds synthesised with WebAudio, no audio files.
- `game/src/main.js` — the loop, goals, clock, HUD, overlays, shot states.

Screenshot scenes (`?shot=kickoff|play|goal|end`) set up deterministic
states of the same live game for the 3–4 screenshots.

## Hand-in

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`
(the kit's copy, unchanged). `LICENSE` is MIT.

Local check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
