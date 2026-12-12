'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const { RESIZE_EDGES, resizedBounds, sanitizeBounds } = require('../src/main/windowResize');

const MIN = { width: 900, height: 600 };
const START = { x: 100, y: 100, width: 1200, height: 800 };

test('all eight edges are covered', () => {
  assert.deepEqual(RESIZE_EDGES, [
    'top', 'right', 'bottom', 'left',
    'top-left', 'top-right', 'bottom-left', 'bottom-right'
  ]);
});

test('right edge grows width, keeps position', () => {
  assert.deepEqual(resizedBounds(START, 'right', 50, 0, MIN), { x: 100, y: 100, width: 1250, height: 800 });
});

test('left edge moves x and clamps to min width', () => {
  assert.deepEqual(resizedBounds(START, 'left', 50, 0, MIN), { x: 150, y: 100, width: 1150, height: 800 });
  // Dragging far right past min width: x shifts so width never drops below min.
  const clamped = resizedBounds(START, 'left', 10000, 0, MIN);
  assert.equal(clamped.width, MIN.width);
  assert.equal(clamped.x, START.x + START.width - MIN.width);
});

test('top edge moves y and clamps to min height', () => {
  assert.deepEqual(resizedBounds(START, 'top', 0, 30, MIN), { x: 100, y: 130, width: 1200, height: 770 });
  const clamped = resizedBounds(START, 'top', 0, 10000, MIN);
  assert.equal(clamped.height, MIN.height);
  assert.equal(clamped.y, START.y + START.height - MIN.height);
});

test('corner edges move both axes', () => {
  assert.deepEqual(resizedBounds(START, 'bottom-right', 20, -10, MIN), { x: 100, y: 100, width: 1220, height: 790 });
  assert.deepEqual(resizedBounds(START, 'top-left', -20, 10, MIN), { x: 80, y: 110, width: 1220, height: 790 });
});

test('negative growth still clamps at min size', () => {
  const out = resizedBounds(START, 'bottom-right', -5000, -5000, MIN);
  assert.equal(out.width, MIN.width);
  assert.equal(out.height, MIN.height);
  assert.equal(out.x, START.x);
  assert.equal(out.y, START.y);
});

test('sanitizeBounds: rounds numbers and clamps to min', () => {
  assert.deepEqual(
    sanitizeBounds({ x: 10.4, y: 20.6, width: 1200.5, height: 800.5 }, MIN),
    { x: 10, y: 21, width: 1201, height: 801 }
  );
  assert.deepEqual(
    sanitizeBounds({ x: 0, y: 0, width: 10, height: 10 }, MIN),
    { x: 0, y: 0, width: MIN.width, height: MIN.height }
  );
});

test('sanitizeBounds: rejects malformed input with null', () => {
  assert.equal(sanitizeBounds(null, MIN), null);
  assert.equal(sanitizeBounds('nope', MIN), null);
  assert.equal(sanitizeBounds({}, MIN), null);
  assert.equal(sanitizeBounds({ x: 0, y: 0, width: NaN, height: 10 }, MIN), null);
  assert.equal(sanitizeBounds({ x: 0, y: 0, width: Infinity, height: 10 }, MIN), null);
  assert.equal(sanitizeBounds({ x: '1', y: 0, width: 10, height: 10 }, MIN), null);
});
