// The state and the rules: the rain, the typing, the scoring, the lives.
// A tile is { letter, gold, wild, y, falling, used, id }. Stacked tiles sit in one of
// seven columns (bottom-up arrays); a falling tile has a y above its column's stack.
import { BOARD, COMBO_MAX, LIVES, LETTER_FREQ, LETTER_VALUES, LEVEL, MIN_WORD, RAIN, SCORE, STEP } from './config.js';
import { pick } from './random.js';
import { isWord } from './words.js';

export const EVENT_NONE = 0;
export const EVENT_WORD = 1;
export const EVENT_BAD = 2;
export const EVENT_OVERFLOW = 4;
export const EVENT_OVER = 8;
export const EVENT_LEVEL = 16;

export function createWorld(random) {
  let nextId = 1;
  const state = {
    columns: [[], [], [], [], [], [], []],
    falling: [],
    typed: [],
    score: 0,
    combo: 1,
    wordsFound: 0,
    bestWord: '',
    bestWordScore: 0,
    lives: LIVES,
    level: 1,
    elapsed: 0,
    spawnIn: 1.0,
    message: '',
    messageKind: '',
    messageUntil: 0,
    flash: 0,
    flashColumn: -1,
    particles: [],
    over: false,
    started: false,
  };

  function level() {
    return Math.min(LEVEL.max, 1 + Math.floor(state.wordsFound / LEVEL.wordsPerLevel));
  }

  function spawnInterval() {
    return Math.max(RAIN.intervalMin, RAIN.intervalStart - RAIN.intervalPerLevel * (state.level - 1));
  }

  function fallSpeed() {
    return RAIN.fallStart + RAIN.fallPerLevel * (state.level - 1);
  }

  function makeTile(column) {
    const roll = random();
    const wild = roll < RAIN.wildChance;
    const gold = !wild && roll < RAIN.wildChance + RAIN.goldChance;
    const letter = wild ? '★' : pick(random, LETTER_FREQ);
    return {
      id: nextId++,
      letter,
      gold,
      wild,
      column,
      y: BOARD.y - BOARD.tileH - 8,
      falling: true,
      used: false,
    };
  }

  function say(text, kind, seconds) {
    state.message = text;
    state.messageKind = kind;
    state.messageUntil = state.elapsed + seconds;
  }

  function burst(tiles, color) {
    for (const tile of tiles) {
      const cx = BOARD.x + tile.column * (BOARD.tileW + BOARD.gap) + BOARD.tileW / 2;
      const cy = tileY(tile);
      for (let i = 0; i < 10; i++) {
        state.particles.push({
          x: cx, y: cy,
          vx: (random() - 0.5) * 360, vy: -random() * 260,
          life: 0.55 + random() * 0.3, age: 0, color,
        });
      }
    }
  }

  /** A tile's screen y: stacked tiles rest on the tray floor, falling ones slide down. */
  function tileY(tile) {
    if (tile.falling) return tile.y;
    const row = state.columns[tile.column].indexOf(tile);
    return BOARD.y + (BOARD.rows - 1 - row) * (BOARD.tileH + BOARD.gap);
  }

  /** Free tiles on the board (stacked, not yet typed) carrying `letter`; wilds count separately. */
  function freeTiles(letter) {
    const found = [];
    for (let c = 0; c < BOARD.cols; c++) {
      for (const tile of state.columns[c]) {
        if (!tile.used && !tile.wild && tile.letter === letter) found.push(tile);
      }
    }
    return found;
  }

  function freeWilds() {
    const found = [];
    for (let c = 0; c < BOARD.cols; c++) {
      for (const tile of state.columns[c]) {
        if (!tile.used && tile.wild) found.push(tile);
      }
    }
    return found;
  }

  /** The typed word as a string, from the letters the player claimed. */
  function typedWord() {
    return state.typed.map((entry) => entry.letter).join('');
  }

  /** Claim one tile for `letter`: a matching tile if there is one, else a wild tile. */
  function claimTile(letter) {
    const matches = freeTiles(letter);
    if (matches.length > 0) {
      // Prefer the tile in the tallest stack: clearing there helps the most.
      matches.sort((a, b) => state.columns[b.column].length - state.columns[a.column].length);
      return { tile: matches[0], letter };
    }
    const wilds = freeWilds();
    if (wilds.length > 0) return { tile: wilds[0], letter };
    return null;
  }

  function typeLetter(letter) {
    if (state.over) return false;
    const claim = claimTile(letter);
    if (!claim) return false;
    claim.tile.used = true;
    state.typed.push(claim);
    return true;
  }

  function typeTile(tile) {
    if (state.over || tile.used || tile.falling) return false;
    if (tile.wild) {
      say('★ is wild — type a letter to use it', 'info', 1.6);
      return false;
    }
    tile.used = true;
    state.typed.push({ tile, letter: tile.letter });
    return true;
  }

  function backspace() {
    const entry = state.typed.pop();
    if (entry) entry.tile.used = false;
    return entry !== undefined;
  }

  function clearTyped() {
    for (const entry of state.typed) entry.tile.used = false;
    state.typed.length = 0;
  }

  function wordScore(entries) {
    let base = 0;
    for (const entry of entries) {
      let value = LETTER_VALUES[entry.letter] ?? 1;
      if (entry.tile.gold) value *= 2;
      base += value;
    }
    return base + SCORE.lengthBonusPerExtra * Math.max(0, entries.length - 2);
  }

  function submit() {
    if (state.over) return EVENT_NONE;
    const word = typedWord();
    if (word.length < MIN_WORD) {
      if (word.length > 0) say(`"${word}" is too short — 3 letters or more`, 'bad', 1.6);
      return EVENT_NONE;
    }
    if (!isWord(word)) {
      clearTyped();
      state.combo = 1;
      say(`"${word}" is not a word — combo lost`, 'bad', 1.8);
      return EVENT_BAD;
    }
    const entries = state.typed.slice();
    const points = wordScore(entries) * state.combo;
    const tiles = entries.map((entry) => entry.tile);
    burst(tiles, '#7fe0a8');
    for (const tile of tiles) {
      const column = state.columns[tile.column];
      const at = column.indexOf(tile);
      if (at !== -1) column.splice(at, 1);
    }
    state.typed.length = 0;
    state.score += points;
    state.wordsFound += 1;
    if (points > state.bestWordScore) {
      state.bestWordScore = points;
      state.bestWord = word;
    }
    const leveled = level() > state.level;
    state.level = level();
    const gained = state.combo;
    state.combo = Math.min(COMBO_MAX, state.combo + 1);
    const goldNote = entries.some((entry) => entry.tile.gold) ? ' ★ gold!' : '';
    say(`+${points}  "${word}"${gained > 1 ? `  ×${gained}` : ''}${goldNote}`, 'good', 1.8);
    return EVENT_WORD | (leveled ? EVENT_LEVEL : 0);
  }

  function overflow(column) {
    state.lives -= 1;
    state.flash = 0.6;
    state.flashColumn = column;
    const stack = state.columns[column];
    stack.splice(Math.max(0, stack.length - 3), 3);
    clearTyped();
    state.combo = 1;
    if (state.lives <= 0) {
      state.over = true;
      say('The rain won this round', 'bad', 99);
      return EVENT_OVERFLOW | EVENT_OVER;
    }
    say(`Column ${column + 1} overflowed — a life lost!`, 'bad', 2.0);
    return EVENT_OVERFLOW;
  }

  function step(dt, rain) {
    if (state.over) return EVENT_NONE;
    let events = EVENT_NONE;
    state.elapsed += dt;

    // Rain: one tile per interval into a random column, unless the game just started
    // and the player has not typed yet — the board still fills, that is the game.
    if (rain) {
      state.spawnIn -= dt;
      if (state.spawnIn <= 0) {
        state.spawnIn += spawnInterval();
        const column = Math.floor(random() * BOARD.cols);
        if (state.columns[column].length >= BOARD.rows) {
          events |= overflow(column);
        } else {
          state.falling.push(makeTile(column));
        }
      }
    }

    // Falling tiles slide down and land on their column's stack.
    const speed = fallSpeed();
    for (let i = state.falling.length - 1; i >= 0; i--) {
      const tile = state.falling[i];
      tile.y += speed * dt;
      const rest = BOARD.y + (BOARD.rows - 1 - state.columns[tile.column].length) * (BOARD.tileH + BOARD.gap);
      if (tile.y >= rest) {
        tile.y = rest;
        tile.falling = false;
        state.columns[tile.column].push(tile);
        state.falling.splice(i, 1);
      }
    }

    // Particles fade.
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      if (p.age >= p.life) state.particles.splice(i, 1);
    }
    if (state.flash > 0) state.flash -= dt;
    if (state.message && state.elapsed > state.messageUntil) state.message = '';
    return events;
  }

  /** The stacked tile under a point in logical field coordinates, if any. */
  function tileAtPoint(x, y) {
    for (let c = 0; c < BOARD.cols; c++) {
      const left = BOARD.x + c * (BOARD.tileW + BOARD.gap);
      if (x < left || x > left + BOARD.tileW) continue;
      for (const tile of state.columns[c]) {
        const top = tileY(tile);
        if (y >= top && y <= top + BOARD.tileH) return tile;
      }
    }
    return null;
  }

  function reset() {
    state.columns = [[], [], [], [], [], [], []];
    state.falling.length = 0;
    state.typed.length = 0;
    state.particles.length = 0;
    state.score = 0;
    state.combo = 1;
    state.wordsFound = 0;
    state.bestWord = '';
    state.bestWordScore = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.spawnIn = 1.0;
    state.message = '';
    state.messageKind = '';
    state.messageUntil = 0;
    state.flash = 0;
    state.flashColumn = -1;
    state.over = false;
    state.started = false;
    nextId = 1;
  }

  return {
    state,
    step,
    reset,
    typeLetter,
    typeTile,
    backspace,
    submit,
    clearTyped,
    typedWord,
    tileY,
    tileAtPoint,
    freeTiles,
    STEP,
  };
}
