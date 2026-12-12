'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const { detectWindowChrome, usesAppDrawnResize, needsX11ForAppResize } = require('../src/main/windowChrome');

test('detectWindowChrome: Hyprland instance signature means compositor chrome', () => {
  assert.equal(detectWindowChrome('linux', { HYPRLAND_INSTANCE_SIGNATURE: 'abc123' }), 'compositor');
});

test('detectWindowChrome: XDG_CURRENT_DESKTOP containing Hyprland means compositor chrome', () => {
  assert.equal(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'Hyprland' }), 'compositor');
  assert.equal(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'hyprland:ubuntu' }), 'compositor');
});

test('detectWindowChrome: other Linux desktops mean app chrome', () => {
  assert.equal(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'ubuntu:GNOME' }), 'app');
  assert.equal(detectWindowChrome('linux', {}), 'app');
});

test('detectWindowChrome: non-Linux platforms mean app chrome', () => {
  assert.equal(detectWindowChrome('win32', { XDG_CURRENT_DESKTOP: 'Hyprland' }), 'app');
  assert.equal(detectWindowChrome('darwin', {}), 'app');
});

test('usesAppDrawnResize: only app chrome on Linux and Windows', () => {
  assert.equal(usesAppDrawnResize('linux', 'app'), true);
  assert.equal(usesAppDrawnResize('win32', 'app'), true);
  assert.equal(usesAppDrawnResize('linux', 'compositor'), false);
  assert.equal(usesAppDrawnResize('darwin', 'app'), false); // macOS keeps native resize
});

test('needsX11ForAppResize: true on non-Hyprland Linux, false on Hyprland and other platforms', () => {
  assert.equal(needsX11ForAppResize('linux', { XDG_CURRENT_DESKTOP: 'ubuntu:GNOME' }), true);
  assert.equal(needsX11ForAppResize('linux', { HYPRLAND_INSTANCE_SIGNATURE: 'x' }), false);
  assert.equal(needsX11ForAppResize('win32', {}), false);
});
