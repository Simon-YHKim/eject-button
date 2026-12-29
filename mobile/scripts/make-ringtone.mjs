// The ringtones of both apps. Run from mobile/ with node scripts/make-ringtone.mjs.
import { Buffer } from 'node:buffer';
import { writeFileSync } from 'node:fs';

const rate = 22050;
const sine = (frequency, t) => Math.sin(2 * Math.PI * frequency * t);
const track = (seconds, compose) => ({ seconds, compose });
const pitches = 'C C# D D# E F F# G G# A A# B'.split(' ');

// One space per step. A dash holds the note, a dot rests, and + joins a chord.
function line(play, step, bars, wave, gain = 1) {
  let tick = 0;
  for (const bar of bars) {
    const notes = bar.split(' ');
    for (let i = 0; i < notes.length; i++, tick++) {
      if (notes[i] === '-' || notes[i] === '.') continue;
      let end = i + 1;
      while (notes[end] === '-') end++;
      const duration = (end - i) * step;
      const accent = i === 0 ? 1 : i % 2 ? 0.78 : 0.9;
      for (const note of notes[i].split('+')) {
        const semitones = pitches.indexOf(note.slice(0, -1)) - 9 + 12 * (note.at(-1) - 4);
        const f = 440 * 2 ** (semitones / 12);
        play(tick * step, gain * accent, (t) => wave(f, t, duration));
      }
    }
  }
}

// Struck strings and bars ring freely. Held notes taper at both edges.
const ring = (t, attack, decay) => (1 - Math.exp(-t / attack)) * Math.exp(-decay * t);
const gate = (t, length, attack, release) =>
  Math.sin((Math.PI / 2) * Math.max(0, Math.min(1, t / attack, (length - t) / release))) ** 2;

