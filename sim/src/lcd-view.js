// Draws the LCD dot by dot, the way the real module does.

// 5x7 font for ASCII 0x20-0x7E: five column bytes per character, lowest bit at the top.
const FONT = (
  '0000000000 00005f0000 0007000700 147f147f14 242a7f2a12 2313086462 3649552250 0005030000 001c224100 0041221c00 ' +
  '14083e0814 08083e0808 0050300000 0808080808 0060600000 2010080402 3e5149453e 00427f4000 4261514946 2141454b31 ' +
  '1814127f10 2745454539 3c4a494930 0171090503 3649494936 064949291e 0036360000 0056360000 0814224100 1414141414 ' +
  '0041221408 0201510906 324979413e 7e1111117e 7f49494936 3e41414122 7f4141221c 7f49494941 7f09090901 3e4149497a ' +
  '7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f020c027f 7f0408107f 3e4141413e 7f09090906 3e4151215e ' +
  '7f09192946 4649494931 01017f0101 3f4040403f 1f2040201f 3f4038403f 6314081463 0708700807 6151494543 007f414100 ' +
  '0204081020 0041417f00 0402010204 4040404040 0001020400 2054545478 7f48444438 3844444420 384444487f 3854545418 ' +
  '087e090102 0c5252523e 7f08040478 00447d4000 2040443d00 7f10284400 00417f4000 7c04180478 7c08040478 3844444438 ' +
  '7c14141408 081414187c 7c08040408 4854545420 043f444020 3c4040207c 1c2040201c 3c4030403c 4428102844 0c5050503c ' +
  '4464544c44 0008364100 00007f0000 0041360800 1008081008'
).split(' ').map((hex) => hex.match(/../g).map((byte) => parseInt(byte, 16)));

const DOT = 5; // canvas pixels per dot, including the gap
const CELL = 6; // dots per character across, including the space between
const ROW = 9;
const MARGIN = 3;
const BLINK_MS = 400;

export class LcdView {
  #drawn = '';

  constructor(canvas) {
    this.canvas = canvas;
    canvas.width = (16 * CELL - 1 + 2 * MARGIN) * DOT;
    canvas.height = (2 * ROW - 1 + 2 * MARGIN) * DOT;
    this.context = canvas.getContext('2d');
  }

  draw(lcd, now) {
    const text = lcd.lines.join('');
    const column = lcd.address & 0x3f;
    const cursor = lcd.on && column < 16 ? column + (lcd.address & 0x40 ? 16 : 0) : -1;
    const block = lcd.blink && Math.floor(now / BLINK_MS) % 2 === 1;
    const state = [text, lcd.on, cursor, lcd.cursor, block].join();
    if (state === this.#drawn) return;
    this.#drawn = state;
    this.canvas.setAttribute('aria-label', `LCD: ${lcd.lines.join(' / ')}`);

    const { context, canvas } = this;
    context.clearRect(0, 0, canvas.width, canvas.height);
    [...text].forEach((character, i) => {
      const columns = FONT[character.charCodeAt(0) - 0x20] ?? FONT[0];
      for (let x = 0; x < 5; x++) {
        for (let y = 0; y < 8; y++) {
          const underCursor = i === cursor && (block || (lcd.cursor && y === 7));
          const lit = lcd.on && (underCursor || (columns[x] >> y) & 1);
          context.fillStyle = lit ? '#eefcff' : 'rgb(0 60 150 / 14%)';
          context.fillRect(
            (MARGIN + (i % 16) * CELL + x) * DOT,
            (MARGIN + Math.floor(i / 16) * ROW + y) * DOT,
            DOT - 1, DOT - 1,
          );
        }
      }
    });
  }
}
