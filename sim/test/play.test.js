import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from './helpers.js';

test('a correct round: add a move, watch the playback, repeat it', () => {
  const game = Game.atTitle();
  const first = game.start();
  const second = 1 - first;

  game.play(first, 'red');
  assert.equal(game.lit, 'red');
  game.waitForText('GET READY!');
  assert.match(game.lcd.lines[0], new RegExp(`P${second + 1}`));
  game.waitUntil(() => game.lit === 'red', 'red to be played back');
  game.waitForText('Turn');
  assert.match(game.lcd.lines[0], new RegExp(`P${second + 1}`));

  game.play(second, 'red', 'blue');
  game.waitForText('GET READY!');
  const seen = [];
  game.waitUntil(() => {
    if (game.lit && !game.lit.includes(',') && game.lit !== seen.at(-1)) seen.push(game.lit);
    return game.text.includes('Turn');
  }, 'the next turn');
  assert.deepEqual(seen.slice(-2), ['red', 'blue']);
});

test('each button lights its own LED', () => {
  for (const color of ['yellow', 'green', 'red', 'blue']) {
    const game = Game.atTitle();
    game.play(game.start(), color);
    assert.equal(game.lit, color);
  }
});

test("the other player's buttons are ignored", () => {
  const game = Game.atTitle();
  const first = game.start();
  game.play(1 - first, 'red');
  assert.equal(game.lit, '');
  assert.match(game.text, /Turn/);
});

test('wrong moves lose the round, and two rounds win the game', () => {
  const game = Game.atTitle();
  let player = game.start();
  const loser = 1 - player;
  game.play(player, 'red');
  game.waitForText('GET READY!');
  game.waitForText('Turn');
  game.play(loser, 'blue');
  game.waitForText('ROUND OVER');
  assert.match(game.lcd.lines[1], new RegExp(`P${player + 1}  WON!`));

  game.tap(loser, 'Start'); // the loser starts the next round
  game.waitForText('Turn');
  assert.match(game.lcd.lines[0], new RegExp(`P${loser + 1}`));
  game.play(loser, 'green');
  game.waitForText('GET READY!');
  game.waitForText('Turn');
  game.play(player, 'green', 'green');
  game.waitForText('GET READY!');
  game.waitForText('Turn');
  game.play(loser, 'red');
  game.waitForText('GAME OVER');
  assert.match(game.lcd.lines[1], new RegExp(`P${player + 1}  WON!`));
  game.waitForText(`P${player + 1}  : 2`);
});

test('running out of time loses the round', () => {
  const game = Game.atTitle();
  game.start();
  game.waitForText('ROUND OVER', 12_000);
});
