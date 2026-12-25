import { buildFat32 } from './fat32.js';

const EMPTY = new Uint8Array(512);

/** SDHC card in SPI mode, read-only: just the commands sdcard.c sends. */
export class SdCard {
  reads = 0;
  #disk;
  #busyPolls;
  #idle = true;
  #command = [];
  #reply = [];

  constructor(files, busyPolls) {
    this.#disk = buildFat32(files);
    this.#busyPolls = busyPolls;
  }

  /** Exchange one byte. */
  transfer(mosi, selected) {
    if (!selected) {
      this.#command = [];
      this.#reply = [];
      return 0xff;
    }
    if (this.#reply.length) return this.#reply.pop();
    if (this.#command.length || (mosi & 0xc0) === 0x40) {
      this.#command.push(mosi);
      if (this.#command.length === 6) {
        // Stored backwards so each byte is a cheap pop(); one 0xFF comes before any reply.
        this.#reply = [0xff, ...this.#run(this.#command)].reverse();
        this.#command = [];
      }
    }
    return 0xff;
  }

  #run([first, a, b, c, d]) {
    const argument = ((a << 24) | (b << 16) | (c << 8) | d) >>> 0;
    const status = () => (this.#idle ? 1 : 0);
    switch (first & 0x3f) {
      case 0: this.#idle = true; return [1];
      case 8: return [status(), 0, 0, 1, 0xaa];
      case 55: return [status()];
      case 41:
        if (this.#busyPolls > 0) this.#busyPolls--;
        else this.#idle = false;
        return [status()];
      case 16: return [status()];
      case 17:
        this.reads++;
        return [0x00, 0xff, 0xfe, ...(this.#disk.get(argument) ?? EMPTY), 0xff, 0xff];
      default: return [status() | 4]; // illegal command
    }
  }
}
