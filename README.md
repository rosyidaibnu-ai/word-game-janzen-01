# WORD CASCADE — Catch Words Out of Falling Rain

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rosyidaibnu-ai/word-game-janzen-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rosyidaibnu-ai/word-game-janzen-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original word game for make.fun's **"Build a Word Game People Want to Play"**
bounty ($100 in USDC, top 10 paid). Letters rain into a seven-column tray, and you
catch real words out of the falling rain before a column fills to the danger line.

## The twist

The board never sits still. In most word games the letters wait for you — here they
fall. Every word you type is a race against the rain: the letters you need may be
buried under the next drop, and a column that fills to the red danger line costs a
life. So you are always choosing: grab the quick three-letter word now, or reach for
the longer word while its letters are still on top?

## How to play

- **Type letters** — spell a real word (3+ letters) from the letters on the board.
  Each letter you type lights up a matching tile. You can also **click a tile** to
  claim its letter.
- **Enter** — score the word. **Backspace** — undo the last letter.
- **Gold tiles pay double** — a tile marked ×2 doubles its letter value.
- **★ is wild** — a purple star tile stands for any letter you type.
- **Combo** — every word in a row without a miss raises your multiplier, up to ×5.
  One non-word resets it.
- **3 lives** — when a column fills to the danger line, the next tile into it costs
  a life and clears the top of the column. Lose all three and the rain wins.
- **Levels** — every 6 words the rain falls faster and more often.
- **P** — pause, **R** — restart, **Space** — start.

Scoring: each letter pays its Scrabble-style value, plus a bonus for longer words,
all times your combo. Your best word and best score are shown on the side panel.

## Play it

Serve `game/` with any static server and open `index.html` — it plays with no
network request. For local playtesting: `node serve.ts`, then
http://localhost:8080.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — all tuning numbers, colours and letter values
- `game/src/random.js` — seeded generator (fixed seeds replay)
- `game/src/words.js` — the dictionary the game accepts
- `game/src/world.js` — state: the rain, the typing, the scoring, the lives
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — canvas drawing, HUD, title / pause / game-over screens
- `game/src/shots.js` — deterministic screenshot scenes (autopilot plays the
  real rules from a fixed seed)
- `game/src/main.js` — boot and the one loop
- `main.ts` — the hand-in program (copies `game/` + `screenshots/` to
  `/output`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
