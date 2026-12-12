'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const { HyprlandWindowControls } = require('../src/main/hyprlandControls');

/** Fake exec port: maps "file args-joined" to canned replies, records calls. */
function fakeExec(replies) {
  const calls = [];
  const exec = (file, args) => {
    calls.push([file, ...args].join(' '));
    const reply = replies[[file, ...args].join(' ')];
    if (reply === undefined) {
      return Promise.reject(new Error('no canned reply'));
    }
    return reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply);
  };
  return { exec, calls };
}

const CLIENTS_OK = JSON.stringify([{ address: '0xdeadbeef', pid: 4242 }, { address: '0x1', pid: 1 }]);

test('finds own window by pid', async () => {
  const { exec, calls } = fakeExec({ 'hyprctl clients -j': CLIENTS_OK });
  const controls = new HyprlandWindowControls(exec, 4242);
  assert.equal(await controls.address(), '0xdeadbeef');
  assert.deepEqual(calls, ['hyprctl clients -j']);
});

test('returns null address when hyprctl fails or no own client', async () => {
  const failing = fakeExec({});
  assert.equal(await new HyprlandWindowControls(failing.exec, 4242).address(), null);
  const notListed = fakeExec({ 'hyprctl clients -j': CLIENTS_OK });
  assert.equal(await new HyprlandWindowControls(notListed.exec, 999).address(), null);
});

test('minimize prefers Omarchy minimize script', async () => {
  const { exec, calls } = fakeExec({
    'hyprctl clients -j': CLIENTS_OK,
    'omarchy-hyprland-window-minimize 0xdeadbeef': ''
  });
  const ok = await new HyprlandWindowControls(exec, 4242).minimize();
  assert.equal(ok, true);
  assert.deepEqual(calls, ['hyprctl clients -j', 'omarchy-hyprland-window-minimize 0xdeadbeef']);
});

test('minimize falls back to special workspace via Lua dispatcher, then classic', async () => {
  // No Omarchy script, Lua dispatcher works.
  const lua = fakeExec({
    'hyprctl clients -j': CLIENTS_OK,
    'hyprctl dispatch hl.dsp.window.move({ workspace = "special:minimized", follow = false, window = "address:0xdeadbeef" })': 'ok'
  });
  assert.equal(await new HyprlandWindowControls(lua.exec, 4242).minimize(), true);

  // No Omarchy script, Lua dispatcher fails, classic dispatcher works.
  const classic = fakeExec({
    'hyprctl clients -j': CLIENTS_OK,
    'hyprctl dispatch movetoworkspacesilent special:minimized,address:0xdeadbeef': 'ok'
  });
  assert.equal(await new HyprlandWindowControls(classic.exec, 4242).minimize(), true);
  assert.ok(classic.calls.some(c => c.includes('movetoworkspacesilent')));
});

test('minimize returns false when there is no own window', async () => {
  const { exec } = fakeExec({});
  assert.equal(await new HyprlandWindowControls(exec, 4242).minimize(), false);
});

test('toggleMaximize uses the Lua fullscreen dispatcher', async () => {
  const { exec, calls } = fakeExec({
    'hyprctl clients -j': CLIENTS_OK,
    'hyprctl dispatch hl.dsp.window.fullscreen({ mode = "maximized", action = "toggle", window = "address:0xdeadbeef" })': 'ok'
  });
  assert.equal(await new HyprlandWindowControls(exec, 4242).toggleMaximize(), true);
  assert.ok(calls[1].includes('hl.dsp.window.fullscreen'));
});

test('toggleMaximize falls back to focuswindow + classic fullscreen', async () => {
  const { exec, calls } = fakeExec({
    'hyprctl clients -j': CLIENTS_OK,
    'hyprctl dispatch focuswindow address:0xdeadbeef': 'ok',
    'hyprctl dispatch fullscreen 1': 'ok'
  });
  assert.equal(await new HyprlandWindowControls(exec, 4242).toggleMaximize(), true);
  assert.ok(calls.some(c => c === 'hyprctl dispatch focuswindow address:0xdeadbeef'));
  assert.ok(calls.some(c => c === 'hyprctl dispatch fullscreen 1'));
});
