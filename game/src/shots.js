// The screenshot scenes behind ?shot=start|play|combo|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (scan the dictionary for the longest word the board can spell, type it, score it), so the
// frame is what a short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_NONE, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { WORDS } from './words.js';

const START_SECONDS = 9;
const PLAY_RAIN_SECONDS = 30;
const PLAY_WORDS = 2;
const COMBO_RAIN_SECONDS = 30;
const COMBO_PLAY_SECONDS = 30;
const END_PLAY_SECONDS = 40;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** Can the board spell `word` right now? Counts free tiles and wilds, reserving as it goes. */
function canSpell(world, word) {
  const reserved = new Set();
  let wilds = 0;
  for (const column of world.state.columns) {
    for (const tile of column) if (!tile.used && tile.wild) wilds += 1;
  }
  for (const letter of word) {
    const free = world.freeTiles(letter).filter((tile) => !reserved.has(tile.id));
    if (free.length > 0) {
      reserved.add(free[0].id);
    } else if (wilds > 0) {
      wilds -= 1;
    } else {
      return false;
    }
  }
  return true;
}

/** The longest word the board can spell now (3 to 6 letters; longer first). */
function findWord(world) {
  let best = null;
  for (const word of WORDS) {
    if (word.length < 3 || word.length > 6) continue;
    if (best !== null && word.length <= best.length) continue;
    if (canSpell(world, word)) best = word;
  }
  return best;
}

/** Type a whole word through the real input path, then score it. */
function playWord(world, word) {
  for (const letter of word) {
    if (!world.typeLetter(letter)) {
      while (world.backspace()) { /* release the partial word */ }
      return EVENT_NONE;
    }
  }
  return world.submit();
}

/** Let the rain fall for `seconds` with nobody typing: the board fills up. */
function rainOnly(world, seconds) {
  for (let t = 0; t < seconds; t += SAMPLE) {
    if (world.step(SAMPLE, true) & EVENT_OVER) return true;
  }
  return world.state.over;
}

/** Play forward for `seconds`, the autopilot scoring a word whenever it can. */
function autoplay(world, seconds) {
  let tryIn = 0.4;
  for (let t = 0; t < seconds; t += SAMPLE) {
    const events = world.step(SAMPLE, true);
    if (events & EVENT_OVER) return true;
    tryIn -= SAMPLE;
    if (tryIn <= 0) {
      tryIn = 1.2;
      const word = findWord(world);
      if (word) playWord(world, word);
    }
  }
  return world.state.over;
}

/**
 * Set `world` to the named scene (start, play, combo or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'combo' && name !== 'end') {
    for (let t = 0; t < START_SECONDS; t += SAMPLE) world.step(SAMPLE, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // Scores a few words first, then stops typing: the rain fills the tray until lives run out.
    autoplay(world, END_PLAY_SECONDS);
    for (let t = 0; t < END_LIMIT_SECONDS; t += SAMPLE) {
      if (world.step(SAMPLE, true) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  if (name === 'combo') {
    // A full board, then a scoring run, then the longest word held unsubmitted over a high combo.
    rainOnly(world, COMBO_RAIN_SECONDS);
    autoplay(world, COMBO_PLAY_SECONDS);
    for (let t = 0; t < 30; t += SAMPLE) {
      world.step(SAMPLE, true);
      const word = findWord(world);
      if (word) {
        for (const letter of word) world.typeLetter(letter);
        break;
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // Play: the rain fills the board first, then a few words are scored — a busy mid-game frame.
  rainOnly(world, PLAY_RAIN_SECONDS);
  for (let n = 0; n < PLAY_WORDS; n++) {
    const word = findWord(world);
    if (word) playWord(world, word);
    rainOnly(world, 0.8);
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
