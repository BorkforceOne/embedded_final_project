/** 16x2 HD44780 character LCD, 8-bit mode, write-only. */
export class Lcd {
  memory = new Uint8Array(0x80).fill(0x20);
  address = 0;
  on = false;
  cursor = false;
  blink = false;

  /** Called on the falling edge of EN. */
  write(isData, byte) {
    if (isData) {
      this.memory[this.address] = byte;
      this.address = (this.address + 1) & 0x7f;
    } else if (byte & 0x80) {
      this.address = byte & 0x7f;
    } else if (byte >= 0x08 && byte <= 0x0f) {
      this.on = !!(byte & 4);
      this.cursor = !!(byte & 2);
      this.blink = !!(byte & 1);
    } else if (byte === 0x01) {
      this.memory.fill(0x20);
      this.address = 0;
    } else if (byte === 0x02 || byte === 0x03) {
      this.address = 0;
    }
  }

  /** The two visible lines. */
  get lines() {
    return [0x00, 0x40].map((start) =>
      this.on ? String.fromCharCode(...this.memory.subarray(start, start + 16)) : ' '.repeat(16));
  }
}
