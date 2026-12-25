// SVG drawings of the breadboard and the controllers.
const range = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');

// Placed as on the real board, in the same diamond as the controller buttons.
const LEDS = { green: [170, 196], yellow: [122, 240], red: [218, 240], blue: [170, 284] };
const RESISTORS = { yellow: 104, green: 148, blue: 192, red: 236 };

const lead = ([color, [x, y]]) =>
  `<path class="lead" d="M${RESISTORS[color]} 128 C${RESISTORS[color]} 160 ${x} ${y - 60} ${x} ${y}"/>`;

const led = ([color, [x, y]]) => `
  <g class="led ${color}" transform="translate(${x} ${y})">
    <circle class="halo" r="40"/>
    <circle class="rim" r="25"/><circle class="dome" r="21"/>
    <ellipse class="shine" cx="-7" cy="-9" rx="7" ry="5" transform="rotate(-35)"/>
  </g>`;

const resistor = (x) => `
  <path class="lead" d="M${x} 62V130"/>
  <rect x="${x - 7}" y="76" width="14" height="40" rx="6" fill="#d9b98a"/>
  <path d="M${x - 7} 86h14M${x - 7} 95h14" stroke="#7a3b1d" stroke-width="4"/>
  <path d="M${x - 7} 106h14" stroke="#c9a227" stroke-width="3"/>`;

export const board = `
<svg viewBox="0 0 900 580" aria-hidden="true">
  <defs>
    <pattern id="holes" width="15" height="15" patternUnits="userSpaceOnUse">
      <rect x="5" y="5" width="5" height="5" rx="1" fill="#b9b6a9"/>
    </pattern>
  </defs>
  <rect width="900" height="580" rx="16" fill="#15161a"/>
  <rect x="16" y="14" width="868" height="550" rx="8" fill="#eeebe0"/>
  <rect x="24" y="24" width="852" height="531" fill="url(#holes)"/>
  <rect x="16" y="146" width="868" height="12" fill="#dedacb"/>
  <g stroke-width="2"><path d="M24 30H876M24 330H876" stroke="#d8584c"/><path d="M24 52H876M24 310H876" stroke="#4c86c6"/></g>

  <g class="wire" stroke="#d3222c">
    ${Object.values(RESISTORS).map((x, i) => `<path d="M${x} 62C${x} ${34 - i * 3} ${330 + i * 14} ${26 + i * 6} ${345 + i * 15} 110"/>`).join('')}
  </g>
  ${Object.values(RESISTORS).map(resistor).join('')}

  <g fill="#c4c7cc">${range(20, (i) => `<path d="M${337 + i * 15} 108h7v92h-7z"/>`)}</g>
  <rect x="328" y="114" width="306" height="80" rx="4" fill="#1b1c20"/>
  <path d="M328 144a10 10 0 0 1 0 20z" fill="#33353b"/>
  <text x="481" y="161" fill="#8d9098" font-size="20" text-anchor="middle" letter-spacing="2">ATMEGA644</text>
  <rect x="462" y="66" width="56" height="24" rx="12" fill="#c9ced6" stroke="#8e949d" stroke-width="2"/>
  <text x="490" y="82" fill="#555b64" font-size="11" text-anchor="middle">28.6 MHz</text>

  <g class="wire" stroke="#e8582c">${range(8, (i) =>
    `<path d="M${360 + i * 15} 200C${372 + i * 15} 280 ${300 + i * 26} 290 ${312 + i * 26} 366"/>`)}</g>
  <g class="wire" stroke="#e3cf3a">${range(2, (i) =>
    `<path d="M${525 + i * 15} 200C${535 + i * 15} 320 ${212 + i * 46} 290 ${208 + i * 52} 366"/>`)}</g>
  <g class="wire" stroke="#e8582c">${range(4, (i) => `<path d="M${590 + i * 10} 108C${600 + i * 10} 70 690 ${70 + i * 8} 722 ${64 + i * 14}"/>`)}</g>

  <rect x="716" y="40" width="130" height="92" rx="4" fill="#c3202b"/>
  <rect x="742" y="48" width="96" height="76" rx="4" fill="#cfd3d9"/>
  <text x="790" y="92" fill="#6a7079" font-size="17" text-anchor="middle">microSD</text>

  ${Object.entries(LEDS).map(lead).join('')}
  ${Object.entries(LEDS).map(led).join('')}

  <rect x="50" y="350" width="640" height="208" rx="6" fill="#1f7a45"/>
  ${[[68, 368], [672, 368], [68, 540], [672, 540]].map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="9" fill="#eeebe0" stroke="#d2b25a" stroke-width="5"/>`).join('')}
  <g fill="#d7dade">${range(16, (i) => `<circle cx="${156 + i * 26}" cy="366" r="6"/>`)}</g>
  <rect x="84" y="382" width="572" height="154" rx="5" fill="#111216"/>
