'use strict';

/**
 * App-drawn window resize, used where the app draws its own shadow (see
 * windowChrome.js). There the real window edge sits in the transparent margin, so the
 * app turns off the system resize border and puts its own grab strips on the visible
 * panel edge.
 *
 * Ported from META Mover src/shared/windowResize.ts (pure logic, unit-tested).
 *
 * @typedef {'top'|'right'|'bottom'|'left'|'top-left'|'top-right'|'bottom-left'|'bottom-right'} ResizeEdge
 * @typedef {{ x: number, y: number, width: number, height: number }} WindowBounds
 * @typedef {{ width: number, height: number }} MinimumSize
 */

const RESIZE_EDGES = [
  'top',
  'right',
  'bottom',
  'left',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right'
];

/**
 * New bounds after dragging `edge` by (dx, dy) screen pixels from `start`.
 *
 * @param {WindowBounds} start @param {ResizeEdge} edge
 * @param {number} dx @param {number} dy @param {MinimumSize} min
 * @returns {WindowBounds}
 */
function resizedBounds(start, edge, dx, dy, min) {
  let { x, y, width, height } = start;
  if (edge.includes('right')) width = Math.max(min.width, start.width + dx);
  if (edge.includes('bottom')) height = Math.max(min.height, start.height + dy);
  if (edge.includes('left')) {
    width = Math.max(min.width, start.width - dx);
    x = start.x + start.width - width;
  }
  if (edge.includes('top')) {
    height = Math.max(min.height, start.height - dy);
    y = start.y + start.height - height;
  }
  return { x, y, width, height };
}

/**
 * Validates bounds coming from the renderer; null when malformed. Clamps to the
 * minimum size.
 *
 * @param {unknown} value @param {MinimumSize} min
 * @returns {WindowBounds | null}
 */
function sanitizeBounds(value, min) {
  if (typeof value !== 'object' || value === null) return null;
  const record = value;
  const numbers = ['x', 'y', 'width', 'height'].map((key) => record[key]);
  if (!numbers.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  const [x, y, width, height] = numbers.map(Math.round);
  return { x, y, width: Math.max(min.width, width), height: Math.max(min.height, height) };
}

module.exports = { RESIZE_EDGES, resizedBounds, sanitizeBounds };
