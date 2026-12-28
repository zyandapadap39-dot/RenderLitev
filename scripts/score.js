// A small original stereo score for the Orbit example. No downloaded samples.
export function score() {
  const rate = 48000,
    duration = 8,
    n = rate * duration;
  const left = new Float32Array(n),
    right = new Float32Array(n);
  const hz = (note) => 440 * 2 ** ((note - 69) / 12);
  function sound(note, at, length, level, pan, attack, damping = 1, bell = false) {
    const f = hz(note),
      start = Math.round(rate * at);
    for (let j = 0; j < length * rate && start + j < n; j++) {
      const t = j / rate;
      const phase = 2 * Math.PI * f * t;
      const env =
        level *
        Math.min(1, t / attack) ** 2 *
        Math.exp(-damping * t) *
        Math.min(1, (length - t) / 0.48);
      const tone = bell
        ? Math.sin(phase + 0.45 * Math.sin(phase * 2.003) * Math.exp(-t * 6)) +
          0.12 * Math.sin(phase * 3.01)
        : 0.64 * Math.sin(phase) + 0.23 * Math.sin(phase * 1.0025) + 0.13 * Math.sin(phase * 1.995);
      const v = env * tone;
      left[start + j] += v * Math.sqrt(1 - pan);
      right[start + j] += v * Math.sqrt(pan);
    }
  }
  for (const [i, chord] of [
    [0, [38, 50, 57, 61, 66]],
    [1, [33, 49, 56, 59, 64]],
    [2, [35, 47, 54, 57, 62]],
    [3, [31, 50, 54, 59, 62]],
  ]) {
    chord.forEach((note, j) =>
      sound(note, 1.84 * i + j * 0.042, 3.64, j ? 0.115 : 0.24, 0.3 + 0.1 * j, 0.36, 0.49)
    );
  }
  [78, 81, 85, 88, 83, 76, 78, 81, 85, 83, 78, 76, 74].forEach((note, i) => {
    const at = [0.14, 0.6, 1.06, 1.52, 2.21, 2.9, 3.82, 4.05, 4.28, 4.97, 5.66, 6.12, 6.58][i];
    const pan = i % 2 ? 0.67 : 0.33;
    sound(note, at, 1.97, 0.15, pan, 0.023, 2.65, true);
    sound(note, at + 0.345, 1.62, 0.043, 1 - pan, 0.039, 2.94, true);
  });
  const data = Buffer.alloc(44 + 4 * n);
  data.write('RIFF');
  data.writeUInt32LE(data.length - 8, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(2, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 4, 28);
  data.writeUInt16LE(4, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(n * 4, 40);
  for (let j = 0; j < n; j++) {
    const fade = Math.min(1, (n - j) / (rate * 1.1));
    data.writeInt16LE(Math.round(Math.tanh(1.8 * left[j]) * 32000 * fade), 44 + 4 * j);
    data.writeInt16LE(Math.round(Math.tanh(1.8 * right[j]) * 32000 * fade), 46 + 4 * j);
  }
  return data;
}
