// Placeholder sounds until the originals are recovered from the SD card.
// Real .wav files put in sim/sounds/ replace these by name.
export const SAMPLE_RATE = 16_000;

/** notes: [frequency in Hz, seconds] pairs. Returns an 8-bit mono WAV file. */
function tune(notes, volume) {
  const samples = notes.flatMap(([frequency, seconds]) => {
    const length = Math.round(seconds * SAMPLE_RATE);
    return Array.from({ length }, (_, i) => {
      const fade = Math.min(1, i / 80, (length - i) / 400); // avoids clicks
      return 128 + Math.round(127 * volume * fade * Math.sin((2 * Math.PI * frequency * i) / SAMPLE_RATE));
    });
  });
  const wav = new Uint8Array(44 + samples.length);
  const view = new DataView(wav.buffer);
  const text = (at, value) => wav.set(new TextEncoder().encode(value), at);
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples.length, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, 'data');
  view.setUint32(40, samples.length, true);
  wav.set(samples, 44);
  return wav;
}

const melody = (...frequencies) => Array(4).fill(frequencies).flat().map((f) => [f, 0.25]);

export const placeholderSounds = () => ({
  'sndBackground01_low.wav': tune(melody(262, 330, 392, 330, 294, 349, 440, 349), 0.3),
  'sndBackground02_low.wav': tune(melody(220, 262, 330, 262, 196, 247, 294, 247), 0.3),
  'sndButtonPress01_low.wav': tune([[252, 0.35]], 0.9),
  'sndButtonPress02_low.wav': tune([[415, 0.35]], 0.9),
  'sndButtonPress03_low.wav': tune([[310, 0.35]], 0.9),
  'sndButtonPress04_low.wav': tune([[209, 0.35]], 0.9),
  'sndJohnCena_low.wav': tune([[392, 0.2], [440, 0.1], [349, 0.2], [392, 0.6]], 0.9),
});
