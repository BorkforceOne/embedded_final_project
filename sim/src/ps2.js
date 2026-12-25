// PS/2 set 2 scancodes for the keys that matter when typing a name.
const KEYS = {
  a: 0x1c, b: 0x32, c: 0x21, d: 0x23, e: 0x24, f: 0x2b, g: 0x34, h: 0x33, i: 0x43, j: 0x3b, k: 0x42, l: 0x4b,
  m: 0x3a, n: 0x31, o: 0x44, p: 0x4d, q: 0x15, r: 0x2d, s: 0x1b, t: 0x2c, u: 0x3c, v: 0x2a, w: 0x1d, x: 0x22,
  y: 0x35, z: 0x1a, 0: 0x45, 1: 0x16, 2: 0x1e, 3: 0x26, 4: 0x25, 5: 0x2e, 6: 0x36, 7: 0x3d, 8: 0x3e, 9: 0x46,
  ' ': 0x29, Enter: 0x5a, Backspace: 0x66,
};
const SHIFT = 0x12;
const RELEASE = 0xf0;

/** PS/2 keyboard that clocks scancodes into the board at about 12 kHz. */
export class Ps2Keyboard {
  constructor(cpu, frequency, lines) {
    this.cpu = cpu;
    this.lines = lines;
    this.quarter = Math.round(frequency / 12_000 / 4); // a quarter of a bit
    this.queue = []; // [delay in cycles, action] steps
    this.busy = false;
    lines.clock(true);
    lines.data(true);
  }

  /** Press and release a key. Returns false if the key isn't supported. */
  type(key) {
    const code = KEYS[key.length === 1 ? key.toLowerCase() : key];
    if (code === undefined) return false;
    const shifted = /^[A-Z]$/.test(key);
    const bytes = [code, RELEASE, code];
    for (const byte of shifted ? [SHIFT, ...bytes, RELEASE, SHIFT] : bytes) this.#queueByte(byte);
    if (!this.busy) this.#next();
    return true;
  }

  #queueByte(byte) {
    const data = Array.from({ length: 8 }, (_, i) => (byte >> i) & 1);
    const parity = 1 ^ data.reduce((a, b) => a ^ b);
    for (const bit of [0, ...data, parity, 1]) {
      this.queue.push(
        [this.quarter, () => this.lines.data(!!bit)],
        [this.quarter, () => this.lines.clock(false)],
        [this.quarter * 2, () => this.lines.clock(true)],
      );
    }
    this.queue.push([this.quarter * 48, () => {}]); // gap between bytes
  }

  #next() {
    const step = this.queue.shift();
    this.busy = !!step;
    if (!step) return;
    this.cpu.addClockEvent(() => { step[1](); this.#next(); }, step[0]);
  }
}
