import { readFileSync } from 'node:fs';
import { Machine } from '../src/machine.js';
import { placeholderSounds } from '../src/sounds.js';

const HEX = process.env.SIMON_HEX ?? new URL('../../build/debug/simon.hex', import.meta.url);
const hex = readFileSync(HEX, 'utf8');
const files = placeholderSounds();

export const BUTTON = { yellow: 'Y', green: 'X', red: 'A', blue: 'B' };

/** A board with helpers for playing the game. Times are simulated milliseconds. */
export class Game extends Machine {
  constructor(options) {
    super(hex, { files, ...options });
  }

  static atTitle(options) {
    const game = new Game(options);
    game.waitForText('Welcome to Simon');
    return game;
  }

  get text() { return this.lcd.lines.join('|'); }

  /** Run until `check` passes; fails with the screen contents if it never does. */
  waitUntil(check, what, timeout = 6000) {
    for (let t = 0; t < timeout; t += 5) {
      if (check()) return;
      this.runMs(5);
    }
    throw new Error(`Timed out waiting for ${what}. LCD: ${JSON.stringify(this.lcd.lines)}`);
  }

  waitForText(text, timeout) {
    this.waitUntil(() => this.text.includes(text), JSON.stringify(text), timeout);
    this.runMs(30); // the two lines are drawn separately, so let both finish
  }

  tap(player, button) {
    this.pads[player].press(button);
    this.runMs(60);
    this.pads[player].release(button);
    this.runMs(60);
  }

  /** The player named on the title screen goes first; returns 0 or 1. */
  start() {
    this.waitForText('Press Start');
    const player = this.lcd.lines[1].startsWith('P1') ? 0 : 1;
    this.tap(player, 'Start');
    this.waitForText('Turn');
    return player;
  }

  play(player, ...colors) {
    for (const color of colors) this.tap(player, BUTTON[color]);
  }

  get lit() {
    return Object.keys(this.leds).filter((name) => this.leds[name]).join();
  }
}
