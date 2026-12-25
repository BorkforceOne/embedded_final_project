// In the order the controller shifts them out.
export const BUTTONS = ['B', 'Y', 'Select', 'Start', 'Up', 'Down', 'Left', 'Right', 'A', 'X', 'L', 'R'];

/** SNES controller: a 16-bit shift register with an active-low data line. */
export class SnesPad {
  held = new Set();
  bits = 0xffff;
  onChange = () => {};

  press(button) { this.set(button, true); }
  release(button) { this.set(button, false); }

  set(button, down) {
    if (!BUTTONS.includes(button)) throw new Error(`Unknown button: ${button}`);
    if (down) this.held.add(button);
    else this.held.delete(button);
    this.onChange();
  }

  pins({ latch, clockRose }) {
    if (latch) {
      this.bits = 0xffff;
      for (const button of this.held) this.bits &= ~(1 << BUTTONS.indexOf(button));
    } else if (clockRose) {
      this.bits >>= 1;
    }
  }

  /** Level on the data line. */
  get data() { return !!(this.bits & 1); }
}
