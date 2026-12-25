# NAU CS499 Embedded Systems final project

A two-player game of Simon for the ATmega644, with SNES controllers, a 16x2 LCD, a PS/2 keyboard for entering names,
and music streamed from an SD card.

**[Play it in your browser](https://borkforceone.github.io/embedded_final_project/)**, on a simulated version of the board.

## Setup (Windows)

Run this in a normal (not administrator) terminal, then open a new one:

```
winget install Kitware.CMake
winget install Ninja-build.Ninja
winget install ZakKemble.avr-gcc --version 16.1.0
```

The avr-gcc package also includes `avrdude`, for flashing. The simulator needs [Node.js](https://nodejs.org) 22 or later
(`winget install OpenJS.NodeJS.LTS`).

## Build

```
cmake --preset debug
cmake --build --preset debug
```

This creates `build/debug/simon.hex`. The `debug` preset uses the same optimisation level as the original Atmel Studio
project. There is also a smaller `release` preset.

## Simulator

Build the `debug` preset first, then:

```
cd sim
npm install
npm run dev     # play it in the browser
npm test        # play scripted games without a browser
npm run build   # create sim/dist/index.html, one file that can be hosted anywhere
```

The simulator runs the real `simon.hex`. The original sound files are missing from this repo, so it uses simple tones;
see [sim/sounds](sim/sounds/README.md) for how to replace them.

Every push to `master` publishes the simulator to GitHub Pages.

## Flash

With an AVR Dragon connected over ISP:

```
cmake --build --preset flash
```

For a different programmer, set `AVRDUDE_PROGRAMMER` and `AVRDUDE_PORT` when configuring, for example
`cmake --preset debug -DAVRDUDE_PROGRAMMER=usbasp`. Flashing leaves the chip's fuses alone.

## Hardware notes

- The board is overclocked to 28.6 MHz (`F_CPU` in `src/system.h`). Serial, audio and timer settings depend on it.
- The LCD uses all of port C, which includes the JTAG pins, so JTAG must be disabled in the fuses.
- The SD card must be SDHC, formatted as FAT32, with the `.wav` files in the root folder.
