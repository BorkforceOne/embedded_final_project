/** Parse Intel HEX into a flash image; unused flash reads as 0xFF. */
export function parseHex(text, size) {
  const flash = new Uint8Array(size).fill(0xff);
  let base = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const bytes = Uint8Array.from(line.slice(1).match(/../g), (b) => parseInt(b, 16));
    if (line[0] !== ':' || bytes.reduce((a, b) => a + b, 0) & 0xff) throw new Error(`Bad HEX line: ${line}`);
    const address = (bytes[1] << 8) | bytes[2];
    const data = bytes.subarray(4, 4 + bytes[0]);
    if (bytes[3] === 0) flash.set(data, base + address);
    else if (bytes[3] === 1) break;
    else if (bytes[3] === 2) base = ((data[0] << 8) | data[1]) << 4;
    else if (bytes[3] === 4) base = ((data[0] << 8) | data[1]) << 16;
  }
  return flash;
}
