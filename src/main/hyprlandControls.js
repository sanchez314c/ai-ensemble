'use strict';

const { execFile } = require('child_process');

/**
 * Minimize and maximize on Hyprland.
 *
 * Electron's minimize()/maximize() do nothing there: Hyprland has no minimize, and
 * desktops such as Omarchy suppress app maximize requests. So the window buttons send
 * the same commands the desktop's own title bar uses, addressed to this window (matched
 * by the main process pid). Only used when windowChrome detection reports Hyprland.
 *
 * Ported from META Mover src/main/runtime/HyprlandWindowControls.ts.
 *
 * @typedef {(file: string, args: string[]) => Promise<string>} ExecPort
 */

/** @type {ExecPort} */
const execFilePort = (file, args) =>
  new Promise((resolve, reject) => {
    execFile(file, [...args], { timeout: 5000 }, (error, stdout) =>
      error ? reject(error) : resolve(String(stdout))
    );
  });

class HyprlandWindowControls {
  /**
   * @param {ExecPort} exec
   * @param {number} pid main-process pid; Hyprland client entries share it
   */
  constructor(exec, pid) {
    this.exec = exec;
    this.pid = pid;
  }

  /** @returns {Promise<boolean>} true when the desktop handled it, false to fall back to Electron */
  async toggleMaximize() {
    const address = await this.address();
    if (!address) return false;
    const reply = await this.dispatch(
      `hl.dsp.window.fullscreen({ mode = "maximized", action = "toggle", window = "address:${address}" })`
    );
    if (reply === 'ok') return true;
    // Hyprland before the Lua config API: focus the window, then the classic dispatcher.
    await this.exec('hyprctl', ['dispatch', 'focuswindow', `address:${address}`]).catch(() => '');
    return (
      (await this.exec('hyprctl', ['dispatch', 'fullscreen', '1']).catch(() => '')).trim() === 'ok'
    );
  }

  /** @returns {Promise<boolean>} */
  async minimize() {
    const address = await this.address();
    if (!address) return false;
    // Omarchy's own minimize parks the window where its dock can bring it back.
    try {
      await this.exec('omarchy-hyprland-window-minimize', [address]);
      return true;
    } catch {
      // Not Omarchy: park it on a special workspace (Hyprland's stand-in for minimize).
    }
    const reply = await this.dispatch(
      `hl.dsp.window.move({ workspace = "special:minimized", follow = false, window = "address:${address}" })`
    );
    if (reply === 'ok') return true;
    return (
      (
        await this.exec('hyprctl', [
          'dispatch',
          'movetoworkspacesilent',
          `special:minimized,address:${address}`
        ]).catch(() => '')
      ).trim() === 'ok'
    );
  }

  /** @param {string} command @returns {Promise<string>} */
  async dispatch(command) {
    return (await this.exec('hyprctl', ['dispatch', command]).catch(() => '')).trim();
  }

  /** @returns {Promise<string | null>} */
  async address() {
    try {
      const clients = JSON.parse(await this.exec('hyprctl', ['clients', '-j']));
      const own = clients.find((client) => client.pid === this.pid && typeof client.address === 'string');
      return own ? own.address : null;
    } catch {
      return null;
    }
  }
}

module.exports = { execFilePort, HyprlandWindowControls };
