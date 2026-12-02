// Every tuning number and colour in one place. The playfield is a fixed 1280x480 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 480 };

// The board: 7 columns, 8 rows of tiles. Tiles fall from above the tray and stack up;
// a column that is full when the next tile arrives overflows and costs a life.
export const BOARD = { x: 28, y: 66, cols: 7, rows: 8, tileW: 92, tileH: 44, gap: 6 };

// The side panel with the word, the score and the how-to.
export const PANEL = { x: 742, y: 66, w: 510, h: 394 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LIVES = 3;

/** Rain: one tile per interval, into a random column. Faster and heavier as levels rise. */
export const RAIN = {
  intervalStart: 1.15,
  intervalPerLevel: 0.08,
  intervalMin: 0.45,
  fallStart: 260,
  fallPerLevel: 28,
  goldChance: 0.08,
  wildChance: 0.04,
};

/** A level every WORDS_PER_LEVEL words found; speeds and spawn rates stop growing at MAX_LEVEL. */
export const LEVEL = { wordsPerLevel: 6, max: 10 };

/** Words shorter than this never score. */
export const MIN_WORD = 3;

/** Combo: each valid word in a row without a miss raises the multiplier, up to COMBO_MAX. */
export const COMBO_MAX = 5;

/** Score: each letter pays its value (gold doubles it), plus a length bonus, all times combo. */
export const SCORE = { lengthBonusPerExtra: 5 };

/** Scrabble-style letter values, used for scoring only. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** How often each letter rains, roughly English frequency. */
export const LETTER_FREQ =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export const PALETTE = {
  backdrop: '#12172b',
  board: '#1c2547',
  boardEdge: '#2c3a6b',
  panel: '#1a2140',
  panelEdge: '#2c3a6b',
  header: '#f5e9c9',
  title: '#ffd94d',
  text: '#eef1f5',
  muted: '#9aa5c4',
  tile: '#f5e9c9',
  tileInk: '#232a45',
  tileUsed: '#7fe0a8',
  gold: '#ffc93c',
  goldInk: '#4a2f00',
  wild: '#b388ff',
  wildInk: '#2a1150',
  danger: '#ff5d5d',
  combo: '#ff9f43',
  good: '#7fe0a8',
  bad: '#ff7b7b',
  word: '#ffffff',
  chip: '#2c3a6b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-cascade.best';
