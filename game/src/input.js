// Keyboard and mouse: letters type, Enter submits, Backspace undoes, Space starts,
// P pauses, R restarts. Clicking a stacked tile claims its letter; clicking anywhere
// else on the title or game-over screen starts the game.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas, world, viewOf) {
  let actions = 0;

  function onKey(event) {
    if (event.repeat) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      world.typeLetter(key.toUpperCase());
      event.preventDefault();
    } else if (key === 'Backspace') {
      world.backspace();
      event.preventDefault();
    } else if (key === 'Enter') {
      world.submit();
      event.preventDefault();
    } else if (key === ' ' || key === 'Spacebar') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (key === 'r' || key === 'R') {
      actions |= ACTION_RESTART;
    }
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    const canvasX = (event.clientX - rect.left) * (canvas.width / rect.width);
    const canvasY = (event.clientY - rect.top) * (canvas.height / rect.height);
    const view = viewOf();
    const logicalX = (canvasX - view.x) / view.scale;
    const logicalY = (canvasY - view.y) / view.scale;
    const hit = world.tileAtPoint(logicalX, logicalY);
    if (hit) world.typeTile(hit);
    else actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('click', onClick);

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