/** Each sound calls `play(start, gain, wave)`. A wave gets the seconds since its start. */
const sounds = {
  // A soft strike followed by two overtones that fade before the main note.
  default: track(3, (play) => {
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
  }),

  // One hammer between two metal bells, 24 strikes per second.
  bell: track(3, (play) => {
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
  }),

  // The warble of an office phone: two tones that take turns.
  digital: track(3, (play) => {
    for (const start of [0, 0.55, 1.1]) {
      play(start, 1, (t) => {
        if (t > 0.4) return 0;
        const edge = Math.min(1, t / 0.005, (0.4 - t) / 0.005);
        const frequency = Math.floor(t * 25) % 2 ? 1320 : 1056;
        return edge * (sine(frequency, t) + 0.3 * sine(3 * frequency, t));
      });
    }
  }),

  // Slow bells that ring into each other.
  chime: track(3, (play) => {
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
  }),

  // Quick plucked notes, the last ones close together.
  upbeat: track(3, (play) => {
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
  }),

  // Wooden bars roll down a G chord. The high modes fade with the mallet tap.
  xylophone: track(6, (play) => {
    const bars = [
      'G5 D5 B4 D5 A5 - G5 -',
      'E5 B4 G4 B4 D5 - B4 -',
      'C5 G4 E5 G5 A5 - E5 D5',
      'B4 D5 A5 - F#5 -',
    ];
    line(
      play,
      0.1875,
      bars,
      (f, t) =>
        ring(t, 0.0025, 7.5) *
        (sine(f, t) -
          0.26 * sine(3.02 * f, t) * Math.exp(-21 * t) +
          0.075 * sine(6.18 * f, t) * Math.exp(-55 * t)),
    );
  }),

  // A tiny music box comb. Each bright tick leaves two gently beating tones.
  musicbox: track(6, (play) => {
    const bars = ['B5 G#5 - - F#5 -', 'C#5 - - E5 G#5 -', 'A5 F#5 - - E5 -', 'B4 D#5 F#5 -'];
    line(
      play,
      0.25,
      bars,
      (f, t) =>
        ring(t, 0.003, 3.6) *
        (sine(f, t) +
          0.15 * sine(f + 2.4, t) +
          0.18 * sine(2.01 * f, t) * Math.exp(-5 * t) +
          0.075 * sine(6.24 * f, t) * Math.exp(-28 * t)),
    );
  }),

  // Nylon strings over D, Bm, G and A. The pitch settles as each string relaxes.
  guitar: track(6, (play) => {
    const bars = [
      'D4 A4 F#5 D5 A4 D5',
      'F#4 B4 D5 F#5 D5 B4',
      'G4 D5 B4 G5 D5 B4',
      'E4 C#5 A4 E5 -',
    ];
    line(play, 0.25, bars, (f, t) => {
      const u = t + 0.00014 * (1 - Math.exp(-32 * t));
      const fundamental = Math.min(1, f / 460) * sine(f, u);
      return (
        ring(t, 0.003, 4.3) *
        (fundamental +
          0.53 * sine(2 * f, u) * Math.exp(-2 * t) -
          0.22 * sine(3.002 * f, u) * Math.exp(-6 * t) +
          0.09 * sine(4.006 * f, u) * Math.exp(-10 * t))
      );
    });
  }),

  // Soft electric piano tines, with open fifths answering the right hand.
  piano: track(6, (play) => {
    const piano = (f, t) => {
      const tine = 0.55 * sine(f, t) * Math.exp(-7 * t);
      return ring(t, 0.01, 3.3) * (1 + 0.06 * sine(4, t)) * Math.sin(2 * Math.PI * f * t + tine);
    };
    const left = [
      '. A4+E5 - - A4+E5 -',
      '. G4+D5 - - G4+D5 -',
      '. F4+C5 - - F4+C5 -',
      '. G4+D5 - -',
    ];
    const right = ['C6 - B5 G5 - E5', 'B5 - G5 A5 - -', 'C6 - A5 E5 - F5', 'G5 - A5 B5 -'];
    line(play, 0.25, left, piano, 0.56);
    line(play, 0.25, right, piano);
  }),

  // Three overlapping harp sweeps, lingering at the top of each run.
  harp: track(6, (play) => {
    const bars = [
      'A4 C5 E5 A5 C6 - B5 G5 E5 C5 - -',
      'F4 A4 C5 E5 A5 C6 - A5 G5 E5 C5 -',
      'G4 B4 D5 G5 B5 - A5 G5 E5 -',
    ];
    line(
      play,
      1 / 6,
      bars,
      (f, t) =>
        ring(t, 0.004, 2.45) *
        (sine(f, t) +
          0.32 * sine(2 * f, t) * Math.exp(-3 * t) +
          0.11 * sine(3.99 * f, t) * Math.exp(-8 * t)),
    );
  }),

  // Monophonic phone beeps. Only the first four odd harmonics of a square wave.
  retro: track(6, (play) => {
    const bars = [
      'B4 - B4 F#5 - D5 - .',
      'E5 - G5 F#5 - - D5 .',
      'B4 - D5 E5 - C#5 - B4',
      'A4 C#5 F#5 - C#5 -',
    ];
    line(
      play,
      0.1875,
      bars,
      (f, t, d) =>
        gate(t, d * 0.76, 0.005, 0.012) *
        Math.exp(-1.35 * t) *
        (sine(f, t) + 0.28 * sine(3 * f, t) + 0.12 * sine(5 * f, t) + 0.04 * sine(7 * f, t)),
    );
  }),

  // Two close oscillators pulse in groups of three, three and two sixteenths.
  pulse: track(6, (play) => {
    const bars = [
      'A4 - - E5 - - C5 - A4 - . E5 - - - .',
      'A4 - - C5 - - E5 - C5 - . D5 - - - .',
      'C5 - - E5 - - G5 - . B4 - - -',
    ];
    line(
      play,
      0.125,
      bars,
      (f, t, d) =>
        gate(t, d, 0.038, 0.085) *
        (0.6 * sine(f, t) + 0.4 * sine(1.002 * f, t) + 0.34 * sine(2 * f, t) * Math.exp(-5 * t)),
    );
  }),

  // A flute with a breath of filtered noise and a little delayed vibrato.
  flute: track(6, (play) => {
    let seed = 17;
    let air = 0;
    let slow = 0;
    const bars = ['B4 D5 - - A4 -', 'B4 - G5 - - F#5', 'E5 - - D5 B4 -', 'G4 B4 A4 - -'];
    line(play, 0.25, bars, (f, t, d) => {
      if (t >= d) return 0;
      seed = (seed * 16807) % 2147483647;
      air += 0.45 * (seed / 1073741824 - 1 - air);
      slow += 0.15 * (air - slow);
      const u = t + 0.0001 * sine(5.1, t) * (1 - Math.exp(-5 * t));
      const breath = gate(t, d * 0.91, 0.043, 0.075) * (0.34 + 0.66 * Math.exp(-5 * t));
      return (
        breath *
        (sine(f, u) + 0.16 * sine(2 * f, u) + (0.04 + 0.12 * Math.exp(-24 * t)) * (air - slow))
      );
    });
  }),
};

for (const [name, { seconds, compose }] of Object.entries(sounds)) {
  const samples = new Float64Array(seconds * rate);
  compose((start, gain, wave) => {
    for (let i = Math.ceil(start * rate); i < samples.length; i++) {
      samples[i] += gain * wave(i / rate - start);
    }
  });
  // The default is that of iOS. Android has the ringtone of the phone.
  const file = name === 'default' ? 'ringtone' : `sounds/raw/ringtone_${name}`;
  writeFileSync(`modules/eject-call/ios/${file}.wav`, toWav(samples));
}

function toWav(samples) {
  // Fade the tail to silence before the loop repeats.
  const fadeEnd = samples.length / rate - 0.35;
  let peak = 0;
  let loudest = 0;
  const part = rate / 5;
  for (let start = 0; start < samples.length; start += part) {
    let power = 0;
    for (let i = start; i < Math.min(start + part, samples.length); i++) {
      samples[i] *= Math.max(0, Math.min(1, (fadeEnd - i / rate) / 0.15));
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
