// Drawing only: the world's state and the current screen in, pixels out. The 1280x480
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat colours, rounded tiles, canvas text for the HUD and the panels.
import { BOARD, FIELD, FONT, LIVES, PALETTE, PANEL } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Tile face colours by letter family, so the board reads as a lively rain of letters. */
const LETTER_HUES = {
  A: '#ffd166', E: '#ffd166', I: '#ffd166', O: '#ffd166', U: '#ffd166',
  T: '#8ecae6', N: '#8ecae6', S: '#8ecae6', R: '#8ecae6', H: '#8ecae6', L: '#8ecae6', D: '#8ecae6',
  C: '#90be6d', M: '#90be6d', P: '#90be6d', F: '#90be6d', B: '#90be6d', G: '#90be6d', W: '#90be6d', Y: '#90be6d',
  K: '#f28482', V: '#f28482', J: '#f28482', X: '#f28482', Q: '#f28482', Z: '#f28482',
};

function roundRect(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function tileRect(column, rowFromTop) {
    return {
      x: BOARD.x + column * (BOARD.tileW + BOARD.gap),
      y: BOARD.y + rowFromTop * (BOARD.tileH + BOARD.gap),
    };
  }

  function drawTile(tile, x, y) {
    const w = BOARD.tileW;
    const h = BOARD.tileH;
    if (tile.wild) {
      context.fillStyle = PALETTE.wild;
    } else if (tile.gold) {
      context.fillStyle = PALETTE.gold;
    } else {
      context.fillStyle = LETTER_HUES[tile.letter] ?? PALETTE.tile;
    }
    roundRect(context, x, y, w, h, 9);
    context.fill();
    if (tile.used) {
      context.strokeStyle = PALETTE.tileUsed;
      context.lineWidth = 4;
      roundRect(context, x + 2, y + 2, w - 4, h - 4, 7);
      context.stroke();
    } else if (tile.gold) {
      context.strokeStyle = '#fff3c4';
      context.lineWidth = 2;
      roundRect(context, x + 2, y + 2, w - 4, h - 4, 7);
      context.stroke();
    }
    const ink = tile.wild ? PALETTE.wildInk : tile.gold ? PALETTE.goldInk : PALETTE.tileInk;
    text(tile.wild ? '★' : tile.letter, x + w / 2, y + h / 2 + 11, 28, ink, 'center', true);
    if (tile.gold) text('×2', x + w - 8, y + 15, 11, PALETTE.goldInk, 'right', true);
    if (tile.used) text('✓', x + 8, y + 15, 12, '#1d7a4a', 'left', true);
  }

  function drawBoard(state, tileYOf) {
    context.fillStyle = PALETTE.board;
    roundRect(context, BOARD.x - 10, BOARD.y - 10, BOARD.cols * (BOARD.tileW + BOARD.gap) - BOARD.gap + 20, BOARD.rows * (BOARD.tileH + BOARD.gap) - BOARD.gap + 20, 12);
    context.fill();
    // The danger line: a stack touching it is one tile from overflowing.
    context.strokeStyle = PALETTE.danger;
    context.lineWidth = 2;
    context.setLineDash([8, 6]);
    context.beginPath();
    context.moveTo(BOARD.x - 4, BOARD.y - 4);
    context.lineTo(BOARD.x + BOARD.cols * (BOARD.tileW + BOARD.gap) - BOARD.gap + 4, BOARD.y - 4);
    context.stroke();
    context.setLineDash([]);
    text('DANGER LINE', BOARD.x + BOARD.cols * (BOARD.tileW + BOARD.gap) - BOARD.gap, BOARD.y - 12, 11, PALETTE.danger, 'right', true);

    for (let c = 0; c < BOARD.cols; c++) {
      for (const tile of state.columns[c]) {
        const pos = tileRect(c, BOARD.rows - 1 - state.columns[c].indexOf(tile));
        drawTile(tile, pos.x, pos.y);
      }
    }
    for (const tile of state.falling) {
      const x = BOARD.x + tile.column * (BOARD.tileW + BOARD.gap);
      drawTile(tile, x, tile.y);
    }
    // Overflow flash on the column that just cost a life.
    if (state.flash > 0 && state.flashColumn >= 0) {
      context.fillStyle = `rgba(255, 93, 93, ${Math.min(0.45, state.flash)})`;
      const x = BOARD.x + state.flashColumn * (BOARD.tileW + BOARD.gap);
      roundRect(context, x - 2, BOARD.y - 6, BOARD.tileW + 4, BOARD.rows * (BOARD.tileH + BOARD.gap) - BOARD.gap + 12, 10);
      context.fill();
    }
    // Particles from cleared words.
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, 1 - p.age / p.life);
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, 4, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawPanel(state, best) {
    context.fillStyle = PALETTE.panel;
    roundRect(context, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(context, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
    context.stroke();

    const x = PANEL.x + 22;
    text('YOUR WORD — type it, Enter to score', x, PANEL.y + 30, 13, PALETTE.muted, 'left', true);
    // The current word as big letter chips; empty slots show the hint.
    const word = state.typed.map((entry) => entry.letter).join('');
    const chipY = PANEL.y + 46;
    const chipW = 40;
    for (let i = 0; i < 10; i++) {
      const cx = x + i * (chipW + 5);
      context.fillStyle = i < word.length ? PALETTE.chip : '#232c52';
      roundRect(context, cx, chipY, chipW, 48, 8);
      context.fill();
      if (i < word.length) {
        const entry = state.typed[i];
        const color = entry.tile.gold ? PALETTE.gold : entry.tile.wild ? PALETTE.wild : PALETTE.word;
        text(word[i], cx + chipW / 2, chipY + 34, 26, color, 'center', true);
      }
    }
    if (word.length === 0) {
      text('type letters from the board…', x, chipY + 36, 16, PALETTE.muted, 'left');
    }
    text('Enter = score it    Backspace = undo', x, chipY + 76, 12, PALETTE.muted);

    const rowY = PANEL.y + 176;
    text('SCORE', x, rowY, 13, PALETTE.muted, 'left', true);
    text(String(state.score), x, rowY + 44, 44, PALETTE.header, 'left', true);
    if (state.combo > 1) {
      const label = `COMBO ×${state.combo}`;
      const w = 118;
      context.fillStyle = PALETTE.combo;
      roundRect(context, x + 210, rowY + 8, w, 34, 17);
      context.fill();
      text(label, x + 210 + w / 2, rowY + 31, 17, '#241503', 'center', true);
    }
    text(`BEST  ${best}`, x + 348, rowY + 44, 15, PALETTE.muted, 'left', true);

    const statsY = PANEL.y + 244;
    text(`WORDS  ${state.wordsFound}`, x, statsY, 15, PALETTE.text, 'left', true);
    text(`BEST WORD  ${state.bestWord || '—'}${state.bestWordScore ? `  (+${state.bestWordScore})` : ''}`, x + 150, statsY, 15, PALETTE.text, 'left', true);
    const howY = PANEL.y + 282;
    context.strokeStyle = PALETTE.panelEdge;
    context.beginPath();
    context.moveTo(x, howY);
    context.lineTo(PANEL.x + PANEL.w - 22, howY);
    context.stroke();
    text('HOW IT WORKS', x, howY + 26, 13, PALETTE.title, 'left', true);
    text('Letters rain into the tray. Type a real word (3+ letters)', x, howY + 50, 14, PALETTE.text);
    text('from the letters on the board — gold tiles pay ×2, ★ is wild.', x, howY + 72, 14, PALETTE.text);
    text('A full column costs a life. Chain words to raise your combo.', x, howY + 94, 14, PALETTE.text);

    // Feedback message under the board, centred.
    if (state.message) {
      const color = state.messageKind === 'good' ? PALETTE.good : state.messageKind === 'bad' ? PALETTE.bad : PALETTE.muted;
      text(state.message, FIELD.width / 2, FIELD.height - 4, 17, color, 'center', true);
    }
  }

  function drawHeader(state) {
    text('WORD CASCADE', 28, 40, 30, PALETTE.title, 'left', true);
    text('catch words out of falling rain', 268, 40, 16, PALETTE.muted, 'left');
    text(`LEVEL ${state.level}`, 1000, 40, 16, PALETTE.text, 'left', true);
    for (let i = 0; i < LIVES; i++) {
      const x = 1130 + i * 34;
      context.fillStyle = i < state.lives ? '#ff6b81' : '#3a4468';
      context.beginPath();
      context.arc(x + 8, 30, 9, 0, Math.PI * 2);
      context.arc(x + 22, 30, 9, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(x - 1, 34);
      context.lineTo(x + 31, 34);
      context.lineTo(x + 15, 50);
      context.closePath();
      context.fill();
    }
    text('LIVES', 1085, 26, 11, PALETTE.muted, 'right', true);
  }

  function drawOverlay(title, lines, prompt, accent) {
    context.fillStyle = 'rgba(10, 13, 28, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 760;
    const x = (FIELD.width - w) / 2;
    const h = 130 + lines.length * 30;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, w, h, 14);
    context.fill();
    context.strokeStyle = accent;
    context.lineWidth = 3;
    roundRect(context, x, y, w, h, 14);
    context.stroke();
    text(title, FIELD.width / 2, y + 56, 40, accent, 'center', true);
    lines.forEach((line, i) => {
      text(line.text, FIELD.width / 2, y + 100 + i * 30, line.size ?? 17, line.color ?? PALETTE.text, 'center', line.bold ?? false);
    });
    text(prompt, FIELD.width / 2, y + h - 26, 16, PALETTE.muted, 'center', true);
  }

  function draw(state, screen, best) {
    resize();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawHeader(state);
    drawBoard(state);
    drawPanel(state, best);
    if (screen === SCREEN_TITLE) {
      drawOverlay('WORD CASCADE', [
        { text: 'Letters rain into the tray — type real words from the letters on the board.', size: 18 },
        { text: 'Gold tiles pay double · ★ is wild for any letter · chain words for a combo up to ×5.', size: 17 },
        { text: 'A column that fills to the danger line costs a life. You have 3 lives.', size: 17 },
        { text: 'Keyboard: type letters · Enter scores · Backspace undoes · click a tile to use it.', size: 16, color: PALETTE.muted },
      ], 'Press SPACE or click to play', PALETTE.title);
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('PAUSED', [
        { text: 'The rain is waiting.', size: 18 },
      ], 'Press P or Space to keep playing', PALETTE.muted);
    } else if (screen === SCREEN_OVER) {
      drawOverlay('THE RAIN WON', [
        { text: `Final score  ${state.score}   ·   words found  ${state.wordsFound}   ·   level ${state.level}`, size: 19, bold: true },
        { text: state.bestWord ? `Best word: "${state.bestWord}" for +${state.bestWordScore}` : 'No word scored — the rain was faster.', size: 17 },
        { text: `Best score: ${best}`, size: 16, color: PALETTE.muted },
      ], 'Press R or Space to play again', PALETTE.danger);
    }
  }

  return { draw, view: () => view };
}
