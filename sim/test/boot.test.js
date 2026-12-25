import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from './helpers.js';

test('boots to the title screen', () => {
  const game = Game.atTitle();
  assert.match(game.serial, /UART ready\.\r\nSD ready\./);
  assert.match(game.lcd.lines[1], /^P[12]  Press Start $/);
  assert.equal(game.lit, '');
});

test('the title alternates with the scores', () => {
  const game = Game.atTitle();
  game.waitForText('P1  : 0');
  assert.match(game.lcd.lines[1], /^ P2  : 0/);
  game.waitForText('Welcome to Simon');
});

test('either player can be chosen to go first', () => {
  const first = new Set();
  for (let sdBusyPolls = 0; sdBusyPolls < 8 && first.size < 2; sdBusyPolls++) {
    first.add(Game.atTitle({ sdBusyPolls }).lcd.lines[1].slice(0, 2));
  }
  assert.deepEqual([...first].sort(), ['P1', 'P2']);
});

test('reports a missing SD card', () => {
  const game = new Game({ sdInserted: false });
  game.waitForText('SD card error');
  assert.match(game.serial, /SD card error -1/);
});
