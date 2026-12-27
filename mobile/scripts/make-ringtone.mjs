// Run from mobile/ with node scripts/make-ringtone.mjs.
import { Buffer } from 'node:buffer';
import { writeFileSync } from 'node:fs';

const rate = 22050;
const samples = new Float64Array(3 * rate);

// A soft strike followed by two overtones that fade before the main note.
function strike(start, frequency, gain) {
  for (let i = Math.ceil(start * rate); i < samples.length; i++) {
    const t = i / rate - start;
    const phase = 2 * Math.PI * frequency * t;
    const attack = 1 - Math.exp(-t / 0.004);
    const tone =
      Math.sin(phase) * Math.exp(-4.8 * t) +
      0.24 * Math.sin(2 * phase) * Math.exp(-9 * t) +
      0.09 * Math.sin(3.96 * phase) * Math.exp(-19 * t);
    samples[i] += gain * attack * tone;
  }
}

strike(0, 493.88, 0.85);
strike(0.24, 659.26, 1);
strike(0.62, 587.33, 0.65);
strike(1.16, 440, 0.8);
strike(1.39, 739.99, 0.7);
strike(1.76, 493.88, 0.78);

// Fade the tail to silence before the loop repeats.
let peak = 0;
for (let i = 0; i < samples.length; i++) {
  samples[i] *= Math.max(0, Math.min(1, (2.65 - i / rate) / 0.15));
  peak = Math.max(peak, Math.abs(samples[i]));
}

const wav = Buffer.alloc(44 + samples.length * 2);
wav.write('RIFF', 0);
wav.writeUInt32LE(wav.length - 8, 4);
wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20); // PCM
wav.writeUInt16LE(1, 22); // Mono
wav.writeUInt32LE(rate, 24);
wav.writeUInt32LE(rate * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(wav.length - 44, 40);
const scale = (32767 * 10 ** (-3 / 20)) / peak;
for (let i = 0; i < samples.length; i++) {
  wav.writeInt16LE(Math.round(samples[i] * scale), 44 + i * 2);
}
writeFileSync('modules/eject-call/ios/ringtone.wav', wav);
