import assert from 'node:assert/strict';
import { test } from 'node:test';
import { F_CPU } from '../src/machine.js';
import { SAMPLE_RATE } from '../src/sounds.js';
import { Game } from './helpers.js';

/** Strength of one frequency in the speaker output (Goertzel). */
function loudness(game, frequency, ms = 200) {
  const count = (ms * SAMPLE_RATE) / 1000;
  const step = F_CPU / SAMPLE_RATE;
  const start = game.cpu.cycles;
  let re = 0, im = 0;
  for (let i = 0; i < count; i++) {
    game.runTo(start + i * step);
    const angle = (2 * Math.PI * frequency * i) / SAMPLE_RATE;
    re += game.speaker * Math.cos(angle);
    im += game.speaker * Math.sin(angle);
  }
  return (2 * Math.hypot(re, im)) / count;
}

test('names can be typed on the PS/2 keyboard', () => {
  const game = Game.atTitle();
  game.tap(0, 'Select');
  game.waitForText('P1 Name: P1');
  for (const key of ['Backspace', 'Backspace', 'B', 'g', '7', 'x']) {
    game.keyboard.type(key);
    game.runMs(100);
  }
  assert.equal(game.lcd.lines[0].trimEnd(), 'P1 Name: Bg7'); // three letters at most
  game.keyboard.type('Enter');
  game.waitForText('Bg7 : 0');
});

test('pressing a button plays its tone over the music', () => {
  const game = Game.atTitle();
  const first = game.start();
  const before = loudness(game, 310);
  game.pads[first].press('A');
  game.runMs(60);
  const during = loudness(game, 310);
  assert.ok(during > 20 && during > before * 5, `310 Hz: ${before} before, ${during} during`);
});

test('the music moves on to the second song', () => {
  const game = Game.atTitle();
  const songs = [262 * 1.5, 196]; // a note unique to each song
  const heard = new Set();
  for (let t = 0; t < 18_000 && heard.size < 2; t += 200) {
    songs.forEach((f, i) => { if (loudness(game, f, 100) > 5) heard.add(i); });
  }
  assert.equal(heard.size, 2);
});
