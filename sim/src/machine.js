// The whole board: an ATmega644 with everything the firmware expects attached.
import * as avr from 'avr8js';
import { parseHex } from './hex.js';
import { Lcd } from './lcd.js';
import { SnesPad } from './snes.js';
import { SdCard } from './sdcard.js';
import { Ps2Keyboard } from './ps2.js';

export const F_CPU = 28_600_000; // overclocked; matches system.h
const FLASH_BYTES = 64 * 1024;
const SRAM_BYTES = 4 * 1024;
const OCR1A = 0x88;

// avr8js ships ATmega328P settings. The ATmega644 keeps the same register
// addresses but has its own interrupt vectors and timer output pins.
const vector = (n) => n * 2; // vector number -> word address
const { portAConfig, portBConfig, portCConfig, portDConfig } = avr;
const pinChange = (n) => ({
  PCIE: n, PCICR: 0x68, PCIFR: 0x3b, PCMSK: 0x6b + n,
  pinChangeInterrupt: vector(4 + n), mask: 0xff, offset: 0,
});
const PORTS = {
  A: { ...portAConfig, pinChange: pinChange(0) },
  B: { ...portBConfig, pinChange: pinChange(1) },
  C: { ...portCConfig, pinChange: pinChange(2) },
  D: { ...portDConfig, pinChange: undefined, externalInterrupts: [] },
};
// Timer 1 only makes the audio PWM. Modelling each edge halves the speed, so it is
// left out and `speaker` reads the duty cycle the firmware last wrote.
const TIMERS = [
  { ...avr.timer0Config, compAInterrupt: vector(16), compBInterrupt: vector(17), ovfInterrupt: vector(18),
    compPortA: portBConfig.PORT, compPinA: 3, compPortB: portBConfig.PORT, compPinB: 4,
    externalClockPort: portBConfig.PORT, externalClockPin: 0 },
  { ...avr.timer2Config, compAInterrupt: vector(9), compBInterrupt: vector(10), ovfInterrupt: vector(11),
    compPortA: portDConfig.PORT, compPinA: 7, compPortB: portDConfig.PORT, compPinB: 6 },
];

// Port D pins, from game_internals.h
const LEDS = { yellow: 4, green: 3, red: 6, blue: 7 };

export class Machine {
  /**
   * @param {string} hex firmware in Intel HEX format
   * @param {{ files?: Record<string, Uint8Array>, sdInserted?: boolean, sdBusyPolls?: number }} options
   *   files: contents of the SD card. sdBusyPolls: how many times the card
   *   answers "still starting"; each costs 100 ms and so changes the game's random seed.
   */
  constructor(hex, { files = {}, sdInserted = true, sdBusyPolls = 1 } = {}) {
    this.cpu = new avr.CPU(new Uint16Array(parseHex(hex, FLASH_BYTES).buffer), SRAM_BYTES);
    const { cpu } = this;

    const port = Object.fromEntries(
      Object.entries(PORTS).map(([name, config]) => [name, new avr.AVRIOPort(cpu, config)]),
    );
    this.timers = TIMERS.map((config) => new avr.AVRTimer(cpu, config));

    this.serial = '';
    const usart = new avr.AVRUSART(cpu, {
      ...avr.usart0Config, rxCompleteInterrupt: vector(20),
      dataRegisterEmptyInterrupt: vector(21), txCompleteInterrupt: vector(22),
    }, F_CPU);
    usart.onByteTransmit = (byte) => {
      this.serial = (this.serial + String.fromCharCode(byte)).slice(-10_000);
    };

    const sd = sdInserted ? new SdCard(files, sdBusyPolls) : null;
    const spi = new avr.AVRSPI(cpu, { ...avr.spiConfig, spiInterrupt: vector(19) }, F_CPU);
    spi.onByte = (mosi) => {
      const selected = port.B.pinState(4) === avr.PinState.Low;
      const miso = sd ? sd.transfer(mosi, selected) : 0xff;
      cpu.addClockEvent(() => spi.completeTransfer(miso), spi.transferCycles);
    };

    this.lcd = new Lcd();
    this.pads = [new SnesPad(), new SnesPad()];
    const updatePads = () => this.pads.forEach((pad, i) => port.A.setPin(2 + i, pad.data));
    this.pads.forEach((pad) => { pad.onChange = updatePads; });
    port.A.addListener((value, previous) => {
      const rose = value & ~previous;
      const fell = previous & ~value;
      if (fell & 0x40) this.lcd.write(!!(value & 0x80), cpu.data[portCConfig.PORT]); // EN, RS
      if ((value | previous) & 0b11) {
        this.pads.forEach((pad) => pad.pins({ latch: !!(value & 0b10), clockRose: !!(rose & 0b01) }));
        updatePads();
      }
    });
    updatePads();

    this.keyboard = new Ps2Keyboard(cpu, F_CPU, {
      clock: (level) => port.B.setPin(0, level),
      data: (level) => port.B.setPin(1, level),
    });
  }

  /** Run until `cycle`, counted from power-on. */
  runTo(cycle) {
    const { cpu } = this;
    while (cpu.cycles < cycle) {
      avr.avrInstruction(cpu);
      cpu.tick();
    }
  }

  runMs(ms) {
    this.runTo(this.cpu.cycles + (ms * F_CPU) / 1000);
  }

  /** Which of the four game LEDs are lit. */
  get leds() {
    const on = this.cpu.data[portDConfig.PORT] & this.cpu.data[portDConfig.DDR];
    return Object.fromEntries(Object.entries(LEDS).map(([name, pin]) => [name, !!(on & (1 << pin))]));
  }

  /** Current speaker level, 0-255. It only reaches the pin if PD5 is an output. */
  get speaker() {
    return this.cpu.data[portDConfig.DDR] & 0x20 ? this.cpu.data[OCR1A] : 0;
  }
}
