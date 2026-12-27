// The ringtones of the iOS app. Run from mobile/ with node scripts/make-ringtone.mjs.
import { Buffer } from 'node:buffer';
import { writeFileSync } from 'node:fs';

const rate = 22050;
const seconds = 3;

const sine = (frequency, t) => Math.sin(2 * Math.PI * frequency * t);

/** Each sound calls `play(start, gain, wave)`. A wave gets the seconds since its start. */
const sounds = {
  // A soft strike followed by two overtones that fade before the main note.
  ringtone: (play) => {
    const strike = (start, frequency, gain) =>
      play(
        start,
        gain,
        (t) =>
          (1 - Math.exp(-t / 0.004)) *
          (sine(frequency, t) * Math.exp(-4.8 * t) +
            0.24 * sine(2 * frequency, t) * Math.exp(-9 * t) +
            0.09 * sine(3.96 * frequency, t) * Math.exp(-19 * t)),
      );
    strike(0, 493.88, 0.85);
    strike(0.24, 659.26, 1);
    strike(0.62, 587.33, 0.65);
    strike(1.16, 440, 0.8);
    strike(1.39, 739.99, 0.7);
    strike(1.76, 493.88, 0.78);
  },

  // One hammer between two metal bells, 24 strikes per second.
  'ringtone-bell': (play) => {
    for (let i = 0; i < 34; i++) {
      const bell = i % 2 ? 1 : 1.19;
      play(
        i / 24,
        1,
        (t) =>
          (1 - Math.exp(-t / 0.0008)) *
          (sine(1130 * bell, t) * Math.exp(-7 * t) +
            0.6 * sine(2710 * bell, t) * Math.exp(-10 * t) +
            0.35 * sine(4480 * bell, t) * Math.exp(-16 * t)),
      );
    }
  },

  // The warble of an office phone: two tones that take turns.
  'ringtone-digital': (play) => {
    for (const start of [0, 0.55, 1.1]) {
      play(start, 1, (t) => {
        if (t > 0.4) return 0;
        const edge = Math.min(1, t / 0.005, (0.4 - t) / 0.005);
        const frequency = Math.floor(t * 25) % 2 ? 1320 : 1056;
        return edge * (sine(frequency, t) + 0.3 * sine(3 * frequency, t));
      });
    }
  },

  // Slow bells that ring into each other.
  'ringtone-chime': (play) => {
    const bell = (start, frequency, gain) =>
      play(
        start,
        gain,
        (t) =>
          (1 - Math.exp(-t / 0.006)) *
          (sine(frequency, t) * Math.exp(-2.2 * t) +
            0.35 * sine(2.76 * frequency, t) * Math.exp(-5 * t) +
            0.12 * sine(5.4 * frequency, t) * Math.exp(-11 * t)),
      );
    bell(0, 698.46, 1);
    bell(0.5, 932.33, 0.9);
    bell(1, 783.99, 0.8);
    bell(1.5, 1174.66, 0.75);
  },

  // Quick plucked notes, the last ones close together.
  'ringtone-upbeat': (play) => {
    const notes = [587.33, 0, 880, 739.99, 0, 987.77, 880, 0, 587.33, 739.99, 880, 1174.66];
    notes.forEach((frequency, i) => {
      if (!frequency) return;
      play(
        i * 0.17,
        i % 3 ? 0.8 : 1,
        (t) =>
          (1 - Math.exp(-t / 0.002)) *
          (sine(frequency, t) * Math.exp(-8 * t) +
            0.45 * sine(2 * frequency, t) * Math.exp(-12 * t) +
            0.25 * sine(3 * frequency, t) * Math.exp(-18 * t)),
      );
    });
  },
};

for (const [name, compose] of Object.entries(sounds)) {
  const samples = new Float64Array(seconds * rate);
  compose((start, gain, wave) => {
    for (let i = Math.ceil(start * rate); i < samples.length; i++) {
      samples[i] += gain * wave(i / rate - start);
    }
  });
  writeFileSync(`modules/eject-call/ios/${name}.wav`, toWav(samples));
}

function toWav(samples) {
  // Fade the tail to silence before the loop repeats.
  let peak = 0;
  let loudest = 0;
  const part = rate / 5;
  for (let start = 0; start < samples.length; start += part) {
    let power = 0;
    for (let i = start; i < start + part; i++) {
      samples[i] *= Math.max(0, Math.min(1, (2.65 - i / rate) / 0.15));
      peak = Math.max(peak, Math.abs(samples[i]));
      power += samples[i] ** 2 / part;
    }
    loudest = Math.max(loudest, Math.sqrt(power));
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
  // Steady tones sound louder than strikes with the same peak.
  const scale = 32767 * Math.min(10 ** (-3 / 20) / peak, 10 ** (-10.5 / 20) / loudest);
  for (let i = 0; i < samples.length; i++) {
    wav.writeInt16LE(Math.round(samples[i] * scale), 44 + i * 2);
  }
  return wav;
}
