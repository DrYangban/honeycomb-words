import { selectCell } from './board.js';

export function bindBoardInput(board, { canStart, onPath, onSubmit, onCancel }) {
  let pointer = null;
  let path = [];
  let point = null;

  function visit(target) {
    const tile = target?.closest('[data-cell]');
    if (!tile || !board.contains(tile)) return;
    const next = selectCell(path, Number(tile.dataset.cell));
    if (next === path) return;
    path = next;
    onPath(path);
  }

  function trace(event) {
    const deltaX = event.clientX - point.x;
    const deltaY = event.clientY - point.y;
    const tileWidth = board.firstElementChild.firstElementChild.getBoundingClientRect().width;
    const step = Math.max(4, tileWidth / 4);
    const span = Math.hypot(deltaX, deltaY);
    const samples = span > tileWidth * 4 ? 1 : Math.max(1, Math.ceil(span / step));
    for (let sample = 1; sample <= samples; sample++) {
      visit(document.elementFromPoint(point.x + deltaX * sample / samples, point.y + deltaY * sample / samples));
    }
    point = { x: event.clientX, y: event.clientY };
  }

  function clear() {
    const previous = pointer;
    pointer = null;
    path = [];
    point = null;
    if (previous !== null && board.hasPointerCapture(previous)) board.releasePointerCapture(previous);
  }

  function cancel() {
    if (pointer === null) return;
    clear();
    onCancel();
  }

  board.addEventListener('pointerdown', (event) => {
    if (pointer !== null || !event.isPrimary || event.button !== 0 || !event.target.closest('[data-cell]') || !canStart()) return;
    event.preventDefault();
    pointer = event.pointerId;
    point = { x: event.clientX, y: event.clientY };
    board.setPointerCapture(pointer);
    visit(event.target);
  });
  board.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer) return;
    if (event.pointerType === 'mouse' && !(event.buttons & 1)) return cancel();
    for (const sample of event.getCoalescedEvents?.() ?? []) trace(sample);
    trace(event);
  });
  board.addEventListener('pointerup', (event) => {
    if (event.pointerId !== pointer) return;
    trace(event);
    const submitted = path;
    clear();
    onSubmit(submitted);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    board.addEventListener(type, (event) => { if (event.pointerId === pointer) cancel(); });
  }
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  return { cancel };
}