</svg>`;

// PC keys for each controller, laid out like the real face buttons.
export const KEYS = [
  { X: 'W', Y: 'A', A: 'D', B: 'S', Select: '1', Start: '2', L: 'Q', R: 'E' },
  { X: 'I', Y: 'J', A: 'L', B: 'K', Select: '9', Start: '0', L: 'U', R: 'O' },
];

const FACE = { // colour, position, and where its letter is printed
  X: ['green', 358, 67, 390, 53], Y: ['yellow', 307, 106, 286, 141],
  A: ['red', 405, 114, 427, 88], B: ['blue', 354, 153, 325, 177],
};
const ARROWS = {
  Up: 'M91 96V74q0-6 6-6h16q6 0 6 6V96z', Down: 'M91 124v22q0 6 6 6h16q6 0 6-6V124z',
  Left: 'M91 96H69q-6 0-6 6v16q0 6 6 6H91z', Right: 'M119 96h22q6 0 6 6v16q0 6-6 6H119z',
};

export function controller(player) {
  const keys = KEYS[player];
  const button = (name, content, className = '') => `
    <g class="button ${className}" data-name="${name}">
      <title>${name}${keys[name] ? ` (key ${keys[name]})` : ''}</title>${content}
    </g>`;
  const shoulder = (name, x) => button(name, `
    <rect x="${x - 62}" y="-6" width="124" height="50" rx="20" fill="#8f8e96"/>
    <text x="${x}" y="10" class="key">${name} · ${keys[name]}</text>`);
  const pill = (name, x) => button(name, `
    <rect x="${x - 20}" y="109" width="40" height="15" rx="7.5" fill="#2b2b30" transform="rotate(-37 ${x} 116)"/>
    <text x="${x - 4}" y="152" class="print">${name.toUpperCase()}</text>
    <text x="${x - 4}" y="168" class="key dark">${keys[name]}</text>`);
  const face = ([name, [color, x, y, labelX, labelY]]) => button(name, `
    <circle cx="${x}" cy="${y + 3}" r="22" fill="#3c3b3a"/>
    <circle class="cap" cx="${x}" cy="${y}" r="21"/>
    <text x="${x}" y="${y + 6}" class="key cap-key">${keys[name]}</text>
    <text x="${labelX}" y="${labelY}" class="letter">${name}</text>`, color);

  return `
<svg class="pad" viewBox="0 -44 460 258" role="group" aria-label="Player ${player + 1} controller">
  <path d="M230 24C230-6 ${player ? '196-10 200-44' : '264-10 260-44'}" fill="none" stroke="#24252a" stroke-width="9"/>
  ${shoulder('L', 112)}${shoulder('R', 348)}
  <g class="shell">
    <path d="M105 15H355A97 97 0 1 1 285 178Q278 170 266 170H194Q182 170 175 178A97 97 0 1 1 105 15z"/>
  </g>
  <circle cx="105" cy="110" r="58" fill="#b7b6bc"/>
  <circle cx="355" cy="110" r="87" fill="#8b8880"/>
  <g stroke="#a9a69d" stroke-width="58" stroke-linecap="round">
    <path d="M307 106L358 67"/><path d="M354 153L405 114"/>
  </g>
  <g class="dpad">
    ${Object.entries(ARROWS).map(([name, path]) => button(name, `<path d="${path}"/>`)).join('')}
    <rect x="90" y="95" width="30" height="30"/><circle cx="105" cy="110" r="8" fill="#212125"/>
  </g>
  <g transform="rotate(4 230 66)">
    <rect x="207" y="42" width="46" height="46" fill="#e6f04a"/>
    <text x="230" y="75" class="tape">${player + 1}</text>
  </g>
  ${pill('Select', 194)}${pill('Start', 240)}
  ${Object.entries(FACE).map(face).join('')}
</svg>`;
}
