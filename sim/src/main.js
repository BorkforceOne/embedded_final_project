import hex from '../../build/debug/simon.hex?raw';
import { Machine, F_CPU } from './machine.js';
import { placeholderSounds } from './sounds.js';
import { KEYS, board, controller } from './artwork.js';
import { LcdView } from './lcd-view.js';

const $ = (selector) => document.querySelector(selector);

let machine = null;
let audio = null;

async function loadFiles() {
  const files = placeholderSounds();
  const originals = import.meta.glob('../sounds/*.wav', { query: '?url', import: 'default', eager: true });
  await Promise.all(Object.entries(originals).map(async ([path, url]) => {
    files[path.split('/').pop()] = new Uint8Array(await (await fetch(url)).arrayBuffer());
  }));
  return files;
}

$('#board').insertAdjacentHTML('afterbegin', board);
$('#pads').innerHTML = KEYS.map((_, player) => controller(player)).join('');
const lcdView = new LcdView($('#lcd'));

// --- Controllers and keyboard ---

const padButtons = [...document.querySelectorAll('.pad')].map((pad) =>
  Object.fromEntries([...pad.querySelectorAll('.button')].map((el) => [el.dataset.name, el])));

function setButton(player, name, down) {
  machine?.pads[player].set(name, down);
  padButtons[player][name].classList.toggle('down', down);
}

padButtons.forEach((buttons, player) => {
  for (const [name, el] of Object.entries(buttons)) {
    el.addEventListener('pointerdown', () => setButton(player, name, true));
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
      el.addEventListener(type, () => setButton(player, name, false));
    }
  }
});

/** On the name screen, typing goes to the board's PS/2 keyboard instead of the controllers. */
const enteringName = () => !!machine && / Name: /.test(machine.lcd.lines[0]);

const nameInput = $('#name input');
$('#name').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!enteringName()) return;
  const erase = Array(3).fill('Backspace');
  for (const key of [...erase, ...nameInput.value, 'Enter']) machine.keyboard.type(key);
  nameInput.value = '';
  nameInput.blur();
});

const heldKeys = new Map(); // PC key -> [player, button]

addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target === nameInput) return;
  const key = event.key.toUpperCase();
  if (heldKeys.has(key)) return; // auto-repeat, which must not type a name either
  if (enteringName()) {
    if (machine.keyboard.type(event.key)) event.preventDefault();
    return;
  }
  KEYS.forEach((keys, player) => {
    const name = Object.keys(keys).find((button) => keys[button] === key);
    if (!name) return;
    heldKeys.set(key, [player, name]);
    setButton(player, name, true);
  });
});

function releaseKey(key) {
  if (heldKeys.has(key)) setButton(...heldKeys.get(key), false);
  heldKeys.delete(key);
}
addEventListener('keyup', (event) => releaseKey(event.key.toUpperCase()));
addEventListener('blur', () => [...heldKeys.keys()].forEach(releaseKey));

// --- Display ---

function setHint() {
  const hint = enteringName()
    ? 'Type a name of up to three characters, then press Enter. Backspace deletes.'
    : 'Click the controllers or use the keys shown on them. Press Select on the title screen to change your name.';
  if ($('#hint').textContent !== hint) $('#hint').textContent = hint;
  document.body.classList.toggle('naming', enteringName());
}
setHint();

function draw(now) {
  lcdView.draw(machine.lcd, now);
  setHint();
  for (const [name, on] of Object.entries(machine.leds)) $(`.led.${name}`).classList.toggle('on', on);
  if ($('details').open) $('#serial').textContent = machine.serial.replace(/\x1b\[[\d;]*[A-Za-z]/g, ' ');
}

// --- Running in real time, with sound ---

let playAt = 0;

/** Simulate `seconds` and queue the sound it made. */
function simulate(seconds) {
  const buffer = audio.createBuffer(1, Math.round(seconds * audio.sampleRate), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  const start = machine.cpu.cycles;
  for (let i = 0; i < samples.length; i++) {
    machine.runTo(start + ((i + 1) * F_CPU) / audio.sampleRate);
    samples[i] = (machine.speaker - 128) / 128;
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.speaker);
  playAt = Math.max(playAt, audio.currentTime + 0.05);
  source.start(playAt);
  playAt += buffer.duration;
}

let last = 0;
let simulated = 0;
let speedSince = 0;

function frame(now) {
  // After a pause, such as a hidden tab, carry on from here instead of catching up.
  const seconds = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (seconds > 0) simulate(seconds);
  simulated += seconds;
  if (now - speedSince > 1000) {
    $('#speed').textContent = `${Math.round((simulated * 100_000) / (now - speedSince))}% speed`;
    simulated = 0;
    speedSince = now;
  }
  draw(now);
  requestAnimationFrame(frame);
}

function startAudio() {
  const context = new AudioContext();
  // The PWM output idles off-centre; remove that constant offset.
  context.speaker = new BiquadFilterNode(context, { type: 'highpass', frequency: 40 });
  context.speaker.connect(context.destination);
  return context;
}

$('#power').addEventListener('click', async () => {
  // Browsers only allow sound if it starts directly from the click, before any waiting.
  audio ??= startAudio();
  const files = await loadFiles();
  const firstStart = !machine;
  // A real card takes a varying time to start, which is what makes each game different.
  machine = new Machine(hex, { files, sdBusyPolls: Math.floor(Math.random() * 6) });
  $('#power').textContent = 'Reset';
  document.body.classList.add('powered');
  $('#power').blur();
  if (!firstStart) return;
  last = speedSince = performance.now();
  requestAnimationFrame(frame);
});
